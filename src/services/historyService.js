// Watch history / "continue watching" service. Stores playback position so the
// player can auto-resume, and powers the "Continue Watching" home row.
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import { store } from './localStore.js';

/**
 * Save/update playback progress.
 * @param {string} userId
 * @param {string} contentId
 * @param {{ position:number, duration:number, episodeId?:string }} progress
 */
export async function saveProgress(userId, contentId, progress) {
  if (!userId || !contentId) return;
  const payload = {
    position: Math.floor(progress.position || 0),
    duration: Math.floor(progress.duration || 0),
    episodeId: progress.episodeId || null,
    updatedAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured) {
    const { error } = await supabase.from('watch_history').upsert({
      user_id: userId,
      content_id: contentId,
      episode_id: payload.episodeId,
      position: payload.position,
      duration: payload.duration,
      updated_at: payload.updatedAt,
    });
    if (error) throw error;
    return;
  }

  const all = store.getHistory();
  const userHist = { ...(all[userId] || {}) };
  userHist[contentId] = payload;
  store.setHistory({ ...all, [userId]: userHist });
}

export async function getProgress(userId, contentId) {
  if (!userId || !contentId) return null;
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('watch_history')
      .select('*')
      .eq('user_id', userId)
      .eq('content_id', contentId)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      position: data.position,
      duration: data.duration,
      episodeId: data.episode_id,
      updatedAt: data.updated_at,
    };
  }
  return store.getHistory()[userId]?.[contentId] || null;
}

/** Return [{ contentId, position, duration, updatedAt, episodeId }] most-recent first. */
export async function getContinueWatching(userId) {
  if (!userId) return [];
  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('watch_history')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });
    if (error) throw error;
    return data.map((d) => ({
      contentId: d.content_id,
      position: d.position,
      duration: d.duration,
      episodeId: d.episode_id,
      updatedAt: d.updated_at,
    }));
  }

  const hist = store.getHistory()[userId] || {};
  return Object.entries(hist)
    .map(([contentId, v]) => ({ contentId, ...v }))
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}

export async function clearProgress(userId, contentId) {
  if (isSupabaseConfigured) {
    const { error } = await supabase
      .from('watch_history')
      .delete()
      .eq('user_id', userId)
      .eq('content_id', contentId);
    if (error) throw error;
    return;
  }
  const all = store.getHistory();
  const userHist = { ...(all[userId] || {}) };
  delete userHist[contentId];
  store.setHistory({ ...all, [userId]: userHist });
}
