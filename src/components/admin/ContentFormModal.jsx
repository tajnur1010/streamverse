import { useState, useEffect } from 'react';
import { Save, Loader2, Plus, Trash2, Sparkles, Search as SearchIcon } from 'lucide-react';
import Modal from '../ui/Modal.jsx';
import SeasonEditor from './SeasonEditor.jsx';
import ImageInput from './ImageInput.jsx';
import { GENRES, LANGUAGES, CONTENT_TYPES } from '../../utils/constants.js';
import { cx } from '../../utils/format.js';
import { searchTitles, getTitleDetails } from '../../services/metadataService.js';

const QUALITIES = ['SD', 'HD', 'FHD', '4K'];
const MATURITIES = ['G', 'PG', 'PG-13', 'R', 'NC-17', 'TV-MA'];

const BLANK = {
  type: 'movie',
  title: '',
  tagline: '',
  description: '',
  genres: [],
  year: new Date().getFullYear(),
  runtime: 100,
  language: 'en',
  rating: 7.5,
  quality: 'HD',
  maturity: 'PG-13',
  posterUrl: '',
  backdropUrl: '',
  trailerUrl: '',
  videoUrl: '',
  downloadUrl: '',
  cast: [],
  seasons: [],
  trending: false,
  featured: false,
};

/**
 * Create/edit dialog for a catalog item. `item` = null means "create".
 * `onSave(payload)` should persist and resolve; the modal shows a spinner
 * while the promise is pending and closes on success.
 */
export default function ContentFormModal({ open, item, onClose, onSave }) {
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  // ── TMDB auto-fill state ──────────────────────────────────────────────────
  const [lookup, setLookup] = useState('');
  const [results, setResults] = useState(null); // null = idle, [] = no matches
  const [searching, setSearching] = useState(false);
  const [importing, setImporting] = useState(false);
  const [lookupError, setLookupError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(item ? { ...BLANK, ...item, seasons: item.seasons || [] } : BLANK);
      setErrors({});
      setLookup('');
      setResults(null);
      setLookupError('');
    }
  }, [open, item]);

  const set = (field, val) => setForm((f) => ({ ...f, [field]: val }));

  // ── TMDB search + import ──────────────────────────────────────────────────
  const runSearch = async (e) => {
    e?.preventDefault();
    if (!lookup.trim()) return;
    setSearching(true);
    setLookupError('');
    setResults(null);
    try {
      setResults(await searchTitles(lookup));
    } catch (err) {
      setLookupError(err.message || 'Search failed.');
    } finally {
      setSearching(false);
    }
  };

  const importTitle = async (hit) => {
    setImporting(true);
    setLookupError('');
    try {
      const patch = await getTitleDetails(hit.id, hit.type);
      // Merge into the form, keeping anything the admin already typed for
      // fields TMDB doesn't provide (video/download URLs, quality, flags…).
      setForm((f) => ({ ...f, ...patch }));
      setResults(null);
      setLookup('');
    } catch (err) {
      setLookupError(err.message || 'Could not import this title.');
    } finally {
      setImporting(false);
    }
  };

  const toggleGenre = (id) =>
    setForm((f) => ({
      ...f,
      genres: f.genres.includes(id) ? f.genres.filter((g) => g !== id) : [...f.genres, id],
    }));

  // ── Cast helpers ────────────────────────────────────────────────────────
  const addCast = () => set('cast', [...form.cast, { name: '', role: '', photo: '' }]);
  const updateCast = (i, field, val) =>
    set('cast', form.cast.map((c, idx) => (idx === i ? { ...c, [field]: val } : c)));
  const removeCast = (i) => set('cast', form.cast.filter((_, idx) => idx !== i));

  const validate = () => {
    const next = {};
    if (!form.title.trim()) next.title = 'Title is required.';
    if (!form.description.trim()) next.description = 'A description helps viewers.';
    if (form.genres.length === 0) next.genres = 'Pick at least one genre.';
    if (form.type === 'movie' && !form.videoUrl.trim()) {
      next.videoUrl = 'Movies need a video URL (or add one later).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = { ...form };
      // Movies don't carry seasons; series don't carry a top-level videoUrl.
      if (payload.type === 'movie') delete payload.seasons;
      else payload.videoUrl = undefined;
      await onSave(payload);
      onClose();
    } catch {
      setErrors((x) => ({ ...x, _form: 'Could not save. Please try again.' }));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal open={open} onClose={onClose} title={item ? 'Edit content' : 'Add content'} size="xl">
      <form onSubmit={submit} className="space-y-5">
        {/* ── Auto-fill from TMDB ─────────────────────────────────────────── */}
        <div className="rounded-xl border border-brand-500/30 bg-brand-500/[0.06] p-4">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-brand-400" />
            <span className="text-sm font-semibold text-white">Auto-fill from TMDB</span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Search a movie or series and we&apos;ll fill in the title, poster, description,
            cast, rating and more. You just add the video link.
          </p>

          <div className="mt-3 flex gap-2">
            <div className="relative flex-1">
              <SearchIcon size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                value={lookup}
                onChange={(e) => setLookup(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    runSearch();
                  }
                }}
                placeholder="e.g. Interstellar, Breaking Bad…"
                className="input pl-9"
              />
            </div>
            <button
              type="button"
              onClick={runSearch}
              disabled={searching || !lookup.trim()}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-surface-950 transition hover:bg-brand-400 disabled:opacity-60"
            >
              {searching ? <Loader2 size={15} className="animate-spin" /> : <SearchIcon size={15} />}
              Search
            </button>
          </div>

          {lookupError && (
            <p className="mt-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              {lookupError}
            </p>
          )}

          {results && results.length === 0 && !searching && (
            <p className="mt-2 text-xs text-slate-500">No matches. Try a different spelling.</p>
          )}

          {results && results.length > 0 && (
            <div className="relative mt-3 max-h-64 space-y-1.5 overflow-y-auto pr-1">
              {importing && (
                <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-surface-900/70 backdrop-blur-sm">
                  <Loader2 size={22} className="animate-spin text-brand-400" />
                </div>
              )}
              {results.map((hit) => (
                <button
                  key={`${hit.type}-${hit.id}`}
                  type="button"
                  onClick={() => importTitle(hit)}
                  disabled={importing}
                  className="flex w-full items-center gap-3 rounded-lg border border-surface-700/60 bg-surface-900/40 p-2 text-left transition hover:border-brand-400/50 hover:bg-surface-800"
                >
                  {hit.poster ? (
                    <img src={hit.poster} alt="" className="h-14 w-10 shrink-0 rounded object-cover" loading="lazy" />
                  ) : (
                    <div className="flex h-14 w-10 shrink-0 items-center justify-center rounded bg-surface-700 text-[10px] text-slate-500">
                      N/A
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">
                      {hit.title}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        {hit.year && `(${hit.year})`}
                      </span>
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                      <span className="rounded bg-surface-700 px-1.5 py-0.5 text-[10px] uppercase tracking-wide">
                        {hit.type === 'series' ? 'Series' : 'Movie'}
                      </span>
                      <span className="line-clamp-1">{hit.overview}</span>
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Type */}
        <div>
          <span className="label">Type</span>
          <div className="flex gap-2">
            {CONTENT_TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => set('type', t.id)}
                className={cx(
                  'flex-1 rounded-lg border px-4 py-2.5 text-sm font-medium transition',
                  form.type === t.id
                    ? 'border-brand-400 bg-brand-500/10 text-brand-300'
                    : 'border-surface-600 text-slate-300 hover:border-surface-500'
                )}
              >
                {t.name}
              </button>
            ))}
          </div>
        </div>

        {/* Title + tagline */}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" error={errors.title}>
            <input
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="e.g. Neon Horizon"
              className="input"
            />
          </Field>
          <Field label="Tagline">
            <input
              value={form.tagline}
              onChange={(e) => set('tagline', e.target.value)}
              placeholder="A short, punchy hook"
              className="input"
            />
          </Field>
        </div>

        {/* Description */}
        <Field label="Description" error={errors.description}>
          <textarea
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            rows={3}
            placeholder="What is this title about?"
            className="input resize-y"
          />
        </Field>

        {/* Genres */}
        <div>
          <span className="label">Genres</span>
          <div className="flex flex-wrap gap-2">
            {GENRES.map((g) => {
              const active = form.genres.includes(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => toggleGenre(g.id)}
                  className={cx(
                    'rounded-full border px-3 py-1.5 text-xs font-medium transition',
                    active
                      ? 'border-brand-400 bg-brand-500/15 text-brand-300'
                      : 'border-surface-600 text-slate-400 hover:border-surface-500 hover:text-slate-200'
                  )}
                >
                  {g.name}
                </button>
              );
            })}
          </div>
          {errors.genres && <p className="mt-1 text-xs text-red-400">{errors.genres}</p>}
        </div>
        {/* Numeric + selects */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Year">
            <input type="number" min={1900} max={2100} value={form.year}
              onChange={(e) => set('year', Number(e.target.value))} className="input" />
          </Field>
          <Field label="Runtime (min)">
            <input type="number" min={1} value={form.runtime}
              onChange={(e) => set('runtime', Number(e.target.value))} className="input" />
          </Field>
          <Field label="Rating (0–10)">
            <input type="number" min={0} max={10} step={0.1} value={form.rating}
              onChange={(e) => set('rating', Number(e.target.value))} className="input" />
          </Field>
          <Field label="Language">
            <select value={form.language} onChange={(e) => set('language', e.target.value)} className="input">
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
            </select>
          </Field>
          <Field label="Quality">
            <select value={form.quality} onChange={(e) => set('quality', e.target.value)} className="input">
              {QUALITIES.map((q) => <option key={q} value={q}>{q}</option>)}
            </select>
          </Field>
          <Field label="Maturity">
            <select value={form.maturity} onChange={(e) => set('maturity', e.target.value)} className="input">
              {MATURITIES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </Field>
        </div>

        {/* Images — paste a URL or upload a file */}
        <div className="grid gap-4 sm:grid-cols-2">
          <ImageInput
            label="Poster"
            value={form.posterUrl}
            onChange={(url) => set('posterUrl', url)}
            folder="posters"
            aspect="poster"
            hint="Portrait cover (2:3). Paste a URL or upload."
          />
          <ImageInput
            label="Backdrop"
            value={form.backdropUrl}
            onChange={(url) => set('backdropUrl', url)}
            folder="backdrops"
            aspect="video"
            hint="Wide hero image (16:9). Paste a URL or upload."
          />
        </div>

        {/* Media URLs */}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Trailer URL (YouTube / Vimeo / MP4)">
            <input value={form.trailerUrl} onChange={(e) => set('trailerUrl', e.target.value)}
              placeholder="youtube.com/watch?v=…  •  youtu.be/…  •  vimeo.com/…  •  https://…/trailer.mp4" className="input" />
          </Field>
          {form.type === 'movie' && (
            <Field label="Video URL (MP4 / HLS / YouTube / Vimeo / Drive / MEGA / Dropbox)" error={errors.videoUrl}>
              <input value={form.videoUrl} onChange={(e) => set('videoUrl', e.target.value)}
                placeholder="movie.mp4  •  stream.m3u8  •  youtube.com/…  •  drive.google.com/…  •  mega.nz/…" className="input" />
              <span className="mt-1 block text-xs text-slate-500">
                Paste a direct file (MP4/WebM/MKV), HLS (.m3u8), or a YouTube / Vimeo / Google Drive /
                MEGA / Dropbox link — the player detects the type and streams it automatically.
              </span>
            </Field>
          )}
        </div>

        {/* Download URL — external link visitors are redirected to (no upload to Supabase) */}
        <Field label="Download URL (Google Drive, Dropbox, or direct link — optional)">
          <input value={form.downloadUrl} onChange={(e) => set('downloadUrl', e.target.value)}
            placeholder="https://drive.google.com/…  or  https://…/movie.mp4" className="input" />
          <span className="mt-1 block text-xs text-slate-500">
            Leave blank to hide the Download button. Files are never uploaded here — visitors are
            sent to this external link. Google Drive / Dropbox share links are converted to a
            direct download automatically.
          </span>
        </Field>
        {/* Cast */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="label mb-0">Cast</span>
            <button
              type="button"
              onClick={addCast}
              className="inline-flex items-center gap-1.5 rounded-lg border border-surface-600 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-brand-400 hover:text-brand-300"
            >
              <Plus size={14} /> Add member
            </button>
          </div>
          {form.cast.length === 0 && (
            <p className="rounded-lg border border-dashed border-surface-600 bg-surface-900/40 px-4 py-4 text-center text-xs text-slate-500">
              No cast added yet.
            </p>
          )}
          <div className="space-y-3">
            {form.cast.map((c, i) => (
              <div key={i} className="rounded-lg border border-surface-700/60 bg-surface-900/30 p-3">
                <div className="grid items-start gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <input value={c.name} onChange={(e) => updateCast(i, 'name', e.target.value)}
                    placeholder="Actor name" className="input" />
                  <input value={c.role} onChange={(e) => updateCast(i, 'role', e.target.value)}
                    placeholder="Character" className="input" />
                  <button
                    type="button"
                    onClick={() => removeCast(i)}
                    className="justify-self-end rounded-lg p-2.5 text-slate-500 transition hover:bg-red-500/10 hover:text-red-300"
                    aria-label="Remove cast member"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="mt-2">
                  <ImageInput
                    label="Photo"
                    value={c.photo}
                    onChange={(url) => updateCast(i, 'photo', url)}
                    folder="cast"
                    aspect="square"
                    hint="Square headshot. Paste a URL or upload."
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Seasons (series only) */}
        {form.type === 'series' && (
          <div className="rounded-xl border border-surface-700/60 bg-surface-900/30 p-4">
            <SeasonEditor value={form.seasons} onChange={(next) => set('seasons', next)} />
          </div>
        )}

        {/* Flags */}
        <div className="flex flex-wrap gap-5">
          <Check label="Trending" checked={form.trending} onChange={(v) => set('trending', v)} />
          <Check label="Featured on home" checked={form.featured} onChange={(v) => set('featured', v)} />
        </div>

        {errors._form && (
          <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-sm text-red-300">
            {errors._form}
          </p>
        )}

        {/* Footer */}
        <div className="flex justify-end gap-3 border-t border-surface-700 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-surface-600 px-4 py-2 text-sm text-slate-300 transition hover:border-surface-500"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-5 py-2 text-sm font-semibold text-surface-950 transition hover:bg-brand-400 disabled:opacity-60"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {item ? 'Save changes' : 'Create'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/** Labeled form field with optional inline error. */
function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </label>
  );
}

/** Simple styled checkbox row. */
function Check({ label, checked, onChange }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-slate-200">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-surface-500 bg-surface-800 text-brand-500 focus:ring-brand-500/40"
      />
      {label}
    </label>
  );
}
