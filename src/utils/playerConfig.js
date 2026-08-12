// ============================================================================
// Player URL generator — legal, source-agnostic auto-play by TMDB id.
// ----------------------------------------------------------------------------
// Point these at a streaming source you are LICENSED to serve (your own CDN,
// Bunny/Cloudflare Stream, a licensed provider, etc.). The app then builds each
// title's stream URL automatically from its TMDB id, so the Watch button works
// with ZERO per-title data entry. Leave the vars blank to fall back to the
// official trailer.
//
// Set in .env / Vercel (these are public build-time values — a URL template
// only, never a secret):
//   VITE_PLAYER_BASE_MOVIE = https://your-licensed-host/play/movie/{tmdbId}
//   VITE_PLAYER_BASE_TV    = https://your-licensed-host/play/tv/{tmdbId}/{season}/{episode}
//   VITE_PLAYER_KIND       = embed | file      (embed = <iframe>, file = mp4/hls)
//
// Supported placeholders: {tmdbId} {imdbId} {type} {season} {episode}
//
// NOTE: You are responsible for only pointing these at content you have the
// legal right to stream. Do not use unlicensed/pirate stream hosts.
// ============================================================================

const MOVIE_TMPL = (import.meta.env.VITE_PLAYER_BASE_MOVIE || '').trim();
const TV_TMPL = (import.meta.env.VITE_PLAYER_BASE_TV || '').trim();
export const PLAYER_KIND = (import.meta.env.VITE_PLAYER_KIND || 'embed').trim().toLowerCase();

/** True when an admin has configured at least one player template. */
export const hasPlayerBase = Boolean(MOVIE_TMPL || TV_TMPL);

function fill(tmpl, vars) {
  return tmpl.replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? String(vars[k]) : ''));
}

// The static part of a template before the first placeholder — used to tell
// whether a given URL was produced by our configured base.
function staticPrefix(tmpl) {
  const i = tmpl.indexOf('{');
  return i === -1 ? tmpl : tmpl.slice(0, i);
}

/**
 * Build the auto stream/player URL for a title from its TMDB id. Returns '' when
 * no template is configured or the title has no tmdbId (caller then falls back
 * to an explicit videoUrl or the trailer).
 */
export function buildStreamUrl(item, { season, episode } = {}) {
  if (!item) return '';
  const tmpl = item.type === 'series' ? TV_TMPL : MOVIE_TMPL;
  if (!tmpl || !item.tmdbId) return '';
  return fill(tmpl, {
    tmdbId: item.tmdbId,
    imdbId: item.imdbId || '',
    type: item.type === 'series' ? 'tv' : 'movie',
    season: season ?? 1,
    episode: episode ?? 1,
  });
}

/**
 * True if `url` was produced by a configured player base AND that base is an
 * iframe embed, so the player renders it in an <iframe> instead of the native
 * <video> element.
 */
export function isConfiguredEmbed(url) {
  if (!url || PLAYER_KIND !== 'embed') return false;
  return [MOVIE_TMPL, TV_TMPL]
    .filter(Boolean)
    .some((t) => url.startsWith(staticPrefix(t)));
}

/**
 * Detect a Mux reference and return its playback id, else ''. Admins store a
 * Mux-hosted title as one of these in the normal "Video URL" field:
 *   mux:AbCd1234...              (shorthand — recommended)
 *   https://stream.mux.com/AbCd1234....m3u8
 * The Watch page then exchanges the id for a short-lived SIGNED HLS url via the
 * server-side /api/player endpoint (the signing key never touches the browser).
 */
export function getMuxPlaybackId(url) {
  if (!url) return '';
  const raw = String(url).trim();
  const short = raw.match(/^mux:([A-Za-z0-9]+)$/i);
  if (short) return short[1];
  const full = raw.match(/stream\.mux\.com\/([A-Za-z0-9]+)(?:\.m3u8)?/i);
  if (full) return full[1];
  return '';
}
