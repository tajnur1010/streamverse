import { useRef, useState } from 'react';
import { Upload, Link2, X, Loader2, ImageIcon, AlertCircle } from 'lucide-react';
import { uploadImage } from '../../services/uploadService.js';
import { cx } from '../../utils/format.js';

/**
 * Professional image field: paste ANY image URL *or* upload/drag-drop a file.
 * Uploaded files go through uploadService (Supabase Storage when configured,
 * compressed data-URL in demo mode). The value is always a plain URL string.
 *
 * Props:
 *   label     - field label
 *   value     - current URL string
 *   onChange  - (url: string) => void
 *   folder    - upload subfolder: 'posters' | 'backdrops' | 'cast' | 'thumbnails'
 *   aspect    - preview aspect ratio: 'poster' (2/3) | 'video' (16/9) | 'square'
 *   hint      - optional helper text under the field
 */
export default function ImageInput({
  label,
  value = '',
  onChange,
  folder = 'misc',
  aspect = 'poster',
  hint,
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [dragging, setDragging] = useState(false);

  const aspectClass =
    aspect === 'video' ? 'aspect-video' : aspect === 'square' ? 'aspect-square' : 'aspect-[2/3]';
  const previewW = aspect === 'poster' ? 'w-20' : 'w-32';

  const handleFile = async (file) => {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const url = await uploadImage(file, folder);
      onChange(url);
    } catch (err) {
      setError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div className="block">
      {label && <span className="label">{label}</span>}

      <div className="flex gap-3">
        {/* Preview */}
        <div
          className={cx(
            'relative shrink-0 overflow-hidden rounded-lg border border-surface-600 bg-surface-800',
            aspectClass,
            previewW
          )}
        >
          {value ? (
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-slate-600">
              <ImageIcon size={22} />
            </div>
          )}
          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
              <Loader2 size={20} className="animate-spin text-brand-400" />
            </div>
          )}
          {value && !uploading && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="absolute right-1 top-1 rounded-md bg-black/60 p-1 text-white/90 transition hover:bg-red-500/80"
              aria-label="Remove image"
              title="Remove image"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* URL input + upload / drop zone */}
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="relative">
            <Link2
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              value={value}
              onChange={(e) => {
                setError(null);
                onChange(e.target.value);
              }}
              placeholder="Paste an image URL…"
              className="input pl-9"
            />
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cx(
              'flex items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-2 text-xs transition',
              dragging
                ? 'border-brand-400 bg-brand-500/10 text-brand-200'
                : 'border-surface-600 text-slate-400'
            )}
          >
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 rounded-md bg-surface-700 px-3 py-1.5 font-medium text-slate-100 transition hover:bg-surface-600 disabled:opacity-60"
            >
              {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
              {uploading ? 'Uploading…' : 'Upload image'}
            </button>
            <span className="hidden sm:inline">or drag &amp; drop</span>
          </div>

          {error && (
            <p className="flex items-center gap-1.5 text-xs text-red-400">
              <AlertCircle size={13} /> {error}
            </p>
          )}
          {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
    </div>
  );
}
