// ============================================================================
// Catalog auto-sync — keeps the library fresh from TMDB's own "latest" lists.
// ----------------------------------------------------------------------------
// Legal by design: metadata + poster + trailer come from the free TMDB API
// (via the /api/tmdb server proxy). New titles are added to the SAME database
// through the existing catalogService, deduped by TMDB id (falling back to
// title+year+type so it works even without a tmdb_id column). Each movie is
// immediately watchable as its trailer; an admin swaps in a licensed full
// video link per title afterwards. No third-party/pirate stream is ever wired.
// ============================================================================

import { getCatalog, createContent } from './catalogService.js';
import { getTmdbList, getTitleDetails } from './metadataService.js';

// Which TMDB lists count as "new releases" for the automatic sync.
const LATEST_SOURCES = [
  { type: 'movie', list: 'now_playing' },
  { type: 'series', list: 'on_the_air' },
];

const LAST_SYNC_KEY = 'movyza:last_sync';
export const SYNC_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours

// ── Duplicate detection ─────────────────────────────────────────────────────
const norm = (s) => (s || '').trim().toLowerCase();
const titleKey = (x) => `tt:${x.type}:${norm(x.title)}:${x.year || ''}`;
const tmdbKey = (id, type) => `tmdb:${type}:${id}`;

/** Build a Set of keys (both id-based and title-based) for the existing catalog. */
function buildSeenSet(existing) {
  const seen = new Set();
  for (const item of existing) {
    seen.add(titleKey(item));
    if (item.tmdbId) seen.add(tmdbKey(item.tmdbId, item.type));
  }
  return seen;
}

/** True if this TMDB hit already exists (by id or by title+year+type). */
function isKnown(hit, seen) {
  return seen.has(tmdbKey(hit.id, hit.type)) || seen.has(titleKey(hit));
}

// ── TMDB hit -> content record ──────────────────────────────────────────────
/**
 * Turn a TMDB search/list hit into a full content payload by pulling its
 * details (poster, cast, genres, trailer…) and applying sensible defaults.
 * For movies the trailer becomes the initial videoUrl so the title is
 * immediately playable; replace it with a licensed link later.
 */
export async function buildContentFromTmdb(hit) {
  const patch = await getTitleDetails(hit.id, hit.type);
  const type = patch.type || hit.type;
  const isMovie = type === 'movie';
  // Start from the same safe defaults the admin form uses, so a title is valid
  // even when TMDB omits a field (year, runtime, language, rating…).
  return {
    type,
    tagline: '',
    year: new Date().getFullYear(),
    runtime: isMovie ? 100 : 45,
    language: 'en',
    rating: 7.5,
    ...patch,
    tmdbId: hit.id,
    quality: 'HD',
    maturity: 'PG-13',
    // Leave videoUrl empty: the Watch page auto-resolves a source at play time
    // (configured licensed player base by TMDB id, else the official trailer),
    // so no per-title URL entry is needed. trailerUrl is kept via ...patch.
    videoUrl: '',
    downloadUrl: '',
    seasons: isMovie ? undefined : [],
    trending: false,
    featured: false,
  };
}

// ── Last-sync bookkeeping ────────────────────────────────────────────────────
export function getLastSync() {
  try {
    return Number(localStorage.getItem(LAST_SYNC_KEY)) || 0;
  } catch {
    return 0;
  }
}
function markSynced() {
  try {
    localStorage.setItem(LAST_SYNC_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
}
export function isSyncDue() {
  return Date.now() - getLastSync() > SYNC_INTERVAL_MS;
}

// ── The sync itself ──────────────────────────────────────────────────────────
/**
 * Pull the latest movies & series from TMDB, add any that aren't already in the
 * catalog, and return a summary. `pagesPerList` controls how deep to scan.
 * `onProgress({ done, total, label })` fires as each new title is added.
 */
export async function syncLatest({ pagesPerList = 1, onProgress } = {}) {
  const existing = await getCatalog({});
  const seen = buildSeenSet(existing);

  // Gather candidate hits from every "latest" list.
  const candidates = [];
  for (const src of LATEST_SOURCES) {
    for (let page = 1; page <= pagesPerList; page++) {
      try {
        const { results } = await getTmdbList({ type: src.type, list: src.list, page });
        candidates.push(...results);
      } catch {
        /* one list failing shouldn't abort the whole sync */
      }
    }
  }

  // Keep only genuinely new titles (dedupe against catalog and within the batch).
  const fresh = [];
  for (const hit of candidates) {
    if (isKnown(hit, seen)) continue;
    seen.add(titleKey(hit));
    seen.add(tmdbKey(hit.id, hit.type));
    fresh.push(hit);
  }

  let added = 0;
  let failed = 0;
  for (let i = 0; i < fresh.length; i++) {
    onProgress?.({ done: i, total: fresh.length, label: fresh[i].title });
    try {
      await createContent(await buildContentFromTmdb(fresh[i]));
      added++;
    } catch {
      failed++;
    }
  }
  onProgress?.({ done: fresh.length, total: fresh.length, label: '' });
  markSynced();

  return { scanned: candidates.length, added, failed, skipped: candidates.length - fresh.length };
}
