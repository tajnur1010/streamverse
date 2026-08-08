import { cx } from '../../utils/format.js';

/** Compact metric card for the admin dashboard. */
export default function StatCard({ icon: Icon, label, value, tone = 'brand', hint }) {
  const tones = {
    brand: 'text-brand-300 bg-brand-500/15',
    blue: 'text-sky-300 bg-sky-500/15',
    green: 'text-emerald-300 bg-emerald-500/15',
    violet: 'text-violet-300 bg-violet-500/15',
  };
  return (
    <div className="rounded-2xl border border-surface-700/60 bg-surface-800/50 p-5">
      <div className="flex items-center justify-between">
        <span className={cx('inline-flex h-10 w-10 items-center justify-center rounded-xl', tones[tone])}>
          {Icon && <Icon size={20} />}
        </span>
      </div>
      <p className="mt-4 text-3xl font-extrabold text-white">{value}</p>
      <p className="text-sm text-slate-400">{label}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
