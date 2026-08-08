import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Play, Plus, Check, Film, ChevronDown, Clock, Calendar, Globe, Layers, Download } from 'lucide-react';
import { getById, getRelated } from '../services/catalogService.js';
import { getProgress } from '../services/historyService.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useFavorites } from '../hooks/useFavorites.js';
import SmartImage from '../components/ui/SmartImage.jsx';
import Badge from '../components/ui/Badge.jsx';
import RatingStars from '../components/ui/RatingStars.jsx';
import Modal from '../components/ui/Modal.jsx';
import MovieRow from '../components/movie/MovieRow.jsx';
import { PageSpinner } from '../components/ui/Spinner.jsx';
import ErrorState from '../components/ui/ErrorState.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { formatRuntime, formatDate, cx, openDownload, slugifyFilename, resolveVideoSource } from '../utils/format.js';
import { genreName, languageName } from '../utils/constants.js';

export default function MovieDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isFavorite, toggle } = useFavorites();

  const [item, setItem] = useState(null);
  const [related, setRelated] = useState([]);
  const [resume, setResume] = useState(null);
  const [status, setStatus] = useState('loading');
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [activeSeason, setActiveSeason] = useState(0);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const data = await getById(id);
      if (!data) {
        setStatus('notfound');
        return;
      }
      setItem(data);
      setStatus('ready');
      getRelated(data).then(setRelated).catch(() => {});
      if (user) getProgress(user.id, id).then(setResume).catch(() => {});
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  }, [id, user]);

  useEffect(() => {
    load();
    window.scrollTo(0, 0);
  }, [load]);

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
          icon={Film}
          title="Title not found"
          message="This movie or series may have been removed."
          action={
            <Link to="/" className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-surface-950">
              Back to home
            </Link>
          }
        />
      </div>
    );

  const saved = isFavorite(item.id);
  const isSeries = item.type === 'series';
  const seasons = item.seasons || [];
  const resumePct =
    resume && resume.duration ? Math.round((resume.position / resume.duration) * 100) : 0;
  const canResume = resumePct > 3 && resumePct < 95;

  return (
    <div className="pb-16">
      {/* Backdrop hero */}
      <div className="relative h-[46vh] min-h-[320px] w-full overflow-hidden sm:h-[56vh]">
        <SmartImage src={item.backdropUrl} alt={item.title} className="h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-surface-950 via-surface-950/60 to-surface-950/30" />
        <div className="absolute inset-0 bg-gradient-to-r from-surface-950/80 to-transparent" />
      </div>

      {/* Main content — poster + info, pulled up over the backdrop */}
      <div className="container-page relative z-10 -mt-40 sm:-mt-52">
        <div className="flex flex-col gap-6 sm:flex-row sm:gap-8">
          {/* Poster */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mx-auto w-40 shrink-0 sm:mx-0 sm:w-56 lg:w-64"
          >
            <SmartImage
              src={item.posterUrl}
              alt={item.title}
              className="aspect-[2/3] w-full rounded-2xl border border-surface-600 shadow-card"
            />
          </motion.div>

          {/* Info */}
          <div className="flex-1 pt-2">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Badge tone="brand">{isSeries ? 'TV Series' : 'Movie'}</Badge>
              {item.quality && <Badge tone="blue">{item.quality}</Badge>}
              {item.maturity && <Badge>{item.maturity}</Badge>}
              {item.featured && <Badge tone="green">Featured</Badge>}
            </div>

            <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl lg:text-5xl">
              {item.title}
            </h1>
            {item.tagline && (
              <p className="mt-2 text-base italic text-brand-200">{item.tagline}</p>
            )}

            {/* Meta row */}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-300">
              <RatingStars rating={item.rating} size={16} />
              <Meta icon={Calendar}>{item.year}</Meta>
              <Meta icon={Clock}>
                {isSeries ? `${item.runtime}m / ep` : formatRuntime(item.runtime)}
              </Meta>
              <Meta icon={Globe}>{languageName(item.language)}</Meta>
              {isSeries && (
                <Meta icon={Layers}>
                  {seasons.length} season{seasons.length !== 1 ? 's' : ''}
                </Meta>
              )}
            </div>

            {/* Genres */}
            <div className="mt-4 flex flex-wrap gap-2">
              {(item.genres || []).map((g) => (
                <Link
                  key={g}
                  to={`/genres?genre=${g}`}
                  className="rounded-full border border-surface-600 px-3 py-1 text-xs font-medium text-slate-300 transition hover:border-brand-400 hover:text-brand-300"
                >
                  {genreName(g)}
                </Link>
              ))}
            </div>

            <p className="mt-5 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {item.description}
            </p>

            {/* Actions */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to={`/watch/${item.id}`}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-6 py-3 text-sm font-semibold text-surface-950 shadow-glow transition hover:bg-brand-400"
              >
                <Play size={18} className="fill-current" />
                {canResume ? `Resume · ${resumePct}%` : 'Watch Now'}
              </Link>

              {item.trailerUrl && (
                <button
                  onClick={() => setTrailerOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-surface-700/80 px-6 py-3 text-sm font-semibold text-white transition hover:bg-surface-600"
                >
                  <Film size={18} /> Trailer
                </button>
              )}

              <button
                onClick={() => toggle(item.id)}
                className={cx(
                  'inline-flex items-center gap-2 rounded-lg border px-5 py-3 text-sm font-semibold transition',
                  saved
                    ? 'border-brand-500 bg-brand-500/15 text-brand-300'
                    : 'border-surface-500 text-white hover:border-white'
                )}
              >
                {saved ? <Check size={18} /> : <Plus size={18} />}
                {saved ? 'In Watchlist' : 'Add to Watchlist'}
              </button>

              {!isSeries && item.downloadUrl && (
                <button
                  onClick={() =>
                    openDownload(item.downloadUrl, `${slugifyFilename(item.title)}.mp4`)
                  }
                  className="inline-flex items-center gap-2 rounded-lg border border-surface-500 px-5 py-3 text-sm font-semibold text-white transition hover:border-white"
                >
                  <Download size={18} /> Download
                </button>
              )}
            </div>

            {canResume && (
              <div className="mt-4 max-w-md">
                <div className="h-1 overflow-hidden rounded-full bg-surface-700">
                  <div className="h-full bg-brand-500" style={{ width: `${resumePct}%` }} />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Cast */}
        {item.cast?.length > 0 && (
          <section className="mt-12">
            <h2 className="mb-4 text-xl font-bold text-white">Cast</h2>
            <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
              {item.cast.map((c, i) => (
                <div key={i} className="w-24 shrink-0 text-center">
                  <SmartImage
                    src={c.photo}
                    alt={c.name}
                    className="mx-auto aspect-square w-20 rounded-full"
                    imgClassName="rounded-full"
                  />
                  <p className="mt-2 line-clamp-1 text-sm font-medium text-white">{c.name}</p>
                  <p className="line-clamp-1 text-xs text-slate-400">{c.role}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Episodes (series only) */}
        {isSeries && seasons.length > 0 && (
          <section className="mt-12">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-white">Episodes</h2>
              {seasons.length > 1 && (
                <div className="relative">
                  <select
                    value={activeSeason}
                    onChange={(e) => setActiveSeason(Number(e.target.value))}
                    className="appearance-none rounded-lg border border-surface-600 bg-surface-800 py-2 pl-4 pr-9 text-sm font-medium text-white outline-none focus:border-brand-500"
                    aria-label="Select season"
                  >
                    {seasons.map((s, i) => (
                      <option key={s.season} value={i}>
                        Season {s.season}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                </div>
              )}
            </div>

            <div className="space-y-3">
              {seasons[activeSeason]?.episodes.map((ep) => (
                <button
                  key={ep.id}
                  onClick={() =>
                    navigate(`/watch/${item.id}?s=${seasons[activeSeason].season}&e=${ep.episode}`)
                  }
                  className="group flex w-full items-center gap-4 rounded-xl border border-surface-700/60 bg-surface-800/40 p-3 text-left transition hover:border-brand-500/40 hover:bg-surface-800"
                >
                  <div className="relative w-32 shrink-0 sm:w-44">
                    <SmartImage
                      src={ep.thumbnailUrl}
                      alt={ep.title}
                      className="aspect-video w-full rounded-lg"
                    />
                    <span className="absolute inset-0 flex items-center justify-center opacity-0 transition group-hover:opacity-100">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-500 text-surface-950">
                        <Play size={16} className="ml-0.5 fill-current" />
                      </span>
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-bold text-brand-400">E{ep.episode}</span>
                      <h3 className="line-clamp-1 font-semibold text-white">{ep.title}</h3>
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-400">{ep.description}</p>
                    <div className="mt-1 flex items-center gap-3">
                      <p className="text-xs text-slate-500">{formatRuntime(ep.runtime)}</p>
                      {(ep.downloadUrl || ep.videoUrl) && (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            openDownload(
                              ep.downloadUrl || ep.videoUrl,
                              `${slugifyFilename(item.title)}-s${seasons[activeSeason].season}e${ep.episode}.mp4`
                            );
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              e.stopPropagation();
                              openDownload(
                                ep.downloadUrl || ep.videoUrl,
                                `${slugifyFilename(item.title)}-s${seasons[activeSeason].season}e${ep.episode}.mp4`
                              );
                            }
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-slate-400 transition hover:text-brand-300"
                        >
                          <Download size={13} /> Download
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Extra meta */}
        <p className="mt-10 text-xs text-slate-500">Added {formatDate(item.createdAt)}</p>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <div className="mt-14">
          <MovieRow title="More Like This" items={related} />
        </div>
      )}

      {/* Trailer modal */}
      <Modal open={trailerOpen} onClose={() => setTrailerOpen(false)} title={`${item.title} — Trailer`} size="xl">
        <div className="aspect-video w-full overflow-hidden rounded-lg bg-black">
          {trailerOpen && (() => {
            const t = resolveVideoSource(item.trailerUrl);
            if (t.kind === 'youtube' || t.kind === 'vimeo') {
              return (
                <iframe
                  src={t.embed}
                  title="Trailer"
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              );
            }
            // Direct file (MP4/WebM) — play in a native video element.
            return (
              // eslint-disable-next-line jsx-a11y/media-has-caption
              <video src={t.src || item.trailerUrl} controls autoPlay className="h-full w-full bg-black" />
            );
          })()}
        </div>
      </Modal>
    </div>
  );
}

function Meta({ icon: Icon, children }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon size={15} className="text-slate-500" />
      {children}
    </span>
  );
}
