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
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';

// Which TMDB lists count as "new releases" for the automatic sync.
const LATEST_SOURCES = [
  { type: 'movie', list: 'now_playing' },
  { type: 'series', list: 'on_the_air' },
];

const LAST_SYNC_KEY = 'movyza:last_sync';
const LAST_ADDED_KEY = 'movyza:last_added';
const TOTAL_ADDED_KEY = 'movyza:total_added';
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
export function isSyncDue() {
  return Date.now() - getLastSync() > SYNC_INTERVAL_MS;
}

/**
 * Persist the outcome of a sync run. Always updates localStorage (drives the
 * 6-hour throttle + demo-mode display); when Supabase is configured it also
 * upserts the shared `sync_state` row so the figure matches server-cron runs.
 * A logged-in admin satisfies the sync_state RLS write policy.
 */
export async function recordSyncState(added = 0) {
  const now = Date.now();
  try {
    localStorage.setItem(LAST_SYNC_KEY, String(now));
    localStorage.setItem(LAST_ADDED_KEY, String(added));
    const prevTotal = Number(localStorage.getItem(TOTAL_ADDED_KEY)) || 0;
    localStorage.setItem(TOTAL_ADDED_KEY, String(prevTotal + added));
  } catch {
    /* ignore storage errors */
  }

  if (isSupabaseConfigured && supabase) {
    try {
      const { data: prev } = await supabase
        .from('sync_state')
        .select('total_added')
        .eq('id', 1)
        .maybeSingle();
      const total = (prev?.total_added || 0) + added;
      await supabase.from('sync_state').upsert(
        {
          id: 1,
          last_run: new Date(now).toISOString(),
          last_added: added,
          total_added: total,
          updated_at: new Date(now).toISOString(),
        },
        { onConflict: 'id' }
      );
    } catch {
      /* a failed state write must not break the sync itself */
    }
  }
}

/**
 * Read the latest sync status for the admin panel.
 * Returns { lastRun: number|null (ms epoch), lastAdded, totalAdded }.
 * Prefers the shared Supabase row (so server-cron runs are reflected), and
 * falls back to localStorage in demo mode / on error.
 */
export async function getSyncStatus() {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data } = await supabase
        .from('sync_state')
        .select('last_run, last_added, total_added')
        .eq('id', 1)
        .maybeSingle();
      if (data) {
        return {
          lastRun: data.last_run ? new Date(data.last_run).getTime() : null,
          lastAdded: data.last_added || 0,
          totalAdded: data.total_added || 0,
        };
      }
    } catch {
      /* fall through to localStorage */
    }
  }
  const lastRun = getLastSync();
  let lastAdded = 0;
  let totalAdded = 0;
  try {
    lastAdded = Number(localStorage.getItem(LAST_ADDED_KEY)) || 0;
    totalAdded = Number(localStorage.getItem(TOTAL_ADDED_KEY)) || 0;
  } catch {
    /* ignore */
  }
  return { lastRun: lastRun || null, lastAdded, totalAdded };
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
  await recordSyncState(added);

  return { scanned: candidates.length, added, failed, skipped: candidates.length - fresh.length };
}
