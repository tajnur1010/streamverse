import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { getHomeCollections, getById } from '../services/catalogService.js';
import { getContinueWatching } from '../services/historyService.js';
import { INDUSTRIES, genreName } from '../utils/constants.js';
import HeroBanner from '../components/movie/HeroBanner.jsx';
import MovieRow from '../components/movie/MovieRow.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';

export default function Home() {
  const { user } = useAuth();
  const [collections, setCollections] = useState(null);
  const [continueRow, setContinueRow] = useState({ items: [], progress: {} });
  const [status, setStatus] = useState('loading'); // loading | error | ready

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const data = await getHomeCollections();
      setCollections(data);
      setStatus('ready');
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Continue-watching row (only for signed-in users).
  useEffect(() => {
    let active = true;
    (async () => {
      if (!user) {
        setContinueRow({ items: [], progress: {} });
        return;
      }
      try {
        const entries = await getContinueWatching(user.id);
        const inProgress = entries.filter(
          (e) => e.duration > 0 && e.position / e.duration < 0.95
        );
        const items = (
          await Promise.all(inProgress.map((e) => getById(e.contentId)))
        ).filter(Boolean);
        const progress = {};
        inProgress.forEach((e) => {
          progress[e.contentId] = Math.round((e.position / e.duration) * 100);
        });
        if (active) setContinueRow({ items, progress });
      } catch {
        /* ignore */
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  if (status === 'error') {
    return (
      <div className="container-page py-24">
        <ErrorState onRetry={load} />
      </div>
    );
  }

  const loading = status === 'loading';
  const featured = collections?.featured?.length
    ? collections.featured
    : collections?.trending || [];

  // Derived slices for the extra rows. MovieRow auto-hides when empty, so
  // industries/genres with no titles simply don't render.
  const allTitles = (collections?.movies || []).concat(collections?.series || []);
  const byGenre = (gid) => allTitles.filter((m) => (m.genres || []).includes(gid));
  const byLanguage = (code) => allTitles.filter((m) => m.language === code);

  // A curated set of extra genre rows for depth on the home page.
  const GENRE_ROWS = ['action', 'scifi', 'drama', 'comedy', 'thriller', 'romance', 'horror'];

  return (
    <div className="pb-16">
      {/* Hero */}
      {loading ? (
        <Skeleton className="h-[70vh] min-h-[480px] w-full rounded-none sm:h-[80vh]" />
      ) : (
        <HeroBanner items={featured} />
      )}

      {/* Rows */}
      <div className="relative z-10 -mt-8 space-y-10 sm:-mt-12">
        {continueRow.items.length > 0 && (
          <MovieRow
            title="Continue Watching"
            items={continueRow.items}
            progressMap={continueRow.progress}
          />
        )}

        <MovieRow
          title="Trending Now"
          items={collections?.trending || []}
          loading={loading}
          seeAllTo="/movies?sort=rating"
        />
        <MovieRow
          title="Popular on Movyza"
          items={collections?.popular || []}
          loading={loading}
        />
        <MovieRow
          title="Recently Added"
          items={collections?.recentlyAdded || []}
          loading={loading}
          seeAllTo="/movies?sort=newest"
        />
        <MovieRow
          title="Latest Movies"
          items={collections?.movies || []}
          loading={loading}
          seeAllTo="/movies?sort=newest"
        />
        <MovieRow
          title="Latest TV Series"
          items={collections?.series || []}
          loading={loading}
          seeAllTo="/series?sort=newest"
        />
        <MovieRow
          title="Top Rated"
          items={collections?.topRated || []}
          loading={loading}
          seeAllTo="/movies?sort=rating"
        />
        <MovieRow
          title="TV Series"
          items={collections?.series || []}
          loading={loading}
          seeAllTo="/series"
        />
        <MovieRow
          title="Anime"
          items={allTitles.filter((m) => (m.genres || []).includes('anime'))}
          loading={loading}
          seeAllTo="/anime"
        />

        {/* Industry rows — each links to its Industries page view. Empty ones hide. */}
        {!loading &&
          INDUSTRIES.map((ind) => (
            <MovieRow
              key={ind.id}
              title={ind.name}
              items={byLanguage(ind.language)}
              seeAllTo={`/industries?industry=${ind.id}`}
            />
          ))}

        {/* Genre-based rows for depth. Empty ones hide automatically. */}
        {!loading &&
          GENRE_ROWS.map((gid) => (
            <MovieRow
              key={gid}
              title={genreName(gid)}
              items={byGenre(gid)}
              seeAllTo={`/genres?genre=${gid}`}
            />
          ))}
      </div>
    </div>
  );
}
