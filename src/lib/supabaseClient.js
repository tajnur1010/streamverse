import { createClient } from '@supabase/supabase-js';

// Read public config from Vite env. Only the anon (public) key is used
// here — the service_role secret must NEVER reach the browser bundle.
const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

/**
 * True only when BOTH env vars are present. The whole app uses this flag to
 * decide between the real Supabase backend and the local demo backend, so the
 * project runs out of the box with zero configuration.
 */
export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;
