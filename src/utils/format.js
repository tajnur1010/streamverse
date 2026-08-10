// Small presentation helpers. Pure functions, no side effects.

import { isConfiguredEmbed } from './playerConfig.js';

/** 137 -> "2h 17m", 45 -> "45m" */
export function formatRuntime(minutes) {
  if (!minutes || minutes <= 0) return '—';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/** 8.4 -> "8.4", 8 -> "8.0" */
export function formatRating(rating) {
  if (rating == null || Number.isNaN(Number(rating))) return 'NR';
  return Number(rating).toFixed(1);
}

/** seconds -> "1:05:07" or "4:09" */
export function formatTime(totalSeconds) {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '0:00';
  const s = Math.floor(totalSeconds % 60);
  const m = Math.floor((totalSeconds / 60) % 60);
  const h = Math.floor(totalSeconds / 3600);
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`;
}

/** ISO date -> "Added Jan 3, 2025" style short date */
export function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

/** Merge conditional class names (tiny clsx replacement). */
export function cx(...parts) {
  return parts.filter(Boolean).join(' ');
}

/** Generate a reasonably unique id for client-created records. */
export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

/** True for direct-download-able files (MP4/WebM/MKV). HLS (.m3u8) can't be
 *  downloaded as a single file — it's a streaming playlist. */
export function isDownloadable(url) {
  if (!url) return false;
  return /\.(mp4|webm|mkv|mov|m4v)(\?.*)?$/i.test(url);
}

/**
 * Trigger a browser download for a direct media URL. Falls back to opening the
 * URL in a new tab when the file is cross-origin (the `download` attribute is
 * ignored across origins, so the browser navigates instead — still lets the
 * user save it). Returns false if the URL isn't a downloadable file.
 */
export function downloadFile(url, filename = 'video') {
  if (!isDownloadable(url)) return false;
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.target = '_blank';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return true;
}

/** Turn a title into a safe file name, e.g. "Orbital Dawn" -> "orbital-dawn". */
export function slugifyFilename(title = 'video') {
  return (
    title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-') || 'video'
  );
}

/**
 * Convert a "share page" link into a link that downloads the file directly,
 * so admins can paste a normal Google Drive / Dropbox share URL and visitors
 * still get an actual download instead of a preview page.
 *   Google Drive  drive.google.com/file/d/ID/view      -> uc?export=download&id=ID
 *                 drive.google.com/open?id=ID           -> uc?export=download&id=ID
 *   Dropbox       ...dropbox.com/...?dl=0               -> ?dl=1  (forces download)
 * Anything else is returned unchanged.
 */
export function toDirectDownloadUrl(url) {
  if (!url) return url;
  const raw = url.trim();

  // Google Drive
  const drive =
    raw.match(/drive\.google\.com\/file\/d\/([\w-]+)/i) ||
    raw.match(/drive\.google\.com\/(?:open|uc)\?(?:.*&)?id=([\w-]+)/i);
  if (drive) {
    return `https://drive.google.com/uc?export=download&id=${drive[1]}`;
  }

  // Dropbox — flip dl=0 to dl=1, or append dl=1 when missing.
  if (/dropbox\.com/i.test(raw)) {
    if (/[?&]dl=0\b/i.test(raw)) return raw.replace(/([?&])dl=0\b/i, '$1dl=1');
    if (/[?&]dl=1\b/i.test(raw)) return raw;
    return raw + (raw.includes('?') ? '&' : '?') + 'dl=1';
  }

  return raw;
}

/**
 * Send the visitor to an admin-provided external download link (Google Drive,
 * Dropbox, a direct MP4, etc.). Direct media files are downloaded via an anchor
 * with the `download` attribute and a nice filename; Drive/Dropbox share links
 * are first converted to their direct-download form; everything else opens in a
 * new tab. Returns false if no URL was provided.
 */
export function openDownload(url, filename = 'video') {
  if (!url) return false;
  if (isDownloadable(url)) return downloadFile(url, filename);
  const direct = toDirectDownloadUrl(url);
  window.open(direct, '_blank', 'noopener,noreferrer');
  return true;
}

/**
 * Inspect a video URL and describe how it should be played, so one "Video URL"
 * field accepts many kinds of *legal* sources. Anything with an `embed` field
 * is rendered in an <iframe> (the host's own player); `src` uses our native
 * <video> player.
 *   { kind: 'file'    , src }        -> native <video> (MP4/WebM/MKV/MOV, or unknown direct URLs)
 *   { kind: 'hls'     , src }        -> <video> + hls.js for .m3u8 streams
 *   { kind: 'youtube' , embed }      -> YouTube <iframe> player
 *   { kind: 'vimeo'   , embed }      -> Vimeo <iframe> player
 *   { kind: 'drive'   , embed }      -> Google Drive preview <iframe> player
 *   { kind: 'mega'    , embed }      -> MEGA embed <iframe> player
 *   { kind: 'none'    }              -> nothing set
 */
export function resolveVideoSource(url) {
  if (!url || !url.trim()) return { kind: 'none' };
  const raw = url.trim();

  // ── Admin-configured licensed player base (iframe embed) ──
  if (isConfiguredEmbed(raw)) {
    return { kind: 'embed', embed: raw };
  }

  // ── YouTube (watch, youtu.be, embed, shorts) ──
  const yt =
    raw.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/i);
  if (yt) {
    return { kind: 'youtube', embed: `https://www.youtube.com/embed/${yt[1]}` };
  }

  // ── Vimeo (vimeo.com/123456789 or player.vimeo.com/video/123456789) ──
  const vm = raw.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vm) {
    return { kind: 'vimeo', embed: `https://player.vimeo.com/video/${vm[1]}` };
  }

  // ── Google Drive → stream via Drive's own preview player ──
  // file/d/ID/view, open?id=ID, uc?id=ID all carry the same file id.
  const gd = raw.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]+)/i);
  if (gd) {
    return { kind: 'drive', embed: `https://drive.google.com/file/d/${gd[1]}/preview` };
  }

  // ── MEGA → stream via MEGA's embed player (keeps the #key fragment) ──
  if (/mega\.nz\//i.test(raw)) {
    const embed = raw
      .replace(/mega\.nz\/file\//i, 'mega.nz/embed/')
      .replace(/mega\.nz\/#!/i, 'mega.nz/embed/');
    return { kind: 'mega', embed };
  }

  // ── Dropbox → rewrite share link to a streamable direct URL ──
  if (/dropbox\.com/i.test(raw)) {
    let s = raw.replace(/www\.dropbox\.com/i, 'dl.dropboxusercontent.com');
    s = s.replace(/([?&])dl=\d/i, '$1raw=1');
    if (!/[?&]raw=1/i.test(s)) s += (s.includes('?') ? '&' : '?') + 'raw=1';
    return { kind: 'file', src: s };
  }

  // ── HLS stream ──
  if (/\.m3u8(\?.*)?$/i.test(raw) || raw.toLowerCase().includes('.m3u8')) {
    return { kind: 'hls', src: raw };
  }

  // ── Everything else: treat as a direct file for the native player ──
  return { kind: 'file', src: raw };
}
