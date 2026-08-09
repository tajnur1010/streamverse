// Browser-localStorage backing store used in DEMO MODE (no Supabase configured).
// It seeds itself on first run and exposes tiny typed helpers the services use.

import { ALL_SEED_CONTENT, SEED_USERS } from '../data/seed.js';

const KEYS = {
  content: 'sv.content',
  users: 'sv.users',
  session: 'sv.session',
  favorites: 'sv.favorites', // { [userId]: string[] contentIds }
  history: 'sv.history', // { [userId]: { [contentId]: { position, duration, updatedAt, episodeId? } } }
  seededAt: 'sv.seededAt',
};

const SEED_VERSION = '2';

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    // Storage full or unavailable (e.g. private mode) — fail soft.
    console.warn('localStore write failed', err);
  }
}

/**
 * Populate seed data. Safe to call on every app start.
 *  • First run  → seed everything.
 *  • Version bump → NON-DESTRUCTIVE upgrade: merge in any new seed titles
 *    (matched by id) without wiping content the user/admin already added.
 */
export function ensureSeeded() {
  const seededAt = read(KEYS.seededAt, null);

  if (seededAt == null) {
    write(KEYS.content, ALL_SEED_CONTENT);
    write(KEYS.users, SEED_USERS);
    if (!read(KEYS.favorites, null)) write(KEYS.favorites, {});
    if (!read(KEYS.history, null)) write(KEYS.history, {});
    write(KEYS.seededAt, SEED_VERSION);
    return;
  }

  if (seededAt !== SEED_VERSION) {
    const existing = read(KEYS.content, []);
    const existingIds = new Set(existing.map((c) => c.id));
    const additions = ALL_SEED_CONTENT.filter((c) => !existingIds.has(c.id));
    if (additions.length) write(KEYS.content, [...additions, ...existing]);
    write(KEYS.seededAt, SEED_VERSION);
  }
}

/** Wipe everything and re-seed (exposed in the admin panel for demos). */
export function resetStore() {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
  ensureSeeded();
}

export const store = {
  KEYS,
  read,
  write,
  getContent: () => read(KEYS.content, []),
  setContent: (list) => write(KEYS.content, list),
  getUsers: () => read(KEYS.users, []),
  setUsers: (list) => write(KEYS.users, list),
  getSession: () => read(KEYS.session, null),
  setSession: (s) => write(KEYS.session, s),
  clearSession: () => localStorage.removeItem(KEYS.session),
  getFavorites: () => read(KEYS.favorites, {}),
  setFavorites: (f) => write(KEYS.favorites, f),
  getHistory: () => read(KEYS.history, {}),
  setHistory: (h) => write(KEYS.history, h),
};
