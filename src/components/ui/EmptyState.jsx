import { Film } from 'lucide-react';
import { cx } from '../../utils/format.js';

export default function EmptyState({
  icon: Icon = Film,
  title = 'Nothing here yet',
  message = 'Try adjusting your filters or check back later.',
  action = null,
  className,
}) {
  return (
    <div
      className={cx(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-surface-600 bg-surface-800/40 px-6 py-16 text-center',
        className
      )}
    >
      <div className="mb-4 rounded-full bg-surface-700/70 p-4">
        <Icon size={28} className="text-slate-400" />
      </div>
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-slate-400">{message}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
