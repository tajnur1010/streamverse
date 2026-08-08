import MovieCard from './MovieCard.jsx';
import { GridSkeleton } from '../ui/Skeleton.jsx';
import EmptyState from '../ui/EmptyState.jsx';

/** Responsive poster grid with built-in loading + empty states. */
export default function MovieGrid({ items = [], loading = false, empty = null }) {
  if (loading) return <GridSkeleton count={12} />;
  if (items.length === 0) {
    return empty || <EmptyState />;
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {items.map((item) => (
        <MovieCard key={item.id} item={item} />
      ))}
    </div>
  );
}
