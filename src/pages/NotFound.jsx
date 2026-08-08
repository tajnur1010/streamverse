import { Link } from 'react-router-dom';
import { Clapperboard } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <Clapperboard size={56} className="text-brand-500" />
      <h1 className="mt-6 font-display text-6xl font-black text-white">404</h1>
      <p className="mt-2 text-lg font-semibold text-white">This scene is missing</p>
      <p className="mt-1 max-w-md text-sm text-slate-400">
        The page you're looking for has left the building. Let's get you back to something worth watching.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-lg bg-brand-500 px-6 py-3 text-sm font-semibold text-surface-950 transition hover:bg-brand-400"
      >
        Back to home
      </Link>
    </div>
  );
}
