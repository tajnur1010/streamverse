import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { getHomeCollections, getById } from '../services/catalogService.js';
import { getContinueWatching } from '../services/historyService.js';
import { GENRES } from '../utils/constants.js';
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
          title="Popular on StreamVerse"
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
          items={(collections?.movies || [])
            .concat(collections?.series || [])
            .filter((m) => (m.genres || []).includes('anime'))}
          loading={loading}
          seeAllTo="/anime"
        />

        {/* A couple of genre-based rows for depth */}
        {!loading &&
          ['action', 'scifi', 'drama'].map((gid) => {
            const items = (collections?.movies || [])
              .concat(collections?.series || [])
              .filter((m) => (m.genres || []).includes(gid));
            return (
              <MovieRow
                key={gid}
                title={GENRES.find((g) => g.id === gid)?.name || gid}
                items={items}
                seeAllTo={`/genres?genre=${gid}`}
              />
            );
          })}
      </div>
    </div>
  );
}
