import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Loader2,
  Check,
  CheckCheck,
  DownloadCloud,
  Film,
  Tv,
  Star,
  RefreshCw,
  X,
} from 'lucide-react';
import Modal from '../ui/Modal.jsx';
import { getTmdbList } from '../../services/metadataService.js';
import { cx } from '../../utils/format.js';

// Curated lists offered per media type (must match api/tmdb.js LISTS).
const LISTS = {
  movie: [
    { id: 'popular', name: 'Popular' },
    { id: 'trending', name: 'Trending' },
    { id: 'top_rated', name: 'Top Rated' },
    { id: 'now_playing', name: 'Now Playing' },
    { id: 'upcoming', name: 'Upcoming' },
  ],
  series: [
    { id: 'popular', name: 'Popular' },
    { id: 'trending', name: 'Trending' },
    { id: 'top_rated', name: 'Top Rated' },
    { id: 'on_the_air', name: 'On The Air' },
  ],
};

/**
 * Admin bulk-import dialog. Browses whole TMDB collections (Popular, Trending,
 * Top Rated…), lets the admin multi-select, then imports them one by one via
 * `onImportTitle(hit)` — which should persist and return
 * 'added' | 'skipped' | 'failed'. All metadata comes from the free TMDB API
 * through the server-side proxy; no key is ever exposed to the browser.
 */
export default function BulkImportModal({ open, onClose, onImportTitle, onDone }) {
  const [mediaType, setMediaType] = useState('movie'); // 'movie' | 'series'
  const [list, setList] = useState('popular');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [hits, setHits] = useState([]);
  const [selected, setSelected] = useState(() => new Map()); // key -> hit
  const [status, setStatus] = useState('idle'); // idle | loading | loadingMore | error
  const [error, setError] = useState('');

  // Import progress + result summary.
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0, label: '' });
  const [summary, setSummary] = useState(null); // { added, skipped, failed }
  const cancelRef = useRef(false);

  const keyOf = (hit) => `${hit.type}-${hit.id}`;

  // Reset everything when the media type or list changes (or on open).
  const fetchPage = useCallback(
    async (nextPage, replace) => {
      setStatus(replace ? 'loading' : 'loadingMore');
      setError('');
      try {
        const data = await getTmdbList({ type: mediaType, list, page: nextPage });
        setPage(data.page);
        setTotalPages(data.totalPages);
        setHits((prev) => (replace ? data.results : [...prev, ...data.results]));
        setStatus('idle');
      } catch (err) {
        setError(err.message || 'Could not load titles from TMDB.');
        setStatus('error');
      }
    },
    [mediaType, list]
  );

  useEffect(() => {
    if (!open) return;
    setSelected(new Map());
    setSummary(null);
    setHits([]);
    fetchPage(1, true);
  }, [open, mediaType, list, fetchPage]);

  const toggle = (hit) => {
    setSelected((prev) => {
      const next = new Map(prev);
      const k = keyOf(hit);
      if (next.has(k)) next.delete(k);
      else next.set(k, hit);
      return next;
    });
  };

  const selectAllOnPage = () => {
    setSelected((prev) => {
      const next = new Map(prev);
      hits.forEach((h) => next.set(keyOf(h), h));
      return next;
    });
  };

  const clearSelection = () => setSelected(new Map());

  const runImport = async () => {
    const queue = [...selected.values()];
    if (queue.length === 0) return;
    cancelRef.current = false;
    setImporting(true);
    setSummary(null);
    const tally = { added: 0, skipped: 0, failed: 0 };
    for (let i = 0; i < queue.length; i++) {
      if (cancelRef.current) break;
      const hit = queue[i];
      setProgress({ done: i, total: queue.length, label: hit.title });
      try {
        const result = await onImportTitle(hit);
        tally[result === 'skipped' ? 'skipped' : result === 'failed' ? 'failed' : 'added']++;
      } catch {
        tally.failed++;
      }
    }
    setProgress((p) => ({ ...p, done: queue.length }));
    setImporting(false);
    setSummary(tally);
    setSelected(new Map());
    onDone?.();
  };

  const cancelImport = () => {
    cancelRef.current = true;
  };

  const busy = status === 'loading';
  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <Modal open={open} onClose={importing ? undefined : onClose} title="Import from TMDB" size="xl">
      {/* Intro */}
      <p className="mb-4 text-sm text-slate-400">
        Browse free TMDB collections and add many titles at once. Each import brings the poster,
        description, cast, rating, genres and trailer. You add the full movie link per title later
        in the content editor.
      </p>

      {/* Media type tabs */}
      <div className="mb-3 flex gap-2">
        {[
          { id: 'movie', name: 'Movies', icon: Film },
          { id: 'series', name: 'TV Series', icon: Tv },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            disabled={importing}
            onClick={() => {
              setMediaType(t.id);
              setList('popular');
            }}
            className={cx(
              'inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition disabled:opacity-50',
              mediaType === t.id
                ? 'border-brand-400 bg-brand-500/10 text-brand-300'
                : 'border-surface-600 text-slate-300 hover:border-surface-500'
            )}
          >
            <t.icon size={15} /> {t.name}
          </button>
        ))}
      </div>

      {/* List chips */}
      <div className="mb-4 flex flex-wrap gap-2">
        {LISTS[mediaType].map((l) => (
          <button
            key={l.id}
            type="button"
            disabled={importing}
            onClick={() => setList(l.id)}
            className={cx(
              'rounded-full border px-3 py-1.5 text-xs font-medium transition disabled:opacity-50',
              list === l.id
                ? 'border-brand-400 bg-brand-500/15 text-brand-300'
                : 'border-surface-600 text-slate-400 hover:border-surface-500 hover:text-slate-200'
            )}
          >
            {l.name}
          </button>
        ))}
      </div>

      {/* Import summary banner */}
      {summary && (
        <div className="mb-4 flex flex-wrap items-center gap-4 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.07] px-4 py-3 text-sm">
          <span className="font-semibold text-emerald-300">Import complete</span>
          <span className="text-slate-300">
            <b className="text-white">{summary.added}</b> added
          </span>
          <span className="text-slate-300">
            <b className="text-white">{summary.skipped}</b> skipped (already in library)
          </span>
          <span className="text-slate-300">
            <b className="text-white">{summary.failed}</b> failed
          </span>
        </div>
      )}

      {/* Error */}
      {status === 'error' && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => fetchPage(1, true)}
            className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 px-2 py-1 font-medium hover:bg-amber-500/10"
          >
            <RefreshCw size={12} /> Retry
          </button>
        </div>
      )}

      {/* Grid */}
      {busy ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 size={26} className="animate-spin text-brand-400" />
        </div>
      ) : (
        <div className="grid max-h-[46vh] grid-cols-3 gap-3 overflow-y-auto pr-1 sm:grid-cols-4 md:grid-cols-5">
          {hits.map((hit) => {
            const isSel = selected.has(keyOf(hit));
            return (
              <button
                key={keyOf(hit)}
                type="button"
                disabled={importing}
                onClick={() => toggle(hit)}
                className={cx(
                  'group relative overflow-hidden rounded-lg border text-left transition disabled:opacity-60',
                  isSel ? 'border-brand-400 ring-2 ring-brand-500/40' : 'border-surface-700/60 hover:border-surface-500'
                )}
              >
                <div className="aspect-[2/3] w-full bg-surface-800">
                  {hit.poster ? (
                    <img src={hit.poster} alt="" className="h-full w-full object-cover" loading="lazy" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[10px] text-slate-500">
                      No poster
                    </div>
                  )}
                </div>
                {/* Select check */}
                <span
                  className={cx(
                    'absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full border transition',
                    isSel
                      ? 'border-brand-400 bg-brand-500 text-surface-950'
                      : 'border-white/40 bg-surface-950/50 text-transparent group-hover:text-white/60'
                  )}
                >
                  <Check size={14} />
                </span>
                <div className="p-2">
                  <p className="line-clamp-1 text-xs font-medium text-white">{hit.title}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                    {hit.year || '—'}
                    {hit.rating != null && (
                      <>
                        <span aria-hidden>·</span>
                        <Star size={10} className="fill-brand-400 text-brand-400" /> {hit.rating}
                      </>
                    )}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Load more */}
      {!busy && hits.length > 0 && page < totalPages && (
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            disabled={status === 'loadingMore' || importing}
            onClick={() => fetchPage(page + 1, false)}
            className="inline-flex items-center gap-2 rounded-lg border border-surface-600 px-4 py-2 text-sm text-slate-200 transition hover:border-brand-400 hover:text-brand-300 disabled:opacity-60"
          >
            {status === 'loadingMore' ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}
            Load more
          </button>
        </div>
      )}

      {/* Import progress */}
      {importing && (
        <div className="mt-4 rounded-xl border border-surface-700/60 bg-surface-900/40 p-4">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-white">
              <Loader2 size={15} className="animate-spin text-brand-400" />
              Importing {progress.done + 1} of {progress.total}…
            </span>
            <button
              type="button"
              onClick={cancelImport}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-red-300"
            >
              <X size={13} /> Stop
            </button>
          </div>
          <p className="mb-2 truncate text-xs text-slate-400">{progress.label}</p>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-700">
            <div className="h-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      {/* Footer actions */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-surface-700 pt-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={importing || hits.length === 0}
            onClick={selectAllOnPage}
            className="inline-flex items-center gap-1.5 rounded-lg border border-surface-600 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-brand-400 hover:text-brand-300 disabled:opacity-50"
          >
            <CheckCheck size={14} /> Select all shown
          </button>
          {selected.size > 0 && (
            <button
              type="button"
              disabled={importing}
              onClick={clearSelection}
              className="rounded-lg border border-surface-600 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-red-500/50 hover:text-red-300 disabled:opacity-50"
            >
              Clear
            </button>
          )}
          <span className="text-xs text-slate-500">{selected.size} selected</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={importing}
            onClick={onClose}
            className="rounded-lg border border-surface-600 px-4 py-2 text-sm text-slate-300 transition hover:border-surface-500 disabled:opacity-50"
          >
            Close
          </button>
          <button
            type="button"
            disabled={importing || selected.size === 0}
            onClick={runImport}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-5 py-2 text-sm font-semibold text-surface-950 transition hover:bg-brand-400 disabled:opacity-60"
          >
            {importing ? <Loader2 size={16} className="animate-spin" /> : <DownloadCloud size={16} />}
            Import {selected.size > 0 ? `(${selected.size})` : ''}
          </button>
        </div>
      </div>
    </Modal>
  );
}
