import { Link } from 'react-router-dom';
import { Film, Tv, Users, Star, TrendingUp, Sparkles, Plus, ArrowRight } from 'lucide-react';
import StatCard from '../../components/admin/StatCard.jsx';
import { PageSpinner } from '../../components/ui/Spinner.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { getCatalog } from '../../services/catalogService.js';
import { listUsers } from '../../services/usersService.js';
import { formatRating } from '../../utils/format.js';

/** Admin landing screen: high-level catalog & user metrics + quick links. */
export default function AdminDashboard() {
  const { data, loading, error, refetch } = useAsync(
    () => Promise.all([getCatalog({ sort: 'newest' }), listUsers()]),
    []
  );

  if (loading) return <PageSpinner />;
  if (error) return <ErrorState onRetry={refetch} />;

  const [catalog, users] = data;
  const movies = catalog.filter((c) => c.type === 'movie');
  const series = catalog.filter((c) => c.type === 'series');
  const trending = catalog.filter((c) => c.trending);
  const featured = catalog.filter((c) => c.featured);
  const avgRating = catalog.length
    ? formatRating(catalog.reduce((s, c) => s + Number(c.rating || 0), 0) / catalog.length)
    : '—';
  const recent = catalog.slice(0, 6);

  return (
    <div className="space-y-8">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Film} tone="brand" label="Movies" value={movies.length} />
        <StatCard icon={Tv} tone="violet" label="TV series" value={series.length} />
        <StatCard icon={Users} tone="blue" label="Users" value={users.length} />
        <StatCard icon={Star} tone="green" label="Avg. rating" value={avgRating} hint="Across all titles" />
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={TrendingUp} tone="brand" label="Trending" value={trending.length} />
        <StatCard icon={Sparkles} tone="violet" label="Featured on home" value={featured.length} />
        <div className="rounded-2xl border border-surface-700/60 bg-gradient-to-br from-brand-500/15 to-transparent p-5 sm:col-span-2 xl:col-span-2">
          <p className="text-sm font-semibold text-white">Add something new</p>
          <p className="mt-1 text-sm text-slate-400">
            Create a movie or series, then set its stream URL, artwork and cast.
          </p>
          <Link
            to="/admin/content"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-surface-950 transition hover:bg-brand-400"
          >
            <Plus size={16} /> Go to content manager
          </Link>
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Recently added</h2>
          <Link to="/admin/content" className="inline-flex items-center gap-1 text-sm text-brand-300 hover:text-brand-200">
            Manage all <ArrowRight size={15} />
          </Link>
        </div>
        <div className="overflow-hidden rounded-2xl border border-surface-700/60">
          {recent.map((c, i) => (
            <div
              key={c.id}
              className={`flex items-center gap-4 px-4 py-3 ${i % 2 ? 'bg-surface-800/30' : 'bg-surface-800/50'}`}
            >
              <img
                src={c.posterUrl}
                alt=""
                className="h-14 w-10 shrink-0 rounded object-cover"
                loading="lazy"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{c.title}</p>
                <p className="truncate text-xs text-slate-400">
                  {c.type === 'series' ? 'Series' : 'Movie'} · {c.year} · ★ {formatRating(c.rating)}
                </p>
              </div>
              <Link
                to={`/title/${c.id}`}
                className="shrink-0 rounded-lg border border-surface-600 px-3 py-1.5 text-xs text-slate-300 transition hover:border-brand-400 hover:text-brand-300"
              >
                View
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
