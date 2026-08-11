import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2, Film, Tv, DownloadCloud, RefreshCw, Loader2 } from 'lucide-react';
import ContentFormModal from '../../components/admin/ContentFormModal.jsx';
import BulkImportModal from '../../components/admin/BulkImportModal.jsx';
import { PageSpinner } from '../../components/ui/Spinner.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import {
  getCatalog,
  createContent,
  updateContent,
  deleteContent,
} from '../../services/catalogService.js';
import { buildContentFromTmdb, syncLatest, getSyncStatus } from '../../services/syncService.js';
import { genreName, CONTENT_TYPES } from '../../utils/constants.js';
import { formatRating, cx } from '../../utils/format.js';

/** Short, human "time ago" for the last-sync caption (e.g. "3h ago"). */
function timeAgo(ts) {
  if (!ts) return 'never';
  const diff = Date.now() - ts;
  if (diff < 60_000) return 'just now';
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

/** Admin content manager: search, filter, add / edit / delete catalog items. */
export default function AdminContent() {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    setItems(null);
    try {
      setItems(await getCatalog({ sort: 'newest' }));
    } catch {
      setError('Could not load the catalog.');
    }
  }, []);

  // Last-sync time + count for the caption under the header (DB or localStorage).
  const refreshSyncStatus = useCallback(async () => {
    try {
      setSyncStatus(await getSyncStatus());
    } catch {
      /* non-critical — the caption just stays hidden */
    }
  }, []);

  useEffect(() => {
    load();
    refreshSyncStatus();
  }, [load, refreshSyncStatus]);

  const q = query.trim().toLowerCase();
  const filtered = (items || []).filter((c) => {
    if (typeFilter !== 'all' && c.type !== typeFilter) return false;
    if (!q) return true;
    return (
      c.title.toLowerCase().includes(q) ||
      (c.genres || []).some((g) => genreName(g).toLowerCase().includes(q))
    );
  });

  const handleSave = async (payload) => {
    if (editing) {
      await updateContent(editing.id, payload);
      toast.success('Content updated.');
    } else {
      await createContent(payload);
      toast.success('Content added to the catalog.');
    }
    setModalOpen(false);
    setEditing(null);
    await load();
  };

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };
  const openEdit = (item) => {
    setEditing(item);
    setModalOpen(true);
  };

  // Bulk import: add one TMDB hit, skipping anything already in the catalog.
  // Returns 'added' | 'skipped' | 'failed' for the modal's tally.
  const handleBulkImport = async (hit) => {
    const norm = (s) => (s || '').trim().toLowerCase();
    const dup = (items || []).some(
      (c) =>
        (c.tmdbId && c.tmdbId === hit.id && c.type === hit.type) ||
        (c.type === hit.type && norm(c.title) === norm(hit.title) && String(c.year || '') === String(hit.year || ''))
    );
    if (dup) return 'skipped';
    try {
      const record = await buildContentFromTmdb(hit);
      const created = await createContent(record);
      // Keep local list in sync so subsequent hits in the same batch dedupe too.
      setItems((prev) => (prev ? [created, ...prev] : [created]));
      return 'added';
    } catch {
      return 'failed';
    }
  };

  // Sync Now: pull TMDB's latest movies/series and auto-add anything new.
  const runSyncNow = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const { added, skipped } = await syncLatest({ pagesPerList: 1 });
      if (added > 0) {
        toast.success(`Sync complete — ${added} new title${added !== 1 ? 's' : ''} added.`);
        await load();
      } else {
        toast.info(`Already up to date — nothing new (${skipped} checked).`);
      }
    } catch {
      toast.error('Sync failed. Check that TMDB is configured, then try again.');
    } finally {
      setSyncing(false);
      refreshSyncStatus();
    }
  };

  const doDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await deleteContent(confirmDelete.id);
      toast.success(`Removed "${confirmDelete.title}".`);
      setConfirmDelete(null);
      await load();
    } catch {
      toast.error('Could not delete. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-5">
      {/* Header + actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Content</h2>
          <p className="text-xs text-slate-400">
            {items ? `${items.length} title${items.length !== 1 ? 's' : ''} in the catalog` : 'Loading…'}
          </p>
          {syncStatus?.lastRun && (
            <p className="mt-0.5 text-xs text-slate-500">
              Last sync: {timeAgo(syncStatus.lastRun)} · {syncStatus.lastAdded} added
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={runSyncNow}
            disabled={syncing}
            title="Fetch the latest movies & series from TMDB and add any new ones"
            className="inline-flex items-center gap-2 rounded-lg border border-surface-600 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-brand-400 hover:text-brand-300 disabled:opacity-60"
          >
            {syncing ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
            {syncing ? 'Syncing…' : 'Sync now'}
          </button>
          <button
            onClick={() => setBulkOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-surface-600 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-brand-400 hover:text-brand-300"
          >
            <DownloadCloud size={16} /> Import from TMDB
          </button>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-surface-950 transition hover:bg-brand-400"
          >
            <Plus size={16} /> Add content
          </button>
        </div>
      </div>

      {/* Search + filter */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title or genre…"
            className="input pl-9"
          />
        </div>
        <div className="flex gap-1 rounded-lg border border-surface-600 bg-surface-800/60 p-1">
          {[{ id: 'all', name: 'All' }, ...CONTENT_TYPES].map((t) => (
            <button
              key={t.id}
              onClick={() => setTypeFilter(t.id)}
              className={cx(
                'rounded-md px-3 py-1.5 text-xs font-medium transition',
                typeFilter === t.id
                  ? 'bg-brand-500 text-surface-950'
                  : 'text-slate-300 hover:text-white'
              )}
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {!items ? (
        <PageSpinner />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Film}
          title="No titles found"
          message={
            items.length === 0
              ? 'The catalog is empty. Add your first title to get started.'
              : 'Nothing matches your search. Try a different query or filter.'
          }
          action={
            items.length === 0 && (
              <button
                onClick={openCreate}
                className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-surface-950 transition hover:bg-brand-400"
              >
                <Plus size={15} className="mr-1 inline" /> Add content
              </button>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-surface-700/60">
          <div className="hidden gap-4 border-b border-surface-700 bg-surface-800/60 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-400 sm:grid sm:grid-cols-[1fr_110px_70px_60px_120px_100px]">
            <span>Title</span>
            <span>Type</span>
            <span>Year</span>
            <span>Rating</span>
            <span>Genres</span>
            <span className="text-right">Actions</span>
          </div>
          {filtered.map((c, i) => (
            <div
              key={c.id}
              className={`grid grid-cols-[1fr_auto] items-center gap-4 px-4 py-3 sm:grid-cols-[1fr_110px_70px_60px_120px_100px] ${
                i % 2 ? 'bg-surface-800/30' : 'bg-surface-800/50'
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={c.posterUrl}
                  alt=""
                  className="h-12 w-9 shrink-0 rounded object-cover"
                  loading="lazy"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{c.title}</p>
                  <p className="truncate text-xs text-slate-500">
                    {c.tagline || (c.type === 'series' ? 'TV Series' : 'Movie')}
                  </p>
                </div>
              </div>
              <span className="hidden items-center gap-1.5 text-xs text-slate-400 sm:flex">
                {c.type === 'series' ? <Tv size={13} /> : <Film size={13} />}
                {c.type === 'series' ? 'Series' : 'Movie'}
              </span>
              <span className="hidden text-xs text-slate-400 sm:block">{c.year}</span>
              <span className="hidden text-xs font-medium text-brand-300 sm:block">
                ★ {formatRating(c.rating)}
              </span>
              <span className="hidden truncate text-xs text-slate-400 sm:block">
                {(c.genres || []).map(genreName).join(', ')}
              </span>
              <div className="flex items-center justify-end gap-1.5">
                <button
                  onClick={() => openEdit(c)}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-brand-500/10 hover:text-brand-300"
                  aria-label={`Edit ${c.title}`}
                >
                  <Pencil size={15} />
                </button>
                <button
                  onClick={() => setConfirmDelete(c)}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-red-500/10 hover:text-red-300"
                  aria-label={`Delete ${c.title}`}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / edit modal */}
      <ContentFormModal
        open={modalOpen}
        item={editing}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSave={handleSave}
      />

      {/* Bulk import from TMDB */}
      <BulkImportModal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        onImportTitle={handleBulkImport}
        onDone={load}
      />

      {/* Delete confirmation */}
      {confirmDelete && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => !deleting && setConfirmDelete(null)}
          />
          <div className="relative z-10 w-full max-w-sm rounded-2xl border border-surface-600 bg-surface-800 p-6 shadow-card animate-fade-up">
            <h3 className="text-base font-semibold text-white">Delete “{confirmDelete.title}”?</h3>
            <p className="mt-2 text-sm text-slate-400">
              This removes it from the catalog. Users will no longer see it anywhere on the site.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setConfirmDelete(null)}
                disabled={deleting}
                className="rounded-lg border border-surface-600 px-4 py-2 text-sm text-slate-300 transition hover:border-surface-500"
              >
                Cancel
              </button>
              <button
                onClick={doDelete}
                disabled={deleting}
                className="inline-flex items-center gap-2 rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-400 disabled:opacity-60"
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
