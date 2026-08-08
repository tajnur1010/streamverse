import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import * as authService from '../services/authService.js';
import { isSupabaseConfigured } from '../lib/supabaseClient.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load the current user on mount and subscribe to backend auth changes.
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const current = await authService.getCurrentUser();
        if (mounted) setUser(current);
      } catch {
        if (mounted) setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    const unsub = authService.onAuthChange((u) => {
      if (mounted) setUser(u);
    });
    return () => {
      mounted = false;
      unsub?.();
    };
  }, []);

  const login = useCallback(async (creds) => {
    const u = await authService.login(creds);
    setUser(u);
    return u;
  }, []);

  const register = useCallback(async (data) => {
    const u = await authService.register(data);
    // Supabase may require email confirmation; only set user if returned.
    if (u) setUser(u);
    return u;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (patch) => {
    const u = await authService.updateProfile(patch);
    setUser(u);
    return u;
  }, []);

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === 'admin',
    demoMode: !isSupabaseConfigured,
    login,
    register,
    logout,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
