// Auth service — Supabase Auth when configured, else a localStorage mock.
// The mock stores users and a "session" object so protected routes work in demo.

import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import { store, ensureSeeded } from './localStore.js';
import { uid } from '../utils/format.js';

ensureSeeded();

const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));

// Shape returned to the app regardless of backend.
function normalizeSupabaseUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.user_metadata?.name || user.email?.split('@')[0] || 'User',
    role: user.user_metadata?.role || 'user',
    avatar:
      user.user_metadata?.avatar ||
      `https://i.pravatar.cc/150?u=${encodeURIComponent(user.email || user.id)}`,
    createdAt: user.created_at,
  };
}

function publicUser(u) {
  if (!u) return null;
  // Never expose the demo password field to the app layer.
  const { password: _pw, ...rest } = u;
  return rest;
}

export async function getCurrentUser() {
  if (isSupabaseConfigured) {
    const { data } = await supabase.auth.getUser();
    return normalizeSupabaseUser(data?.user);
  }
  const session = store.getSession();
  if (!session) return null;
  const user = store.getUsers().find((u) => u.id === session.userId);
  return publicUser(user);
}

export async function register({ name, email, password }) {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name, role: 'user' } },
    });
    if (error) throw new Error(error.message);
    return normalizeSupabaseUser(data.user);
  }

  await delay();
  const users = store.getUsers();
  if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
    throw new Error('An account with this email already exists.');
  }
  const newUser = {
    id: uid('user'),
    name,
    email,
    password,
    role: 'user',
    avatar: `https://i.pravatar.cc/150?u=${encodeURIComponent(email)}`,
    createdAt: new Date().toISOString(),
  };
  store.setUsers([...users, newUser]);
  store.setSession({ userId: newUser.id });
  return publicUser(newUser);
}

export async function login({ email, password }) {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    return normalizeSupabaseUser(data.user);
  }

  await delay();
  const user = store
    .getUsers()
    .find((u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
  if (!user) throw new Error('Invalid email or password.');
  store.setSession({ userId: user.id });
  return publicUser(user);
}

export async function logout() {
  if (isSupabaseConfigured) {
    await supabase.auth.signOut();
    return;
  }
  store.clearSession();
}

/** Subscribe to auth changes (Supabase only). Returns an unsubscribe fn. */
export function onAuthChange(callback) {
  if (isSupabaseConfigured) {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      callback(normalizeSupabaseUser(session?.user));
    });
    return () => data.subscription.unsubscribe();
  }
  return () => {};
}

export async function updateProfile(patch) {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.auth.updateUser({ data: patch });
    if (error) throw new Error(error.message);
    return normalizeSupabaseUser(data.user);
  }
  const session = store.getSession();
  if (!session) throw new Error('Not authenticated.');
  const users = store.getUsers();
  const next = users.map((u) => (u.id === session.userId ? { ...u, ...patch } : u));
  store.setUsers(next);
  return publicUser(next.find((u) => u.id === session.userId));
}
