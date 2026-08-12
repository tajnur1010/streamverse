import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Plus, Check, List, ChevronRight, Download, Loader2 } from 'lucide-react';
import { getById } from '../services/catalogService.js';
import { getProgress, saveProgress } from '../services/historyService.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useFavorites } from '../hooks/useFavorites.js';
import VideoPlayer from '../components/player/VideoPlayer.jsx';
import { PageSpinner } from '../components/ui/Spinner.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Badge from '../components/ui/Badge.jsx';
import RatingStars from '../components/ui/RatingStars.jsx';
import { formatRuntime, cx, openDownload, slugifyFilename } from '../utils/format.js';
import { buildStreamUrl, getMuxPlaybackId } from '../utils/playerConfig.js';
import { resolveMuxSource } from '../services/playerService.js';
import { genreName } from '../utils/constants.js';

/**
 * Flattens a series' seasons into an ordered episode list so we can find the
 * "next" episode across season boundaries.
 */
function flattenEpisodes(series) {
  if (!series?.seasons) return [];
  const out = [];
  series.seasons.forEach((s) =>
    s.episodes.forEach((ep) => out.push({ ...ep, season: s.season }))
  );
  return out;
}

export default function Watch() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isFavorite, toggle } = useFavorites();

  const [item, setItem] = useState(null);
  const [startAt, setStartAt] = useState(0);
  const [status, setStatus] = useState('loading');

  const seasonParam = searchParams.get('s');
  const episodeParam = searchParams.get('e');

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const data = await getById(id);
      if (!data) {
        setStatus('notfound');
        return;
      }
      setItem(data);
      // Resume position (movies keyed by content; series resume handled below).
      if (user) {
        const prog = await getProgress(user.id, id);
        if (prog?.position) setStartAt(prog.position);
      }
      setStatus('ready');
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  }, [id, user]);

  useEffect(() => {
    load();
  }, [load]);

  const episodes = useMemo(() => flattenEpisodes(item), [item]);

  // Resolve the current episode for a series.
  const currentEpisode = useMemo(() => {
    if (item?.type !== 'series' || episodes.length === 0) return null;
    if (seasonParam && episodeParam) {
      return (
        episodes.find(
          (e) => String(e.season) === seasonParam && String(e.episode) === episodeParam
        ) || episodes[0]
      );
    }
    return episodes[0];
  }, [item, episodes, seasonParam, episodeParam]);

  const currentIndex = currentEpisode
    ? episodes.findIndex((e) => e.id === currentEpisode.id)
    : -1;
  const nextEpisode = currentIndex >= 0 ? episodes[currentIndex + 1] : null;

  // Resolve what to play, in priority order:
  //   1. an explicit admin-provided URL (per title / per episode)
  //   2. an auto-generated stream URL from the title's TMDB id (if a licensed
  //      player base is configured) — so Watch works with no manual entry
  //   3. the official trailer as an always-available fallback
  const explicitSrc = item?.type === 'series' ? currentEpisode?.videoUrl : item?.videoUrl;
  const autoSrc = buildStreamUrl(item, {
    season: currentEpisode?.season,
    episode: currentEpisode?.episode,
  });
  const rawSrc = explicitSrc || autoSrc || item?.trailerUrl || '';

  // If the chosen source is a Mux reference ("mux:<id>" or a stream.mux.com
  // link), exchange it for a short-lived SIGNED HLS url minted server-side by
  // /api/player (the Mux signing key never reaches the browser). Every other
  // source — YouTube, Drive, MP4, HLS, the trailer — passes through untouched.
  const muxId = getMuxPlaybackId(rawSrc);
  const [muxSrc, setMuxSrc] = useState('');
  const [muxState, setMuxState] = useState('idle'); // idle | resolving | ready | failed

  useEffect(() => {
    let cancelled = false;
    if (!muxId) {
      setMuxSrc('');
      setMuxState('idle');
      return undefined;
    }
    setMuxState('resolving');
    setMuxSrc('');
    resolveMuxSource(muxId).then((resolved) => {
      if (cancelled) return;
      setMuxSrc(resolved);
      setMuxState(resolved ? 'ready' : 'failed');
    });
    return () => {
      cancelled = true;
    };
  }, [muxId]);

  // While a Mux ref is still being signed, show a loader (not the "no source"
  // box). Non-Mux titles never enter this state.
  const resolvingMux = Boolean(muxId) && muxState !== 'ready' && muxState !== 'failed';
  const videoSrc = muxId ? muxSrc : rawSrc;
  // External download link (admin-provided). Series fall back to the episode's own link.
  const downloadTarget =
    item?.type === 'series'
      ? currentEpisode?.downloadUrl || currentEpisode?.videoUrl
      : item?.downloadUrl;
  const downloadName =
    item?.type === 'series' && currentEpisode
      ? `${slugifyFilename(item?.title || 'video')}-s${currentEpisode.season}e${currentEpisode.episode}.mp4`
      : `${slugifyFilename(item?.title || 'video')}.mp4`;
  const playerTitle =
    item?.type === 'series' && currentEpisode
      ? `${item.title} — S${currentEpisode.season}:E${currentEpisode.episode} · ${currentEpisode.title}`
      : item?.title;

  // Persist progress (throttled inside the player).
  const handleProgress = useCallback(
    (position, duration) => {
      if (!user || !item) return;
      saveProgress(user.id, item.id, {
        position,
        duration,
        episodeId: currentEpisode?.id,
      }).catch(() => {});
    },
    [user, item, currentEpisode]
  );

  const goToEpisode = useCallback(
    (ep) => {
      setStartAt(0);
      navigate(`/watch/${item.id}?s=${ep.season}&e=${ep.episode}`);
    },
    [item, navigate]
  );

  const handleEnded = useCallback(() => {
    if (nextEpisode) goToEpisode(nextEpisode);
  }, [nextEpisode, goToEpisode]);

  if (status === 'loading') return <PageSpinner />;
  if (status === 'error')
    return (
      <div className="container-page py-24">
        <ErrorState onRetry={load} />
      </div>
    );
  if (status === 'notfound')
    return (
      <div className="container-page py-24">
        <EmptyState
          title="Nothing to play"
          message="This title could not be found."
          action={
            <Link to="/" className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-surface-950">
              Back to home
            </Link>
          }
        />
      </div>
    );

  const saved = isFavorite(item.id);

  return (
    <div className="min-h-screen bg-surface-950">
      <div className="container-page py-4">
        {/* Back link */}
        <Link
          to={`/title/${item.id}`}
          className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-400 transition hover:text-white"
        >
          <ArrowLeft size={16} /> Back to details
        </Link>

        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          {/* Player + info */}
          <div>
            {resolvingMux ? (
              <div className="flex aspect-video items-center justify-center rounded-xl border border-surface-700 bg-surface-800">
                <Loader2 size={48} className="animate-spin text-brand-400" />
              </div>
            ) : videoSrc ? (
              <VideoPlayer
                key={currentEpisode?.id || item.id}
                src={videoSrc}
                poster={item.backdropUrl}
                startAt={startAt}
                title={playerTitle}
                subtitles={currentEpisode?.subtitles || item.subtitles || []}
                onProgress={handleProgress}
                onEnded={handleEnded}
                onNext={nextEpisode ? () => goToEpisode(nextEpisode) : undefined}
              />
            ) : (
              <div className="flex aspect-video items-center justify-center rounded-xl border border-surface-700 bg-surface-800 text-center text-sm text-slate-400">
                <div className="max-w-sm px-6">
                  No video source is set for this title. An admin can add a video URL
                  (MP4/HLS) in the admin panel.
                </div>
              </div>
            )}

            {/* Title info under player */}
            <div className="mt-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-white sm:text-2xl">{item.title}</h1>
                  {item.type === 'series' && currentEpisode && (
                    <p className="mt-1 text-sm text-brand-300">
                      Season {currentEpisode.season}, Episode {currentEpisode.episode} ·{' '}
                      {currentEpisode.title}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-400">
                    <RatingStars rating={item.rating} size={14} />
                    <span>{item.year}</span>
                    <span>
                      {item.type === 'series'
                        ? formatRuntime(currentEpisode?.runtime || item.runtime)
                        : formatRuntime(item.runtime)}
                    </span>
                    <span>{(item.genres || []).slice(0, 3).map(genreName).join(', ')}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {nextEpisode && (
                    <button
                      onClick={() => goToEpisode(nextEpisode)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-surface-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-surface-600"
                    >
                      Next Episode <ChevronRight size={16} />
                    </button>
                  )}
                  <button
                    onClick={() => toggle(item.id)}
                    className={cx(
                      'inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-medium transition',
                      saved
                        ? 'border-brand-500 bg-brand-500/15 text-brand-300'
                        : 'border-surface-500 text-white hover:border-white'
                    )}
                  >
                    {saved ? <Check size={16} /> : <Plus size={16} />}
                    {saved ? 'Saved' : 'Watchlist'}
                  </button>

                  {downloadTarget && (
                    <button
                      onClick={() => openDownload(downloadTarget, downloadName)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-surface-500 px-4 py-2 text-sm font-medium text-white transition hover:border-white"
                    >
                      <Download size={16} /> Download
                    </button>
                  )}
                </div>
              </div>

              <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-300">
                {currentEpisode?.description || item.description}
              </p>

              {!user && (
                <p className="mt-4 rounded-lg border border-surface-700 bg-surface-800/50 px-4 py-3 text-xs text-slate-400">
                  Tip: <Link to="/login" className="text-brand-400 underline">sign in</Link> to
                  save your progress and resume where you left off.
                </p>
              )}
            </div>
          </div>

          {/* Episode sidebar (series) */}
          {item.type === 'series' && episodes.length > 0 && (
            <aside className="lg:sticky lg:top-20 lg:self-start">
              <div className="rounded-xl border border-surface-700/60 bg-surface-800/40">
                <div className="flex items-center gap-2 border-b border-surface-700 px-4 py-3">
                  <List size={16} className="text-brand-400" />
                  <h2 className="text-sm font-semibold text-white">Episodes</h2>
                </div>
                <div className="max-h-[70vh] space-y-1 overflow-y-auto p-2">
                  {item.seasons.map((season) => (
                    <div key={season.season}>
                      <p className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Season {season.season}
                      </p>
                      {season.episodes.map((ep) => {
                        const active = currentEpisode?.id === ep.id;
                        return (
                          <button
                            key={ep.id}
                            onClick={() => goToEpisode({ ...ep, season: season.season })}
                            className={cx(
                              'flex w-full items-center gap-3 rounded-lg p-2 text-left transition',
                              active
                                ? 'bg-brand-500/15 ring-1 ring-brand-500/40'
                                : 'hover:bg-surface-700/60'
                            )}
                          >
                            <span
                              className={cx(
                                'flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold',
                                active
                                  ? 'bg-brand-500 text-surface-950'
                                  : 'bg-surface-700 text-slate-300'
                              )}
                            >
                              {ep.episode}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium text-white">
                                {ep.title}
                              </span>
                              <span className="block text-xs text-slate-500">
                                {formatRuntime(ep.runtime)}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
