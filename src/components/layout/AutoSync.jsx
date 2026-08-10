import { useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { syncLatest, isSyncDue } from '../../services/syncService.js';

// How often to re-check whether a 6-hour sync is due (the sync itself is
// throttled by isSyncDue()/last-sync timestamp, so this is cheap).
const CHECK_EVERY_MS = 30 * 60 * 1000; // 30 minutes

/**
 * Headless auto-sync. Only an authenticated admin drives it — anonymous
 * visitors never call TMDB or write to the catalog. When a sync is due it
 * quietly pulls TMDB's latest releases and adds anything new; the fresh titles
 * then show up on Home/Movies/Search on the next catalog read. Renders nothing.
 */
export default function AutoSync() {
  const { isAdmin } = useAuth();
  const running = useRef(false);

  useEffect(() => {
    if (!isAdmin) return undefined;

    const maybeSync = async () => {
      if (running.current || !isSyncDue()) return;
      running.current = true;
      try {
        await syncLatest({ pagesPerList: 1 });
      } catch {
        /* stay silent — a failed background sync must never disrupt browsing */
      } finally {
        running.current = false;
      }
    };

    maybeSync();
    const timer = setInterval(maybeSync, CHECK_EVERY_MS);
    return () => clearInterval(timer);
  }, [isAdmin]);

  return null;
}
