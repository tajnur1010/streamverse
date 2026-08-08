import { Link } from 'react-router-dom';
import { cx } from '../../utils/format.js';

const VARIANTS = {
  primary:
    'bg-brand-500 text-surface-950 hover:bg-brand-400 focus-visible:ring-brand-400 font-semibold',
  secondary:
    'bg-surface-600/80 text-white hover:bg-surface-500 focus-visible:ring-surface-400',
  ghost: 'bg-transparent text-slate-200 hover:bg-surface-700/70 focus-visible:ring-surface-400',
  danger: 'bg-red-500/90 text-white hover:bg-red-500 focus-visible:ring-red-400',
  outline:
    'border border-surface-500 text-slate-200 hover:border-brand-400 hover:text-brand-300 focus-visible:ring-surface-400',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-4 py-2 text-sm gap-2',
  lg: 'px-6 py-3 text-base gap-2',
};

const BASE =
  'inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200 ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-900 ' +
  'disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98]';

export default function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}) {
  return (
    <button className={cx(BASE, VARIANTS[variant], SIZES[size], className)} {...props}>
      {children}
    </button>
  );
}

/** A Button or Link depending on whether `to` is provided. */
export function ButtonLink({ variant = 'primary', size = 'md', className, to, children, ...props }) {
  const cls = cx(BASE, VARIANTS[variant], SIZES[size], className);
  if (to) {
    return (
      <Link to={to} className={cls} {...props}>
        {children}
      </Link>
    );
  }
  return (
    <button className={cls} {...props}>
      {children}
    </button>
  );
}
