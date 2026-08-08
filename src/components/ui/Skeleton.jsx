import { cx } from '../../utils/format.js';

const base = 'relative overflow-hidden rounded-lg bg-surface-700/60';
const shine = 'absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-surface-500/30 to-transparent';

export function Skeleton({ className }) {
  return (
    <div className={cx(base, className)} aria-hidden="true">
      <div className={shine} />
    </div>
  );
}

/** Shimmering card skeleton used in browse grids. */
export function CardSkeleton() {
  return (
    <div className="space-y-2">
      <Skeleton className="aspect-[2/3] w-full rounded-xl" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  );
}

export function GridSkeleton({ count = 12, className }) {
  return (
    <div className={cx('grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6', className)}>
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}
