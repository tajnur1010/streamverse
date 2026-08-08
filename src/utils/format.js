// Small presentation helpers. Pure functions, no side effects.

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
 * Send the visitor to an admin-provided external download link (Google Drive,
 * Dropbox, a direct MP4, etc.). Direct media files are downloaded via an anchor
 * with the `download` attribute and a nice filename; everything else opens in a
 * new tab (Drive/Dropbox render their own download page). Returns false if no
 * URL was provided.
 */
export function openDownload(url, filename = 'video') {
  if (!url) return false;
  if (isDownloadable(url)) return downloadFile(url, filename);
  window.open(url, '_blank', 'noopener,noreferrer');
  return true;
}

/**
 * Inspect a video URL and describe how it should be played, so one "Video URL"
 * field accepts many kinds of *legal* sources:
 *   { kind: 'file'    , src }        -> native <video> (MP4/WebM/MKV/MOV, or unknown direct URLs)
 *   { kind: 'hls'     , src }        -> <video> + hls.js for .m3u8 streams
 *   { kind: 'youtube' , embed }      -> YouTube <iframe> player
 *   { kind: 'vimeo'   , embed }      -> Vimeo <iframe> player
 *   { kind: 'none'    }              -> nothing set
 */
export function resolveVideoSource(url) {
  if (!url || !url.trim()) return { kind: 'none' };
  const raw = url.trim();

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

  // ── HLS stream ──
  if (/\.m3u8(\?.*)?$/i.test(raw) || raw.toLowerCase().includes('.m3u8')) {
    return { kind: 'hls', src: raw };
  }

  // ── Everything else: treat as a direct file for the native player ──
  return { kind: 'file', src: raw };
}
