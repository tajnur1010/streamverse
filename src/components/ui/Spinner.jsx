import { Loader2 } from 'lucide-react';
import { cx } from '../../utils/format.js';

export default function Spinner({ size = 20, className }) {
  return (
    <Loader2 size={size} className={cx('animate-spin text-brand-400', className)} aria-label="Loading" />
  );
}

/** Full-page centered loader used by Suspense fallbacks. */
export function PageSpinner() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Spinner size={36} />
    </div>
  );
}
