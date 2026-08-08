import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Heart, History as HistoryIcon, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useFavorites } from '../hooks/useFavorites.js';
import { getById } from '../services/catalogService.js';
import { getContinueWatching, clearProgress } from '../services/historyService.js';
import MovieGrid from '../components/movie/MovieGrid.jsx';
import MovieCard from '../components/movie/MovieCard.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { GridSkeleton } from '../components/ui/Skeleton.jsx';
import { cx } from '../utils/format.js';

const TABS = [
  { id: 'watchlist', label: 'Watchlist', icon: Heart },
  { id: 'history', label: 'Continue Watching', icon: HistoryIcon },
];

export default function Watchlist() {
  const { user } = useAuth();
  const { ids: favoriteIds } = useFavorites();

  const [tab, setTab] = useState('watchlist');
  const [favItems, setFavItems] = useState([]);
  const [historyItems, setHistoryItems] = useState([]);
  const [progressMap, setProgressMap] = useState({});
  const [loading, setLoading] = useState(true);

  // Load favorites whenever the id set changes.
  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const items = (await Promise.all(favoriteIds.map((id) => getById(id)))).filter(Boolean);
      if (active) {
        setFavItems(items);
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [favoriteIds]);

  const loadHistory = useCallback(async () => {
    if (!user) return;
    const entries = await getContinueWatching(user.id);
    const items = (await Promise.all(entries.map((e) => getById(e.contentId)))).filter(Boolean);
    const map = {};
    entries.forEach((e) => {
      if (e.duration) map[e.contentId] = Math.round((e.position / e.duration) * 100);
    });
    setHistoryItems(items);
    setProgressMap(map);
  }, [user]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleClearHistory = async () => {
    await clearProgress(user.id);
    setHistoryItems([]);
    setProgressMap({});
  };

  return (
    <div className="container-page py-8">
      <h1 className="mb-6 text-2xl font-extrabold text-white sm:text-3xl">My Library</h1>

      {/* Tabs */}
      <div className="mb-8 flex gap-2 border-b border-surface-700">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cx(
                '-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition',
                tab === t.id
                  ? 'border-brand-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              )}
            >
              <Icon size={16} /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'watchlist' && (
        <MovieGrid
          items={favItems}
          loading={loading}
          empty={
            <EmptyState
              icon={Heart}
              title="Your watchlist is empty"
              message="Tap the + on any title to save it here for later."
              action={
                <Link to="/movies" className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-surface-950">
                  Browse movies
                </Link>
              }
            />
          }
        />
      )}

      {tab === 'history' && (
        <>
          {historyItems.length > 0 && (
            <div className="mb-4 flex justify-end">
              <button
                onClick={handleClearHistory}
                className="inline-flex items-center gap-1.5 text-sm text-slate-400 transition hover:text-red-300"
              >
                <Trash2 size={15} /> Clear history
              </button>
            </div>
          )}
          {historyItems.length === 0 ? (
            <EmptyState
              icon={HistoryIcon}
              title="Nothing in progress"
              message="Titles you start watching will show up here so you can pick up where you left off."
              action={
                <Link to="/" className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-surface-950">
                  Find something to watch
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {historyItems.map((item) => (
                <MovieCard key={item.id} item={item} progress={progressMap[item.id]} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
