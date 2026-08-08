// Image upload helper. Two backends, chosen automatically:
//
//   • Supabase configured  -> uploads the file to the public "media" Storage
//     bucket and returns its public URL.
//   • Demo mode (no env)   -> there is no server, so the image is resized and
//     compressed in the browser and returned as a small data: URL that can be
//     stored inline in the content record (localStorage-friendly).
//
// Either way the caller just gets back a string URL it can drop into
// posterUrl / backdropUrl / photo / thumbnailUrl.

import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import { uid } from '../utils/format.js';

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
const MAX_INPUT_BYTES = 15 * 1024 * 1024; // reject > 15MB originals

/** Validate a File is an image within the size limit. Throws on problems. */
function assertValidImage(file) {
  if (!file) throw new Error('No file selected.');
  if (!file.type.startsWith('image/') || (!ACCEPTED.includes(file.type) && file.type !== '')) {
    throw new Error('Please choose an image file (JPG, PNG, WebP, GIF).');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('Image is too large (max 15MB). Try a smaller file.');
  }
}

/**
 * Downscale + compress an image entirely in the browser and return a data: URL.
 * Used in demo mode so uploads work with zero backend. `maxDim` caps the longest
 * edge; GIFs are passed through untouched so animation survives.
 */
export function compressImageToDataUrl(file, maxDim = 1280, quality = 0.82) {
  return new Promise((resolve, reject) => {
    // Keep animated GIFs intact — canvas would flatten them to one frame.
    if (file.type === 'image/gif') {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(new Error('Could not read the image.'));
      r.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const scale = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        // PNG (may have transparency) stays PNG; everything else -> JPEG.
        const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, quality));
      };
      img.onerror = () => reject(new Error('That image could not be loaded.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Could not read the image.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Upload an image and resolve to a URL string.
 * @param {File}   file    the selected image file
 * @param {string} folder  logical subfolder ('posters' | 'backdrops' | 'cast' | 'thumbnails')
 */
export async function uploadImage(file, folder = 'misc') {
  assertValidImage(file);

  // ── Demo mode: compress to an inline data URL (no server needed) ──
  if (!isSupabaseConfigured) {
    // Posters/thumbnails don't need to be huge; keep data URLs small.
    const maxDim = folder === 'backdrops' ? 1600 : folder === 'cast' ? 400 : 1000;
    return compressImageToDataUrl(file, maxDim);
  }

  // ── Supabase mode: upload to the public "media" bucket ──
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${folder}/${uid('img')}.${ext || 'jpg'}`;

  const { error } = await supabase.storage.from('media').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type || 'image/jpeg',
  });
  if (error) {
    throw new Error(error.message || 'Upload failed. Check the "media" bucket exists.');
  }

  const { data } = supabase.storage.from('media').getPublicUrl(path);
  if (!data?.publicUrl) throw new Error('Upload succeeded but no public URL was returned.');
  return data.publicUrl;
}
