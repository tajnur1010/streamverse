import { Link } from 'react-router-dom';
import { Clapperboard, Github, Twitter, Youtube } from 'lucide-react';

const columns = [
  {
    title: 'Browse',
    links: [
      { label: 'Home', to: '/' },
      { label: 'Movies', to: '/movies' },
      { label: 'TV Series', to: '/series' },
      { label: 'Genres', to: '/genres' },
    ],
  },
  {
    title: 'Account',
    links: [
      { label: 'My Watchlist', to: '/watchlist' },
      { label: 'Profile', to: '/profile' },
      { label: 'Sign In', to: '/login' },
      { label: 'Admin', to: '/admin' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', to: '/' },
      { label: 'Help Center', to: '/' },
      { label: 'Terms', to: '/' },
      { label: 'Privacy', to: '/' },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-surface-700/70 bg-surface-900/60">
      <div className="container-page py-12">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link to="/" className="flex items-center gap-2">
              <Clapperboard className="text-brand-500" size={26} />
              <span className="font-display text-xl font-extrabold text-white">
                Stream<span className="text-brand-500">Verse</span>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm text-slate-400">
              A demo streaming experience built with React, Vite, Tailwind and Supabase.
              Bring your own legally-licensed video sources.
            </p>
            <div className="mt-5 flex gap-3">
              {[Twitter, Youtube, Github].map((Icon, i) => (
                <a
                  key={i}
                  href="#"
                  className="rounded-lg bg-surface-700/70 p-2 text-slate-400 transition hover:bg-brand-500 hover:text-surface-950"
                  aria-label="Social link"
                >
                  <Icon size={18} />
                </a>
              ))}
            </div>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
                {col.title}
              </h4>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link to={l.to} className="text-sm text-slate-400 transition hover:text-brand-400">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 border-t border-surface-700/70 pt-6 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} StreamVerse. Built for demonstration purposes. All titles,
          artwork and descriptions are fictional.
        </div>
      </div>
    </footer>
  );
}
