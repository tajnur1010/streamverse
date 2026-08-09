import { useSearchParams } from 'react-router-dom';
import { LANGUAGES, languageName } from '../utils/constants.js';
import BrowsePage from './BrowsePage.jsx';
import { cx } from '../utils/format.js';

// Colour variety for the language tiles (mirrors the Genres/Industries pages).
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

/**
 * Languages landing: a tile grid of every supported language. Picking one
 * delegates to the shared BrowsePage with the language fixed, reusing the full
 * filter/sort experience.
 */
export default function Languages() {
  const [searchParams, setSearchParams] = useSearchParams();
  const active = searchParams.get('language') || '';

  const pick = (code) => {
    const next = new URLSearchParams(searchParams);
    if (code) next.set('language', code);
    else next.delete('language');
    setSearchParams(next, { replace: true });
  };

  if (active) {
    return (
      <BrowsePage
        title={languageName(active)}
        subtitle={`Explore ${languageName(active)} movies and series. Filter by type, genre, year and rating.`}
        fixedLanguage={active}
        showTypeFilter
        backTo="/languages"
        backLabel="All languages"
      />
    );
  }

  return (
    <div className="container-page py-8">
      <header className="mb-6">
        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">Languages</h1>
        <p className="mt-1 text-sm text-slate-400">
          Browse by spoken language. Pick one to see everything in it.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {LANGUAGES.map((lang, i) => (
          <button
            key={lang.code}
            onClick={() => pick(lang.code)}
            className={cx(
              'group relative flex h-24 items-end overflow-hidden rounded-xl border border-surface-700/60 bg-gradient-to-br p-4 text-left transition hover:scale-[1.02] hover:border-brand-500/40',
              HUES[i % HUES.length]
            )}
          >
            <span className="text-lg font-bold text-white drop-shadow">{lang.name}</span>
            <span className="absolute right-3 top-3 text-3xl font-black text-white/10 transition group-hover:text-white/20">
              {lang.name.charAt(0)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
