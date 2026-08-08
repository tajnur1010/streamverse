import { cx } from '../../utils/format.js';

const TONES = {
  neutral: 'bg-surface-600/70 text-slate-300',
  brand: 'bg-brand-500/15 text-brand-300 border border-brand-500/30',
  green: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
  red: 'bg-red-500/15 text-red-300 border border-red-500/30',
  blue: 'bg-sky-500/15 text-sky-300 border border-sky-500/30',
};

export default function Badge({ children, tone = 'neutral', className }) {
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium',
        TONES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
