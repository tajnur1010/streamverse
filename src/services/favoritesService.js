// Favorites / watchlist service.
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import { store } from './localStore.js';

export async function getFavorites(userId) {
  if (!userId) return [];
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('favorites')
      .select('content_id')
      .eq('user_id', userId);
    if (error) throw error;
    return data.map((r) => r.content_id);
  }
  return store.getFavorites()[userId] || [];
}

export async function isFavorite(userId, contentId) {
  const list = await getFavorites(userId);
  return list.includes(contentId);
}

export async function addFavorite(userId, contentId) {
  if (isSupabaseConfigured) {
    const { error } = await supabase
      .from('favorites')
      .upsert({ user_id: userId, content_id: contentId });
    if (error) throw error;
    return true;
  }
  const all = store.getFavorites();
  const set = new Set(all[userId] || []);
  set.add(contentId);
  store.setFavorites({ ...all, [userId]: [...set] });
  return true;
}

export async function removeFavorite(userId, contentId) {
  if (isSupabaseConfigured) {
    const { error } = await supabase
      .from('favorites')
      .delete()
      .eq('user_id', userId)
      .eq('content_id', contentId);
    if (error) throw error;
    return true;
  }
  const all = store.getFavorites();
  const next = (all[userId] || []).filter((id) => id !== contentId);
  store.setFavorites({ ...all, [userId]: next });
  return true;
}

export async function toggleFavorite(userId, contentId) {
  const has = await isFavorite(userId, contentId);
  if (has) {
    await removeFavorite(userId, contentId);
    return false;
  }
  await addFavorite(userId, contentId);
  return true;
}
