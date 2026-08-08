import { NavLink, Outlet, Link } from 'react-router-dom';
import { LayoutDashboard, Film, Users, Settings, ArrowLeft, Clapperboard } from 'lucide-react';
import { cx } from '../../utils/format.js';

const LINKS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/content', label: 'Content', icon: Film },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

/**
 * Chrome for every admin screen: a persistent sidebar (desktop) / top tabs
 * (mobile) plus a content outlet. Access is already gated by <AdminRoute>.
 */
export default function AdminLayout() {
  return (
    <div className="container-page py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/15 text-brand-400">
            <Clapperboard size={20} />
          </span>
          <div>
            <h1 className="text-xl font-extrabold text-white sm:text-2xl">Admin Console</h1>
            <p className="text-xs text-slate-400">Manage the StreamVerse catalog and users</p>
          </div>
        </div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-surface-600 px-3 py-2 text-sm text-slate-300 transition hover:border-brand-400 hover:text-brand-300"
        >
          <ArrowLeft size={15} /> Back to site
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        {/* Nav */}
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <nav className="flex gap-1 overflow-x-auto rounded-xl border border-surface-700/60 bg-surface-800/40 p-2 lg:flex-col">
            {LINKS.map((l) => {
              const Icon = l.icon;
              return (
                <NavLink
                  key={l.to}
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) =>
                    cx(
                      'inline-flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition',
                      isActive
                        ? 'bg-brand-500 text-surface-950'
                        : 'text-slate-300 hover:bg-surface-700/60 hover:text-white'
                    )
                  }
                >
                  <Icon size={17} /> {l.label}
                </NavLink>
              );
            })}
          </nav>
        </aside>

        {/* Content */}
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
