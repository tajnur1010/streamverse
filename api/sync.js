// ============================================================================
// Vercel serverless CRON — automatic TMDB catalog sync (server-side)
// ----------------------------------------------------------------------------
// Runs on a schedule (see vercel.json "crons") so the library stays fresh even
// when NOBODY is visiting the site. It:
//   1. pulls TMDB's latest movies (now_playing) and series (on_the_air),
//   2. skips anything already in the catalog (deduped by TMDB id, plus a
//      title+year+type guard for older hand-added rows),
//   3. inserts the new titles into Supabase using the SERVICE_ROLE key
//      (server-only — never shipped to the browser), and
//   4. records last-run time + how many were added in `sync_state`.
//
// 100% legal by design: metadata, poster, backdrop, overview, rating, genres
// and the official trailer all come from the free TMDB API. NO third-party or
// unlicensed movie-stream source is contacted. Each new title is watchable as
// its trailer; an admin can later attach a licensed full-video link per title.
//
// Required environment variables (set in Vercel → Settings → Env Vars):
//   TMDB_API_KEY                 TMDB v3 key (already used by /api/tmdb)
//   SUPABASE_URL                 your project URL (or reuse VITE_SUPABASE_URL)
//   SUPABASE_SERVICE_ROLE_KEY    the SECRET service_role key — server only!
//   CRON_SECRET (recommended)    Vercel sends it as `Authorization: Bearer …`
//                                so only the scheduler can trigger this route.
// ============================================================================

import { createClient } from '@supabase/supabase-js';

const TMDB = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p';

// Which TMDB "latest" list backs each media type.
const LATEST = [
  { type: 'movie', path: 'movie/now_playing' },
  { type: 'series', path: 'tv/on_the_air' },
];

// TMDB genre name -> Movyza genre id (mirror of src/utils/constants.js +
// src/services/metadataService.js aliases). Unmatched names are dropped.
const GENRE_IDS = new Set([
  'action', 'adventure', 'animation', 'anime', 'biography', 'comedy', 'crime',
  'documentary', 'drama', 'family', 'fantasy', 'history', 'horror', 'music',
  'musical', 'mystery', 'romance', 'scifi', 'sport', 'thriller', 'war', 'western',
]);
const GENRE_ALIASES = {
  'science fiction': 'scifi',
  'sci-fi & fantasy': 'scifi',
  'action & adventure': 'action',
  'war & politics': 'drama',
  kids: 'family',
  'tv movie': 'drama',
};
function mapGenres(tmdbGenres = []) {
  const out = [];
  for (const g of tmdbGenres) {
    const name = (g?.name || '').toLowerCase();
    const id = GENRE_IDS.has(name) ? name : GENRE_ALIASES[name];
    if (id && !out.includes(id)) out.push(id);
  }
  return out;
}

const norm = (s) => (s || '').trim().toLowerCase();

// ── TMDB helpers ─────────────────────────────────────────────────────────────
async function tmdbJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`TMDB ${r.status}`);
  return r.json();
}

/** Turn a full TMDB detail record into a Supabase `content` row. */
function toContentRow(type, m) {
  const isMovie = type === 'movie';
  const trailer = (m.videos?.results || []).find(
    (v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser')
  );
  const year = Number((m.release_date || m.first_air_date || '').slice(0, 4)) || null;
  return {
    id: `tmdb-${type}-${m.id}`, // deterministic -> naturally idempotent
    type,
    tmdb_id: m.id,
    title: m.title || m.name || 'Untitled',
    tagline: m.tagline || '',
    description: m.overview || '',
    genres: mapGenres(m.genres),
    year,
    runtime: (isMovie ? m.runtime : m.episode_run_time?.[0]) || (isMovie ? 100 : 45),
    language: m.original_language || 'en',
    rating: m.vote_average ? Math.round(m.vote_average * 10) / 10 : null,
    quality: 'HD',
    maturity: 'PG-13',
    poster_url: m.poster_path ? `${IMG}/w500${m.poster_path}` : '',
    backdrop_url: m.backdrop_path ? `${IMG}/w1280${m.backdrop_path}` : '',
    trailer_url: trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : '',
    // No video_url is set: the Watch page auto-falls back to the trailer, and an
    // admin can attach a licensed full-video link later. No pirate source here.
    video_url: '',
    download_url: '',
    cast: (m.credits?.cast || []).slice(0, 8).map((c) => ({
      name: c.name,
      role: c.character || '',
      photo: c.profile_path ? `${IMG}/w185${c.profile_path}` : '',
    })),
    seasons: isMovie ? null : [],
    trending: false,
    featured: false,
  };
}

// ── Handler ───────────────────────────────────────────────────────────────────
export default async function handler(req, res) {
  // 1) Auth — only the Vercel scheduler (or someone with the secret) may run it.
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.authorization || '';
    const qsKey = (() => {
      try {
        return new URL(req.url, 'http://x').searchParams.get('key') || '';
      } catch {
        return '';
      }
    })();
    if (auth !== `Bearer ${secret}` && qsKey !== secret) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }
  }

  // 2) Config checks.
  const TMDB_KEY = process.env.TMDB_API_KEY;
  const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!TMDB_KEY) {
    res.status(501).json({ error: 'TMDB_API_KEY is not set.' });
    return;
  }
  if (!SUPABASE_URL || !SERVICE_KEY) {
    res.status(501).json({
      error: 'Supabase server credentials missing. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.',
    });
    return;
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const pages = Math.min(Math.max(parseInt(new URL(req.url, 'http://x').searchParams.get('pages') || '1', 10) || 1, 1), 5);

  try {
    // 3) Existing catalog keys for dedupe (TMDB id + title/year/type guard).
    const { data: existing, error: readErr } = await supabase
      .from('content')
      .select('tmdb_id, type, title, year');
    if (readErr) throw readErr;

    const seenTmdb = new Set();
    const seenTitle = new Set();
    for (const row of existing || []) {
      if (row.tmdb_id != null) seenTmdb.add(`${row.type}:${row.tmdb_id}`);
      seenTitle.add(`${row.type}:${norm(row.title)}:${row.year || ''}`);
    }

    // 4) Gather candidate ids from each "latest" list.
    const candidates = [];
    for (const src of LATEST) {
      for (let page = 1; page <= pages; page++) {
        try {
          const data = await tmdbJson(
            `${TMDB}/${src.path}?api_key=${TMDB_KEY}&include_adult=false&page=${page}`
          );
          for (const m of data.results || []) {
            if (!(m.title || m.name)) continue;
            candidates.push({ type: src.type, id: m.id, title: m.title || m.name, m });
          }
        } catch {
          /* one list/page failing must not abort the whole run */
        }
      }
    }

    // 5) Keep only genuinely new titles (dedupe vs catalog and within batch).
    const fresh = [];
    for (const c of candidates) {
      const tmdbK = `${c.type}:${c.id}`;
      const year = (c.m.release_date || c.m.first_air_date || '').slice(0, 4);
      const titleK = `${c.type}:${norm(c.title)}:${year || ''}`;
      if (seenTmdb.has(tmdbK) || seenTitle.has(titleK)) continue;
      seenTmdb.add(tmdbK);
      seenTitle.add(titleK);
      fresh.push(c);
    }

    // 6) Fetch full details for each new title, then build rows.
    const rows = [];
    for (const c of fresh) {
      try {
        const tmdbType = c.type === 'series' ? 'tv' : 'movie';
        const detail = await tmdbJson(
          `${TMDB}/${tmdbType}/${c.id}?api_key=${TMDB_KEY}&append_to_response=credits,videos`
        );
        rows.push(toContentRow(c.type, detail));
      } catch {
        /* skip a single title that fails to expand */
      }
    }

    // 7) Insert. upsert on the deterministic id, ignoring any race duplicates.
    let added = 0;
    if (rows.length) {
      const { data: inserted, error: insErr } = await supabase
        .from('content')
        .upsert(rows, { onConflict: 'id', ignoreDuplicates: true })
        .select('id');
      if (insErr) throw insErr;
      added = inserted?.length ?? rows.length;
    }

    // 8) Record sync bookkeeping (last_run + counts) for the admin panel.
    const { data: prev } = await supabase
      .from('sync_state')
      .select('total_added')
      .eq('id', 1)
      .maybeSingle();
    const total = (prev?.total_added || 0) + added;
    await supabase
      .from('sync_state')
      .upsert(
        { id: 1, last_run: new Date().toISOString(), last_added: added, total_added: total, updated_at: new Date().toISOString() },
        { onConflict: 'id' }
      );

    res.status(200).json({
      ok: true,
      scanned: candidates.length,
      added,
      skipped: candidates.length - fresh.length,
      totalAdded: total,
      ranAt: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: err?.message || 'Sync failed.' });
  }
}
