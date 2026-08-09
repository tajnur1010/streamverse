import { SlidersHorizontal, X } from 'lucide-react';
import {
  GENRES,
  LANGUAGES,
  INDUSTRIES,
  QUALITIES,
  MIN_YEAR,
  MAX_YEAR,
} from '../../utils/constants.js';
import { cx } from '../../utils/format.js';

const years = Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }, (_, i) => MAX_YEAR - i);
const ratings = [9, 8, 7, 6, 5];

const SORTS = [
  { value: 'newest', label: 'Latest' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'year', label: 'Release Year' },
  { value: 'title', label: 'A–Z' },
  { value: 'title_desc', label: 'Z–A' },
];

/**
 * Controlled filter/sort bar. `filters` is a plain object; `onChange(patch)`
 * merges partial updates. `onReset` clears everything. Each dropdown can be
 * hidden when its value is fixed by the surrounding page (e.g. an Industry page
 * hides the Industry dropdown).
 */
export default function FilterBar({
  filters,
  onChange,
  onReset,
  showType = false,
  showGenre = true,
  showIndustry = true,
  showLanguage = true,
  showQuality = true,
}) {
  const hasActive =
    (showGenre && filters.genre) ||
    (showIndustry && filters.industry) ||
    filters.year ||
    (showLanguage && filters.language) ||
    filters.minRating ||
    (showQuality && filters.quality) ||
    (showType && filters.type);

  const Select = ({ value, onValueChange, children, label }) => (
    <select
      aria-label={label}
      value={value || ''}
      onChange={(e) => onValueChange(e.target.value || undefined)}
      className="rounded-lg border border-surface-600 bg-surface-800 px-3 py-2 text-sm text-slate-200 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
    >
      {children}
    </select>
  );

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <span className="mr-1 inline-flex items-center gap-1.5 text-sm font-medium text-slate-400">
        <SlidersHorizontal size={15} /> Filters
      </span>

      {showType && (
        <Select
          label="Type"
          value={filters.type}
          onValueChange={(v) => onChange({ type: v })}
        >
          <option value="">All types</option>
          <option value="movie">Movies</option>
          <option value="series">TV Series</option>
        </Select>
      )}

      {showGenre && (
        <Select label="Genre" value={filters.genre} onValueChange={(v) => onChange({ genre: v })}>
          <option value="">All genres</option>
          {GENRES.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </Select>
      )}

      {showIndustry && (
        <Select
          label="Industry"
          value={filters.industry}
          onValueChange={(v) => onChange({ industry: v })}
        >
          <option value="">All industries</option>
          {INDUSTRIES.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </Select>
      )}

      <Select label="Year" value={filters.year} onValueChange={(v) => onChange({ year: v })}>
        <option value="">Any year</option>
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </Select>

      {showLanguage && (
        <Select
          label="Language"
          value={filters.language}
          onValueChange={(v) => onChange({ language: v })}
        >
          <option value="">Any language</option>
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.name}
            </option>
          ))}
        </Select>
      )}

      <Select
        label="Minimum rating"
        value={filters.minRating}
        onValueChange={(v) => onChange({ minRating: v })}
      >
        <option value="">Any rating</option>
        {ratings.map((r) => (
          <option key={r} value={r}>
            {r}+ ★
          </option>
        ))}
      </Select>

      {showQuality && (
        <Select
          label="Quality"
          value={filters.quality}
          onValueChange={(v) => onChange({ quality: v })}
        >
          <option value="">Any quality</option>
          {QUALITIES.map((q) => (
            <option key={q} value={q}>
              {q}
            </option>
          ))}
        </Select>
      )}

      <div className="mx-1 hidden h-6 w-px bg-surface-600 sm:block" />

      <Select label="Sort by" value={filters.sort} onValueChange={(v) => onChange({ sort: v })}>
        {SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            Sort: {s.label}
          </option>
        ))}
      </Select>

      {hasActive && (
        <button
          onClick={onReset}
          className={cx(
            'inline-flex items-center gap-1 rounded-lg border border-surface-600 px-3 py-2 text-sm text-slate-300 transition hover:border-red-500/50 hover:text-red-300'
          )}
        >
          <X size={14} /> Clear
        </button>
      )}
    </div>
  );
}
