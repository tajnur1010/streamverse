import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getCatalog } from '../services/catalogService.js';
import MovieGrid from '../components/movie/MovieGrid.jsx';
import FilterBar from '../components/movie/FilterBar.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { SearchX } from 'lucide-react';

/**
 * Shared browse experience for Movies / Series / All. URL search params are the
 * source of truth for filters so views are shareable and back-button friendly.
 */
export default function BrowsePage({
  title,
  subtitle,
  fixedType,
  fixedGenre,
  showTypeFilter = false,
}) {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = {
    type: fixedType || searchParams.get('type') || undefined,
    genre: fixedGenre || searchParams.get('genre') || undefined,
    year: searchParams.get('year') || undefined,
    language: searchParams.get('language') || undefined,
    minRating: searchParams.get('minRating') || undefined,
    sort: searchParams.get('sort') || 'newest',
  };

  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading');

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const data = await getCatalog(filters);
      setItems(data);
      setStatus('ready');
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, fixedType, fixedGenre]);

  useEffect(() => {
    load();
  }, [load]);

  const patchFilters = (patch) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (v == null || v === '') next.delete(k);
      else next.set(k, v);
    });
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    const next = new URLSearchParams();
    if (fixedType) next.set('type', fixedType);
    if (fixedGenre) next.set('genre', fixedGenre);
    if (filters.sort) next.set('sort', filters.sort);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="container-page py-8">
      <header className="mb-6">
        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
      </header>

      <div className="mb-8 rounded-xl border border-surface-700/60 bg-surface-800/40 p-3">
        <FilterBar
          filters={filters}
          onChange={patchFilters}
          onReset={resetFilters}
          showType={showTypeFilter}
          showGenre={!fixedGenre}
        />
      </div>

      {status === 'error' ? (
        <ErrorState onRetry={load} />
      ) : (
        <>
          {status === 'ready' && (
            <p className="mb-4 text-sm text-slate-500">
              {items.length} {items.length === 1 ? 'title' : 'titles'}
            </p>
          )}
          <MovieGrid
            items={items}
            loading={status === 'loading'}
            empty={
              <EmptyState
                icon={SearchX}
                title="No titles match your filters"
                message="Try widening your filters or clearing them to see the full catalog."
              />
            }
          />
        </>
      )}
    </div>
  );
}
