import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Clapperboard,
  Search,
  Menu,
  X,
  User,
  Heart,
  LogOut,
  LayoutDashboard,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { cx } from '../../utils/format.js';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Movies', to: '/movies' },
  { label: 'TV Series', to: '/series' },
  { label: 'Anime', to: '/anime' },
  { label: 'Industries', to: '/industries' },
  { label: 'Languages', to: '/languages' },
  { label: 'Genres', to: '/genres' },
];

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Solidify the bar background after scrolling a bit.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close menus on route change.
  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  // Close user dropdown when clicking outside.
  useEffect(() => {
    const onClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const submitSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
      setSearchOpen(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header
      className={cx(
        'fixed inset-x-0 top-0 z-50 transition-all duration-300',
        scrolled || mobileOpen
          ? 'border-b border-surface-700/60 bg-surface-950/90 backdrop-blur-xl'
          : 'bg-gradient-to-b from-surface-950/90 to-transparent'
      )}
    >
      <nav className="container-page flex h-16 items-center gap-4 lg:h-[72px]">
        {/* Logo */}
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <Clapperboard className="text-brand-500" size={28} />
          <span className="font-display text-lg font-extrabold text-white sm:text-xl">
            Mov<span className="text-brand-500">yza</span>
          </span>
        </Link>

        {/* Desktop links */}
        <div className="ml-4 hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              className={({ isActive }) =>
                cx(
                  'rounded-lg px-3 py-2 text-sm font-medium transition',
                  isActive
                    ? 'text-white'
                    : 'text-slate-300 hover:bg-surface-700/50 hover:text-white'
                )
              }
            >
              {l.label}
            </NavLink>
          ))}
        </div>

        <div className="flex-1" />

        {/* Desktop search */}
        <form onSubmit={submitSearch} className="hidden md:block">
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles, people..."
              className="w-44 rounded-full border border-surface-600 bg-surface-800/70 py-2 pl-9 pr-4 text-sm text-white outline-none transition focus:w-64 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              aria-label="Search"
            />
          </div>
        </form>

        {/* Mobile search toggle */}
        <button
          onClick={() => setSearchOpen((s) => !s)}
          className="rounded-lg p-2 text-slate-200 transition hover:bg-surface-700/60 md:hidden"
          aria-label="Toggle search"
        >
          <Search size={20} />
        </button>

        {/* Auth area */}
        {isAuthenticated ? (
          <div className="relative hidden md:block" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="flex items-center gap-2 rounded-full border border-surface-600 bg-surface-800/70 py-1 pl-1 pr-2 transition hover:border-brand-500/50"
            >
              <img
                src={user.avatar}
                alt=""
                className="h-7 w-7 rounded-full object-cover"
              />
              <ChevronDown size={16} className="text-slate-400" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-surface-600 bg-surface-800 shadow-card animate-fade-up">
                <div className="border-b border-surface-700 px-4 py-3">
                  <p className="truncate text-sm font-semibold text-white">{user.name}</p>
                  <p className="truncate text-xs text-slate-400">{user.email}</p>
                </div>
                <MenuItem to="/profile" icon={User}>Profile</MenuItem>
                <MenuItem to="/watchlist" icon={Heart}>My Watchlist</MenuItem>
                {isAdmin && (
                  <MenuItem to="/admin" icon={LayoutDashboard}>Admin Dashboard</MenuItem>
                )}
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-red-300 transition hover:bg-surface-700"
                >
                  <LogOut size={16} /> Sign out
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="hidden items-center gap-2 md:flex">
            <Link
              to="/login"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-200 transition hover:text-white"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-surface-950 transition hover:bg-brand-400"
            >
              Sign up
            </Link>
          </div>
        )}

        {/* Mobile hamburger */}
        <button
          onClick={() => setMobileOpen((o) => !o)}
          className="rounded-lg p-2 text-slate-200 transition hover:bg-surface-700/60 lg:hidden"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {/* Mobile search bar */}
      {searchOpen && (
        <div className="container-page pb-3 md:hidden">
          <form onSubmit={submitSearch}>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search titles, people..."
                className="input pl-9"
                aria-label="Search"
              />
            </div>
          </form>
        </div>
      )}

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="container-page border-t border-surface-700/60 pb-4 lg:hidden">
          <div className="flex flex-col gap-1 pt-3">
            {NAV_LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === '/'}
                className={({ isActive }) =>
                  cx(
                    'rounded-lg px-3 py-2.5 text-sm font-medium transition',
                    isActive ? 'bg-surface-700 text-white' : 'text-slate-300 hover:bg-surface-700/50'
                  )
                }
              >
                {l.label}
              </NavLink>
            ))}
            <div className="my-2 h-px bg-surface-700" />
            {isAuthenticated ? (
              <>
                <MobileLink to="/profile" icon={User}>Profile</MobileLink>
                <MobileLink to="/watchlist" icon={Heart}>My Watchlist</MobileLink>
                {isAdmin && <MobileLink to="/admin" icon={LayoutDashboard}>Admin</MobileLink>}
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-red-300 hover:bg-surface-700/50"
                >
                  <LogOut size={18} /> Sign out
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-1">
                <Link
                  to="/login"
                  className="flex-1 rounded-lg border border-surface-600 py-2.5 text-center text-sm font-medium text-white"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="flex-1 rounded-lg bg-brand-500 py-2.5 text-center text-sm font-semibold text-surface-950"
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

function MenuItem({ to, icon: Icon, children }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-200 transition hover:bg-surface-700"
    >
      <Icon size={16} /> {children}
    </Link>
  );
}

function MobileLink({ to, icon: Icon, children }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-200 hover:bg-surface-700/50"
    >
      <Icon size={18} /> {children}
    </Link>
  );
}
