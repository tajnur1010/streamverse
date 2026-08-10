// ============================================================================
// Metadata service — talks to the /api/tmdb serverless proxy for the admin
// "Auto-fill from TMDB" feature. No API key lives here; the key stays on the
// server (see api/tmdb.js). These calls only work on the deployed site (or
// `vercel dev`), where the serverless function exists.
// ============================================================================
import { GENRES, LANGUAGES } from '../utils/constants.js';

// Map TMDB genre + language names onto Movyza's own option lists.
const GENRE_BY_NAME = new Map(GENRES.map((g) => [g.name.toLowerCase(), g.id]));
// A few TMDB names differ from ours — alias them.
const GENRE_ALIASES = {
  'science fiction': 'scifi',
  'sci-fi & fantasy': 'scifi',
  'action & adventure': 'action',
  'war & politics': 'drama',
  kids: 'family',
  'tv movie': 'drama',
};

function mapGenres(names = []) {
  const out = [];
  for (const n of names) {
    const key = n.toLowerCase();
    const id = GENRE_BY_NAME.get(key) || GENRE_ALIASES[key];
    if (id && !out.includes(id)) out.push(id);
  }
  return out;
}

const LANG_CODES = new Set(LANGUAGES.map((l) => l.code));

/** Search TMDB for movies/series matching `query`. Returns [] on any failure. */
export async function searchTitles(query) {
  const q = query.trim();
  if (!q) return [];
  const r = await fetch(`/api/tmdb?action=search&query=${encodeURIComponent(q)}`);
  if (!r.ok) {
    const msg = await safeError(r);
    throw new Error(msg);
  }
  const data = await r.json();
  return data.results || [];
}

/**
 * Fetch a whole curated TMDB collection for the admin bulk-import screen.
 *   type: 'movie' | 'series'
 *   list: movie -> popular | trending | top_rated | now_playing | upcoming
 *         series -> popular | trending | top_rated | on_the_air
 * Returns { results, page, totalPages }.
 */
export async function getTmdbList({ type = 'movie', list = 'popular', page = 1 } = {}) {
  const r = await fetch(
    `/api/tmdb?action=list&type=${encodeURIComponent(type)}&list=${encodeURIComponent(
      list
    )}&page=${page}`
  );
  if (!r.ok) {
    const msg = await safeError(r);
    throw new Error(msg);
  }
  const data = await r.json();
  return {
    results: data.results || [],
    page: data.page || page,
    totalPages: data.totalPages || 1,
  };
}

/**
 * Fetch full details for a TMDB id and return a partial content form payload
 * (only the fields TMDB can provide). Genre names are converted to our ids and
 * unknown languages are dropped so the form's <select> stays valid.
 */
export async function getTitleDetails(id, type = 'movie') {
  const r = await fetch(`/api/tmdb?action=details&id=${id}&type=${type}`);
  if (!r.ok) {
    const msg = await safeError(r);
    throw new Error(msg);
  }
  const { details } = await r.json();
  if (!details) throw new Error('No details returned.');

  const patch = {
    type: details.type || type,
    title: details.title || '',
    tagline: details.tagline || '',
    description: details.description || '',
    genres: mapGenres(details.genreNames),
    posterUrl: details.posterUrl || '',
    backdropUrl: details.backdropUrl || '',
    trailerUrl: details.trailerUrl || '',
    cast: details.cast || [],
  };
  if (details.year) patch.year = details.year;
  if (details.runtime) patch.runtime = details.runtime;
  if (typeof details.rating === 'number') patch.rating = details.rating;
  if (details.language && LANG_CODES.has(details.language)) patch.language = details.language;

  return patch;
}

async function safeError(r) {
  try {
    const data = await r.json();
    return data.error || `Request failed (${r.status}).`;
  } catch {
    return `Request failed (${r.status}).`;
  }
}
