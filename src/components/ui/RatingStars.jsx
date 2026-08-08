import { Star } from 'lucide-react';
import { formatRating } from '../../utils/format.js';

/** Compact star + numeric rating out of 10. */
export default function RatingStars({ rating, showNumber = true, size = 14, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <Star size={size} className="fill-brand-400 text-brand-400" />
      {showNumber && (
        <span className="font-semibold text-slate-200">{formatRating(rating)}</span>
      )}
    </span>
  );
}
