import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import * as favoritesService from '../services/favoritesService.js';

/**
 * Manages the current user's watchlist with optimistic updates.
 * Returns the id set plus a toggle helper that guards against logged-out users.
 */
export function useFavorites() {
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();
  const [ids, setIds] = useState([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setIds([]);
      return;
    }
    setLoading(true);
    try {
      setIds(await favoritesService.getFavorites(user.id));
    } catch {
      /* non-fatal */
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const toggle = useCallback(
    async (contentId) => {
      if (!isAuthenticated) {
        toast.info('Sign in to save titles to your watchlist.');
        return false;
      }
      const has = ids.includes(contentId);
      // optimistic
      setIds((prev) => (has ? prev.filter((id) => id !== contentId) : [...prev, contentId]));
      try {
        await favoritesService.toggleFavorite(user.id, contentId);
        toast.success(has ? 'Removed from watchlist' : 'Added to watchlist');
        return !has;
      } catch {
        // rollback
        setIds((prev) => (has ? [...prev, contentId] : prev.filter((id) => id !== contentId)));
        toast.error('Could not update your watchlist.');
        return has;
      }
    },
    [ids, isAuthenticated, user, toast]
  );

  return {
    ids,
    loading,
    isFavorite: (id) => ids.includes(id),
    toggle,
    refresh,
  };
}
