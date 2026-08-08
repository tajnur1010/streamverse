import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search as SearchIcon } from 'lucide-react';
import { getCatalog } from '../services/catalogService.js';
import { useDebounce } from '../hooks/useDebounce.js';
import MovieGrid from '../components/movie/MovieGrid.jsx';
import FilterBar from '../components/movie/FilterBar.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import { GridSkeleton } from '../components/ui/Skeleton.jsx';

/**
 * Real-time search across title / genre / year / language / rating.
 * Typing updates results live (debounced) and keeps ?q= in the URL.
 */
export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const inputRef = useRef(null);

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const debounced = useDebounce(query, 350);

  const filters = {
    genre: searchParams.get('genre') || undefined,
    year: searchParams.get('year') || undefined,
    language: searchParams.get('language') || undefined,
    minRating: searchParams.get('minRating') || undefined,
    type: searchParams.get('type') || undefined,
    sort: searchParams.get('sort') || 'rating',
  };

  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('idle');

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Keep ?q= in sync with the (debounced) query.
  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    if (debounced) next.set('q', debounced);
    else next.delete('q');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const load = useCallback(async () => {
    const hasCriteria =
      debounced || filters.genre || filters.year || filters.language || filters.minRating || filters.type;
    if (!hasCriteria) {
      setItems([]);
      setStatus('idle');
      return;
    }
    setStatus('loading');
    try {
      const data = await getCatalog({ ...filters, query: debounced });
      setItems(data);
      setStatus('ready');
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced, searchParams]);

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
    if (query) next.set('q', query);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="container-page py-8">
      <h1 className="mb-5 text-2xl font-extrabold text-white sm:text-3xl">Search</h1>

      {/* Big search input */}
      <div className="relative mb-5">
        <SearchIcon
          size={20}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by title, cast, or keyword…"
          className="w-full rounded-xl border border-surface-600 bg-surface-800/70 py-4 pl-12 pr-4 text-base text-white outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
          aria-label="Search"
        />
      </div>

      <div className="mb-8 rounded-xl border border-surface-700/60 bg-surface-800/40 p-3">
        <FilterBar filters={filters} onChange={patchFilters} onReset={resetFilters} showType />
      </div>

      {status === 'idle' && (
        <EmptyState
          icon={SearchIcon}
          title="Start typing to search"
          message="Search across every movie and series by title, cast member, or keyword — then refine with the filters above."
        />
      )}

      {status === 'loading' && <GridSkeleton count={12} />}

      {status === 'error' && <ErrorState onRetry={load} />}

      {status === 'ready' && (
        <>
          <p className="mb-4 text-sm text-slate-500">
            {items.length} {items.length === 1 ? 'result' : 'results'}
            {debounced && (
              <>
                {' '}for <span className="text-slate-300">“{debounced}”</span>
              </>
            )}
          </p>
          <MovieGrid
            items={items}
            empty={
              <EmptyState
                icon={SearchIcon}
                title="No results found"
                message="We couldn't find anything matching your search. Try a different term or loosen the filters."
              />
            }
          />
        </>
      )}
    </div>
  );
}
