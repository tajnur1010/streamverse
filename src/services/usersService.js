// User management service — used by the admin panel.
// In demo mode this reads the local users list; with Supabase it expects a
// `profiles` table (see supabase/schema.sql). Note: listing all auth users
// normally requires a server-side admin key, so the profiles table mirrors
// public user info that is safe to read under RLS.
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import { store } from './localStore.js';

function publicUser(u) {
  if (!u) return null;
  const { password: _pw, ...rest } = u;
  return rest;
}

export async function listUsers() {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data.map((p) => ({
      id: p.id,
      name: p.name,
      email: p.email,
      role: p.role,
      avatar: p.avatar,
      createdAt: p.created_at,
    }));
  }
  return store.getUsers().map(publicUser);
}

export async function setUserRole(userId, role) {
  if (isSupabaseConfigured) {
    const { error } = await supabase.from('profiles').update({ role }).eq('id', userId);
    if (error) throw error;
    return true;
  }
  const users = store.getUsers();
  store.setUsers(users.map((u) => (u.id === userId ? { ...u, role } : u)));
  return true;
}

export async function deleteUser(userId) {
  if (isSupabaseConfigured) {
    const { error } = await supabase.from('profiles').delete().eq('id', userId);
    if (error) throw error;
    return true;
  }
  store.setUsers(store.getUsers().filter((u) => u.id !== userId));
  return true;
}
