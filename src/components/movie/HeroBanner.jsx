import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Play, Info, Plus, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import SmartImage from '../ui/SmartImage.jsx';
import Badge from '../ui/Badge.jsx';
import RatingStars from '../ui/RatingStars.jsx';
import { formatRuntime, cx } from '../../utils/format.js';
import { genreName } from '../../utils/constants.js';
import { useFavorites } from '../../hooks/useFavorites.js';

/** Auto-rotating cinematic hero for the home page. */
export default function HeroBanner({ items = [] }) {
  const [index, setIndex] = useState(0);
  const { isFavorite, toggle } = useFavorites();
  const slides = items.slice(0, 5);
  const current = slides[index];

  // Auto-advance every 7s.
  useEffect(() => {
    if (slides.length <= 1) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % slides.length), 7000);
    return () => clearInterval(t);
  }, [slides.length]);

  if (!current) return null;

  const go = (dir) => setIndex((i) => (i + dir + slides.length) % slides.length);
  const saved = isFavorite(current.id);

  return (
    <section className="relative h-[70vh] min-h-[480px] w-full overflow-hidden sm:h-[80vh]">
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8 }}
          className="absolute inset-0"
        >
          <SmartImage
            src={current.backdropUrl}
            alt={current.title}
            className="h-full w-full"
          />
        </motion.div>
      </AnimatePresence>

      {/* gradients for legibility */}
      <div className="absolute inset-0 bg-gradient-to-t from-surface-950 via-surface-950/40 to-surface-950/20" />
      <div className="absolute inset-0 bg-gradient-to-r from-surface-950/90 via-surface-950/40 to-transparent" />

      <div className="container-page relative flex h-full items-center">
        <motion.div
          key={`${current.id}-content`}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="max-w-2xl"
        >
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge tone="brand">{current.type === 'series' ? 'Series' : 'Film'}</Badge>
            {current.featured && <Badge tone="green">Featured</Badge>}
            {current.maturity && <Badge>{current.maturity}</Badge>}
          </div>

          <h1 className="font-display text-4xl font-extrabold leading-none text-white drop-shadow-lg sm:text-5xl lg:text-6xl">
            {current.title}
          </h1>

          {current.tagline && (
            <p className="mt-3 text-base italic text-brand-200 sm:text-lg">{current.tagline}</p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-300">
            <RatingStars rating={current.rating} />
            <span>{current.year}</span>
            <span aria-hidden>•</span>
            <span>{current.type === 'series' ? 'Multiple seasons' : formatRuntime(current.runtime)}</span>
            <span aria-hidden>•</span>
            <span>{(current.genres || []).slice(0, 3).map(genreName).join(', ')}</span>
          </div>

          <p className="mt-4 line-clamp-3 max-w-xl text-sm text-slate-300 sm:text-base">
            {current.description}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to={`/watch/${current.id}`}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-6 py-3 text-sm font-semibold text-surface-950 shadow-glow transition hover:bg-brand-400 sm:text-base"
            >
              <Play size={18} className="fill-current" /> Watch Now
            </Link>
            <Link
              to={`/title/${current.id}`}
              className="inline-flex items-center gap-2 rounded-lg bg-surface-700/80 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-surface-600 sm:text-base"
            >
              <Info size={18} /> More Info
            </Link>
            <button
              onClick={() => toggle(current.id)}
              className={cx(
                'inline-flex h-11 w-11 items-center justify-center rounded-lg border backdrop-blur transition',
                saved
                  ? 'border-brand-500 bg-brand-500/20 text-brand-300'
                  : 'border-white/40 bg-surface-950/40 text-white hover:border-white'
              )}
              aria-label={saved ? 'Remove from watchlist' : 'Add to watchlist'}
            >
              {saved ? <Check size={20} /> : <Plus size={20} />}
            </button>
          </div>
        </motion.div>
      </div>

      {/* controls */}
      {slides.length > 1 && (
        <>
          <button
            onClick={() => go(-1)}
            className="absolute left-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-surface-950/50 p-2.5 text-white backdrop-blur transition hover:bg-brand-500 hover:text-surface-950 sm:block"
            aria-label="Previous"
          >
            <ChevronLeft size={22} />
          </button>
          <button
            onClick={() => go(1)}
            className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-surface-950/50 p-2.5 text-white backdrop-blur transition hover:bg-brand-500 hover:text-surface-950 sm:block"
            aria-label="Next"
          >
            <ChevronRight size={22} />
          </button>
          <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-2">
            {slides.map((s, i) => (
              <button
                key={s.id}
                onClick={() => setIndex(i)}
                className={cx(
                  'h-1.5 rounded-full transition-all',
                  i === index ? 'w-8 bg-brand-500' : 'w-4 bg-white/40 hover:bg-white/70'
                )}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
