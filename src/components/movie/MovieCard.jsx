import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Play, Plus, Check, Star, Info } from 'lucide-react';
import SmartImage from '../ui/SmartImage.jsx';
import Badge from '../ui/Badge.jsx';
import { formatRating, formatRuntime, cx } from '../../utils/format.js';
import { genreName, languageName } from '../../utils/constants.js';
import { useFavorites } from '../../hooks/useFavorites.js';

/**
 * Poster card with a hover overlay of quick actions. Used across every grid/row.
 * `progress` (0-100) optionally renders a continue-watching bar.
 */
export default function MovieCard({ item, progress = null, className }) {
  const { isFavorite, toggle } = useFavorites();
  const saved = isFavorite(item.id);
  const detailPath = `/title/${item.id}`;

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.35 }}
      className={cx('group relative', className)}
    >
      <Link to={detailPath} className="block">
        <div className="relative overflow-hidden rounded-xl border border-surface-700/60 shadow-card">
          <SmartImage
            src={item.posterUrl}
            alt={item.title}
            className="aspect-[2/3] w-full transition-transform duration-500 group-hover:scale-105"
          />

          {/* top badges */}
          <div className="absolute inset-x-0 top-0 flex items-start justify-between p-2">
            <Badge tone="brand" className="backdrop-blur-sm">
              <Star size={11} className="mr-1 fill-brand-400 text-brand-400" />
              {formatRating(item.rating)}
            </Badge>
            <div className="flex items-center gap-1.5">
              <Badge tone={item.type === 'series' ? 'blue' : 'green'} className="backdrop-blur-sm">
                {item.type === 'series' ? 'TV' : 'Movie'}
              </Badge>
              {item.quality && (
                <Badge tone="neutral" className="bg-surface-950/70 backdrop-blur-sm">
                  {item.quality}
                </Badge>
              )}
            </div>
          </div>

          {/* hover gradient + actions */}
          <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-surface-950 via-surface-950/40 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <div className="p-3">
              <div className="mb-2 flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-surface-950">
                  <Play size={13} className="fill-current" /> Play
                </span>
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    toggle(item.id);
                  }}
                  className={cx(
                    'inline-flex h-7 w-7 items-center justify-center rounded-lg border backdrop-blur-sm transition',
                    saved
                      ? 'border-brand-500 bg-brand-500/20 text-brand-300'
                      : 'border-white/30 bg-surface-950/50 text-white hover:border-white'
                  )}
                  aria-label={saved ? 'Remove from watchlist' : 'Add to watchlist'}
                >
                  {saved ? <Check size={14} /> : <Plus size={14} />}
                </button>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/30 bg-surface-950/50 text-white">
                  <Info size={14} />
                </span>
              </div>
              <p className="line-clamp-1 text-xs text-slate-300">
                {(item.genres || []).slice(0, 2).map(genreName).join(' • ')}
              </p>
            </div>
          </div>

          {/* continue-watching progress bar */}
          {progress != null && progress > 0 && (
            <div className="absolute inset-x-0 bottom-0 h-1 bg-surface-950/70">
              <div
                className="h-full bg-brand-500"
                style={{ width: `${Math.min(100, progress)}%` }}
              />
            </div>
          )}
        </div>
      </Link>

      {/* caption */}
      <div className="mt-2 px-0.5">
        <Link to={detailPath}>
          <h3 className="line-clamp-1 text-sm font-semibold text-white transition group-hover:text-brand-400">
            {item.title}
          </h3>
        </Link>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
          <span>{item.year}</span>
          <span aria-hidden>•</span>
          <span>{item.type === 'series' ? 'Series' : formatRuntime(item.runtime)}</span>
          {item.language && (
            <>
              <span aria-hidden>•</span>
              <span>{languageName(item.language)}</span>
            </>
          )}
        </p>
      </div>
    </motion.article>
  );
}
