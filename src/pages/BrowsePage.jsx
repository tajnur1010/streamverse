import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, SearchX } from 'lucide-react';
import { getCatalog } from '../services/catalogService.js';
import MovieGrid from '../components/movie/MovieGrid.jsx';
import FilterBar from '../components/movie/FilterBar.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

/**
 * Shared browse experience for Movies / Series / Anime / Industries / Languages.
 * URL search params are the source of truth for filters so views are shareable
 * and back-button friendly. Any of type/genre/industry/language can be "fixed"
 * by the wrapping page — a fixed facet is applied to every query and its
 * dropdown is hidden from the filter bar.
 */
export default function BrowsePage({
  title,
  subtitle,
  fixedType,
  fixedGenre,
  fixedIndustry,
  fixedLanguage,
  showTypeFilter = false,
  backTo,
  backLabel,
}) {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = {
    type: fixedType || searchParams.get('type') || undefined,
    genre: fixedGenre || searchParams.get('genre') || undefined,
    industry: fixedIndustry || searchParams.get('industry') || undefined,
    language: fixedLanguage || searchParams.get('language') || undefined,
    year: searchParams.get('year') || undefined,
    minRating: searchParams.get('minRating') || undefined,
    quality: searchParams.get('quality') || undefined,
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
  }, [searchParams, fixedType, fixedGenre, fixedIndustry, fixedLanguage]);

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
    if (fixedIndustry) next.set('industry', fixedIndustry);
    if (fixedLanguage) next.set('language', fixedLanguage);
    if (filters.sort) next.set('sort', filters.sort);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="container-page py-8">
      <header className="mb-6">
        {backTo && (
          <Link
            to={backTo}
            className="mb-2 inline-flex items-center gap-1 text-sm text-slate-400 transition hover:text-brand-400"
          >
            <ChevronLeft size={16} /> {backLabel || 'Back'}
          </Link>
        )}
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
          showIndustry={!fixedIndustry && !fixedLanguage}
          showLanguage={!fixedLanguage && !fixedIndustry}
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
