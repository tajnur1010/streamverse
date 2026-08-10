// Catalog service: the single source of truth for movies & series.
// Transparently uses Supabase when configured, otherwise the local demo store.

import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import { store, ensureSeeded } from './localStore.js';
import { uid } from '../utils/format.js';
import { industryLanguage } from '../utils/constants.js';

ensureSeeded();

// ── Supabase row <-> app object mapping ─────────────────────────────────────
function fromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    type: row.type,
    tmdbId: row.tmdb_id ?? undefined,
    title: row.title,
    tagline: row.tagline,
    description: row.description,
    genres: row.genres ?? [],
    year: row.year,
    runtime: row.runtime,
    language: row.language,
    rating: row.rating,
    quality: row.quality,
    maturity: row.maturity,
    posterUrl: row.poster_url,
    backdropUrl: row.backdrop_url,
    trailerUrl: row.trailer_url,
    videoUrl: row.video_url,
    downloadUrl: row.download_url,
    cast: row.cast ?? [],
    seasons: row.seasons ?? undefined,
    trending: row.trending,
    featured: row.featured,
    createdAt: row.created_at,
  };
}

function toRow(m) {
  return {
    id: m.id,
    type: m.type,
    tmdb_id: m.tmdbId ?? null,
    title: m.title,
    tagline: m.tagline,
    description: m.description,
    genres: m.genres ?? [],
    year: m.year,
    runtime: m.runtime,
    language: m.language,
    rating: m.rating,
    quality: m.quality,
    maturity: m.maturity,
    poster_url: m.posterUrl,
    backdrop_url: m.backdropUrl,
    trailer_url: m.trailerUrl,
    video_url: m.videoUrl,
    download_url: m.downloadUrl ?? null,
    cast: m.cast ?? [],
    seasons: m.seasons ?? null,
    trending: m.trending ?? false,
    featured: m.featured ?? false,
  };
}

// An `industry` filter is just a friendly alias for a language code.
function resolveLanguage(filters) {
  return filters.industry ? industryLanguage(filters.industry) : filters.language;
}

// ── Client-side filtering (demo mode) ───────────────────────────────────────
function applyFilters(list, filters = {}) {
  const { type, genre, year, minRating, quality, query, sort } = filters;
  const language = resolveLanguage(filters);
  let out = [...list];

  if (type) out = out.filter((m) => m.type === type);
  if (genre) out = out.filter((m) => (m.genres || []).includes(genre));
  if (year) out = out.filter((m) => String(m.year) === String(year));
  if (language) out = out.filter((m) => m.language === language);
  if (minRating) out = out.filter((m) => Number(m.rating) >= Number(minRating));
  if (quality) out = out.filter((m) => m.quality === quality);

  if (query) {
    const q = query.trim().toLowerCase();
    out = out.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        (m.description || '').toLowerCase().includes(q) ||
        (m.cast || []).some((c) => (c.name || '').toLowerCase().includes(q))
    );
  }

  switch (sort) {
    case 'rating':
      out.sort((a, b) => b.rating - a.rating);
      break;
    case 'year':
      out.sort((a, b) => b.year - a.year);
      break;
    case 'title':
      out.sort((a, b) => a.title.localeCompare(b.title));
      break;
    case 'title_desc':
      out.sort((a, b) => b.title.localeCompare(a.title));
      break;
    case 'newest':
    default:
      out.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
  return out;
}

// Simulate a little latency in demo mode so loading skeletons are visible.
const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms));

// ── Public API ──────────────────────────────────────────────────────────────

export async function getCatalog(filters = {}) {
  if (isSupabaseConfigured) {
    const language = resolveLanguage(filters);
    let q = supabase.from('content').select('*');
    if (filters.type) q = q.eq('type', filters.type);
    if (filters.genre) q = q.contains('genres', [filters.genre]);
    if (filters.year) q = q.eq('year', Number(filters.year));
    if (language) q = q.eq('language', language);
    if (filters.minRating) q = q.gte('rating', Number(filters.minRating));
    if (filters.quality) q = q.eq('quality', filters.quality);
    if (filters.query) q = q.ilike('title', `%${filters.query}%`);

    const sortMap = {
      rating: { column: 'rating', ascending: false },
      year: { column: 'year', ascending: false },
      title: { column: 'title', ascending: true },
      title_desc: { column: 'title', ascending: false },
      newest: { column: 'created_at', ascending: false },
    };
    const s = sortMap[filters.sort] || sortMap.newest;
    q = q.order(s.column, { ascending: s.ascending });

    const { data, error } = await q;
    if (error) throw error;
    return data.map(fromRow);
  }

  await delay();
  return applyFilters(store.getContent(), filters);
}

export async function getById(id) {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('content')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return fromRow(data);
  }
  await delay(150);
  return store.getContent().find((m) => m.id === id) || null;
}

export async function getRelated(item, limit = 12) {
  const all = await getCatalog({ type: item.type });
  return all
    .filter((m) => m.id !== item.id)
    .map((m) => ({
      m,
      overlap: (m.genres || []).filter((g) => (item.genres || []).includes(g)).length,
    }))
    .filter((x) => x.overlap > 0)
    .sort((a, b) => b.overlap - a.overlap || b.m.rating - a.m.rating)
    .slice(0, limit)
    .map((x) => x.m);
}

/** Curated home-page collections derived from the catalog flags/fields. */
export async function getHomeCollections() {
  const all = await getCatalog({ sort: 'newest' });
  const byRating = [...all].sort((a, b) => b.rating - a.rating);
  return {
    featured: all.filter((m) => m.featured),
    trending: all.filter((m) => m.trending),
    popular: byRating.slice(0, 12),
    recentlyAdded: all.slice(0, 12),
    topRated: byRating.filter((m) => m.rating >= 8).slice(0, 12),
    series: all.filter((m) => m.type === 'series'),
    movies: all.filter((m) => m.type === 'movie'),
  };
}

// ── Admin CRUD ───────────────────────────────────────────────────────────────

export async function createContent(payload) {
  const record = { ...payload, id: payload.id || uid(payload.type || 'mv'), createdAt: new Date().toISOString() };
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.from('content').insert(toRow(record)).select().single();
    if (error) throw error;
    return fromRow(data);
  }
  const list = store.getContent();
  store.setContent([record, ...list]);
  return record;
}

export async function updateContent(id, payload) {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('content')
      .update(toRow({ ...payload, id }))
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return fromRow(data);
  }
  const list = store.getContent();
  const next = list.map((m) => (m.id === id ? { ...m, ...payload, id } : m));
  store.setContent(next);
  return next.find((m) => m.id === id);
}

export async function deleteContent(id) {
  if (isSupabaseConfigured) {
    const { error } = await supabase.from('content').delete().eq('id', id);
    if (error) throw error;
    return true;
  }
  store.setContent(store.getContent().filter((m) => m.id !== id));
  return true;
}
