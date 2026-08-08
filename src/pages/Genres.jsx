import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getCatalog } from '../services/catalogService.js';
import { GENRES, genreName } from '../utils/constants.js';
import MovieGrid from '../components/movie/MovieGrid.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { cx } from '../utils/format.js';

// A little colour variety for the genre chips/tiles.
const HUES = [
  'from-rose-500/30 to-rose-500/5',
  'from-amber-500/30 to-amber-500/5',
  'from-emerald-500/30 to-emerald-500/5',
  'from-sky-500/30 to-sky-500/5',
  'from-violet-500/30 to-violet-500/5',
  'from-fuchsia-500/30 to-fuchsia-500/5',
  'from-teal-500/30 to-teal-500/5',
  'from-orange-500/30 to-orange-500/5',
];

export default function Genres() {
  const [searchParams, setSearchParams] = useSearchParams();
  const active = searchParams.get('genre') || '';

  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('idle');

  const load = useCallback(async () => {
    if (!active) {
      setItems([]);
      setStatus('idle');
      return;
    }
    setStatus('loading');
    try {
      const data = await getCatalog({ genre: active, sort: 'rating' });
      setItems(data);
      setStatus('ready');
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  }, [active]);

  useEffect(() => {
    load();
  }, [load]);

  const pick = (id) => {
    const next = new URLSearchParams(searchParams);
    if (id) next.set('genre', id);
    else next.delete('genre');
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="container-page py-8">
      <header className="mb-6">
        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">Genres</h1>
        <p className="mt-1 text-sm text-slate-400">
          Explore titles by category. Pick a genre to see everything in it.
        </p>
      </header>

      {/* Genre tiles */}
      {!active && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {GENRES.map((g, i) => (
            <button
              key={g.id}
              onClick={() => pick(g.id)}
              className={cx(
                'group relative flex h-24 items-end overflow-hidden rounded-xl border border-surface-700/60 bg-gradient-to-br p-4 text-left transition hover:scale-[1.02] hover:border-brand-500/40',
                HUES[i % HUES.length]
              )}
            >
              <span className="text-lg font-bold text-white drop-shadow">{g.name}</span>
              <span className="absolute right-3 top-3 text-3xl font-black text-white/10 transition group-hover:text-white/20">
                {g.name.charAt(0)}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Selected genre results */}
      {active && (
        <>
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <button
              onClick={() => pick('')}
              className="rounded-lg border border-surface-600 px-3 py-1.5 text-sm text-slate-300 transition hover:border-brand-400 hover:text-brand-300"
            >
              ← All genres
            </button>
            {GENRES.map((g) => (
              <button
                key={g.id}
                onClick={() => pick(g.id)}
                className={cx(
                  'rounded-full px-3 py-1.5 text-sm font-medium transition',
                  g.id === active
                    ? 'bg-brand-500 text-surface-950'
                    : 'bg-surface-700/60 text-slate-300 hover:bg-surface-600'
                )}
              >
                {g.name}
              </button>
            ))}
          </div>

          <h2 className="mb-4 text-xl font-bold text-white">{genreName(active)}</h2>

          {status === 'error' ? (
            <ErrorState onRetry={load} />
          ) : (
            <MovieGrid
              items={items}
              loading={status === 'loading'}
              empty={
                <EmptyState
                  title={`No ${genreName(active)} titles yet`}
                  message="Check back soon — the catalog is always growing."
                />
              }
            />
          )}
        </>
      )}
    </div>
  );
}
