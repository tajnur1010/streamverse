import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ChevronRight as Arrow } from 'lucide-react';
import MovieCard from './MovieCard.jsx';
import { CardSkeleton } from '../ui/Skeleton.jsx';

/**
 * Horizontally scrolling carousel of MovieCards with arrow controls.
 * `progressMap` optionally maps contentId -> percent for continue-watching.
 */
export default function MovieRow({
  title,
  items = [],
  loading = false,
  seeAllTo,
  progressMap = null,
}) {
  const scroller = useRef(null);

  const scrollBy = (dir) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({ left: dir * (el.clientWidth * 0.8), behavior: 'smooth' });
  };

  if (!loading && items.length === 0) return null;

  return (
    <section className="group/row relative">
      <div className="container-page mb-3 flex items-end justify-between">
        <h2 className="text-lg font-bold text-white sm:text-xl">{title}</h2>
        {seeAllTo && (
          <Link
            to={seeAllTo}
            className="inline-flex items-center gap-1 text-sm font-medium text-slate-400 transition hover:text-brand-400"
          >
            See all <Arrow size={15} />
          </Link>
        )}
      </div>

      <div className="relative">
        {/* arrows (desktop) */}
        <button
          onClick={() => scrollBy(-1)}
          className="absolute left-2 top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-surface-950/80 p-2 text-white opacity-0 shadow-card backdrop-blur transition hover:bg-brand-500 hover:text-surface-950 group-hover/row:opacity-100 lg:block"
          aria-label="Scroll left"
        >
          <ChevronLeft size={22} />
        </button>
        <button
          onClick={() => scrollBy(1)}
          className="absolute right-2 top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-surface-950/80 p-2 text-white opacity-0 shadow-card backdrop-blur transition hover:bg-brand-500 hover:text-surface-950 group-hover/row:opacity-100 lg:block"
          aria-label="Scroll right"
        >
          <ChevronRight size={22} />
        </button>

        <div
          ref={scroller}
          className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:px-6 lg:px-10"
        >
          {loading
            ? Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="w-[150px] shrink-0 snap-start sm:w-[170px] lg:w-[190px]">
                  <CardSkeleton />
                </div>
              ))
            : items.map((item) => (
                <div
                  key={item.id}
                  className="w-[150px] shrink-0 snap-start sm:w-[170px] lg:w-[190px]"
                >
                  <MovieCard item={item} progress={progressMap?.[item.id] ?? null} />
                </div>
              ))}
        </div>
      </div>
    </section>
  );
}
