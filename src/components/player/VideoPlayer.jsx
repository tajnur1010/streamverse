import { useRef, useState, useEffect, useCallback } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Volume1,
  Maximize,
  Minimize,
  Settings,
  SkipForward,
  RotateCcw,
  RotateCw,
  Subtitles,
  Loader2,
} from 'lucide-react';
import { formatTime, cx, resolveVideoSource } from '../../utils/format.js';
import { PLAYBACK_SPEEDS } from '../../utils/constants.js';

// Touch devices get tap-to-toggle-controls instead of tap-to-play, so the
// on-screen controls stay reachable on small screens.
const IS_TOUCH =
  typeof window !== 'undefined' &&
  ('ontouchstart' in window || navigator.maxTouchPoints > 0);

/**
 * A full-featured custom HTML5 video player.
 *
 * Props:
 *   src           - MP4/WebM, HLS (.m3u8), or a YouTube/Vimeo page URL. The
 *                   source type is auto-detected via resolveVideoSource().
 *                   YouTube/Vimeo render an embedded iframe player; direct files
 *                   and HLS use the full custom controls below.
 *   poster        - poster image
 *   startAt       - seconds to auto-resume from
 *   subtitles     - [{ label, srclang, src }]  (WebVTT tracks)
 *   onProgress    - (currentTime, duration) => void  (throttled ~5s)
 *   onEnded       - () => void
 *   onNext        - () => void | undefined   (renders a Next button when present)
 *   title         - overlay title
 */
export default function VideoPlayer({
  src,
  poster,
  startAt = 0,
  subtitles = [],
  onProgress,
  onEnded,
  onNext,
  title,
}) {
  const source = resolveVideoSource(src);

  // Hosted players (YouTube, Vimeo, Google Drive, MEGA) can't use our custom
  // <video> controls — render the host's own player in an iframe. Any source
  // that resolves to an `embed` URL is shown this way.
  if (source.embed) {
    return <EmbedPlayer embed={source.embed} poster={poster} title={title} />;
  }

  return (
    <NativeVideoPlayer
      src={source.src}
      poster={poster}
      startAt={startAt}
      subtitles={subtitles}
      onProgress={onProgress}
      onEnded={onEnded}
      onNext={onNext}
      title={title}
    />
  );
}

/** Append an autoplay flag for hosts that honor it (YouTube, Vimeo). Google
 *  Drive / MEGA ignore query flags, so they're returned unchanged. */
function withAutoplay(embed) {
  if (/youtube\.com|youtu\.be|vimeo\.com/i.test(embed)) {
    return embed + (embed.includes('?') ? '&' : '?') + 'autoplay=1';
  }
  return embed;
}

/** Best-effort landscape lock for phones. No-ops on desktop/iOS where the API
 *  is missing or rejects — always wrapped so it can never throw. */
function lockLandscape() {
  try {
    if (window.screen?.orientation?.lock) {
      window.screen.orientation.lock('landscape').catch(() => {});
    }
  } catch {
    /* ignore */
  }
}

function unlockOrientation() {
  try {
    window.screen?.orientation?.unlock?.();
  } catch {
    /* ignore */
  }
}

/**
 * Embedded iframe player for hosted sources (YouTube / Vimeo / Google Drive /
 * MEGA). The iframe is only mounted after the viewer taps play, so on phones we
 * show our own poster + play button instead of the host's dark loading screen
 * (which we can't restyle — it's a cross-origin frame).
 */
function EmbedPlayer({ embed, poster, title }) {
  const [started, setStarted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const wrapperRef = useRef(null);

  // Hosted players (esp. Google Drive) hide or drop their own fullscreen button
  // on phones, so we drive the browser Fullscreen API on our wrapper instead.
  // This works on Android/desktop; iOS can't fullscreen a cross-origin iframe,
  // so the button is a no-op there (nothing else can help for embeds on iOS).
  const toggleFullscreen = useCallback(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const active = document.fullscreenElement || document.webkitFullscreenElement;
    if (!active) {
      const req = el.requestFullscreen
        ? el.requestFullscreen()
        : el.webkitRequestFullscreen
        ? el.webkitRequestFullscreen()
        : null;
      Promise.resolve(req).then(lockLandscape).catch(() => {});
    } else {
      unlockOrientation();
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    }
  }, []);

  useEffect(() => {
    const onFs = () =>
      setFullscreen(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('webkitfullscreenchange', onFs);
    };
  }, []);

  if (started) {
    return (
      <div
        ref={wrapperRef}
        className={cx(
          'relative w-full overflow-hidden bg-black',
          fullscreen ? 'h-full' : 'aspect-video rounded-xl'
        )}
      >
        {/* eslint-disable-next-line jsx-a11y/iframe-has-title */}
        <iframe
          src={withAutoplay(embed)}
          title={title || 'Video player'}
          className="absolute inset-0 h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
        />
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          title={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          className="absolute right-2 top-2 z-10 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-black/55 text-white/90 backdrop-blur transition hover:bg-black/75 hover:text-white"
        >
          {fullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setStarted(true)}
      className="group relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-xl bg-black"
      aria-label={title ? `Play ${title}` : 'Play video'}
    >
      {poster && (
        <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/40" />
      {title && (
        <span className="absolute inset-x-4 top-4 line-clamp-2 text-left text-sm font-medium text-white/90 drop-shadow">
          {title}
        </span>
      )}
      <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-brand-500/90 text-surface-950 shadow-glow transition group-hover:scale-105 sm:h-20 sm:w-20">
        <Play size={34} className="ml-1 fill-current" />
      </span>
    </button>
  );
}

/** The custom HTML5 player for direct files (MP4/WebM) and HLS (.m3u8). */
function NativeVideoPlayer({
  src,
  poster,
  startAt = 0,
  subtitles = [],
  onProgress,
  onEnded,
  onNext,
  title,
}) {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const hideTimer = useRef(null);
  const lastSaved = useRef(0);
  const resumeApplied = useRef(false);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showSettings, setShowSettings] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [captionsOn, setCaptionsOn] = useState(false);

  // ── Source setup (with HLS support) ───────────────────────────────────────
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;
    setError(null);
    setLoading(true);
    resumeApplied.current = false;

    const isHls = src.toLowerCase().includes('.m3u8');
    let hls;

    if (isHls && !video.canPlayType('application/vnd.apple.mpegurl')) {
      // Load hls.js on demand for browsers without native HLS.
      const script = document.getElementById('hlsjs');
      const setup = () => {
        // eslint-disable-next-line no-undef
        if (window.Hls && window.Hls.isSupported()) {
          // eslint-disable-next-line no-undef
          hls = new window.Hls();
          hls.loadSource(src);
          hls.attachMedia(video);
        } else {
          setError('This browser cannot play HLS streams.');
        }
      };
      if (window.Hls) {
        setup();
      } else if (script) {
        script.addEventListener('load', setup, { once: true });
      } else {
        const s = document.createElement('script');
        s.id = 'hlsjs';
        s.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.13/dist/hls.min.js';
        s.onload = setup;
        s.onerror = () => setError('Could not load the HLS player library.');
        document.body.appendChild(s);
      }
    } else {
      video.src = src;
    }

    return () => {
      if (hls) hls.destroy();
    };
  }, [src]);

  // ── Playback controls ──────────────────────────────────────────────────────
  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }, []);

  const seek = useCallback((time) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(time, v.duration || 0));
  }, []);

  const skip = useCallback((delta) => seek((videoRef.current?.currentTime || 0) + delta), [seek]);

  const changeVolume = useCallback((val) => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = val;
    v.muted = val === 0;
    setVolume(val);
    setMuted(val === 0);
  }, []);

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  }, []);

  const setPlaybackSpeed = useCallback((s) => {
    const v = videoRef.current;
    if (v) v.playbackRate = s;
    setSpeed(s);
    setShowSettings(false);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    const v = videoRef.current;
    const active =
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      v?.webkitDisplayingFullscreen;
    if (!active) {
      // Standard + webkit (desktop/Android). iOS Safari can't fullscreen a
      // <div>, so fall back to the video element's native fullscreen (which
      // rotates to landscape on its own — no orientation lock needed there).
      if (el?.requestFullscreen) {
        Promise.resolve(el.requestFullscreen()).then(lockLandscape).catch(() => {});
      } else if (el?.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
        lockLandscape();
      } else if (v?.webkitEnterFullscreen) v.webkitEnterFullscreen();
      else if (v?.webkitRequestFullscreen) v.webkitRequestFullscreen();
    } else {
      unlockOrientation();
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      else if (v?.webkitExitFullscreen) v.webkitExitFullscreen();
    }
  }, []);

  const toggleCaptions = useCallback(() => {
    const v = videoRef.current;
    if (!v || !v.textTracks.length) return;
    const next = !captionsOn;
    for (const track of v.textTracks) {
      track.mode = next ? 'showing' : 'hidden';
    }
    setCaptionsOn(next);
  }, [captionsOn]);

  // ── Video element events ────────────────────────────────────────────────────
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    const onLoaded = () => {
      setDuration(v.duration || 0);
      setLoading(false);
      // Auto-resume once metadata is ready.
      if (!resumeApplied.current && startAt > 0 && startAt < (v.duration || Infinity) - 5) {
        v.currentTime = startAt;
      }
      resumeApplied.current = true;
    };
    const onTime = () => {
      setCurrent(v.currentTime);
      if (v.buffered.length) {
        setBuffered(v.buffered.end(v.buffered.length - 1));
      }
      // Throttle progress persistence to ~every 5s.
      if (onProgress && Math.abs(v.currentTime - lastSaved.current) >= 5) {
        lastSaved.current = v.currentTime;
        onProgress(v.currentTime, v.duration || 0);
      }
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => {
      setPlaying(false);
      if (onProgress) onProgress(v.currentTime, v.duration || 0);
    };
    const onWaiting = () => setLoading(true);
    const onPlaying = () => setLoading(false);
    const onEnd = () => {
      setPlaying(false);
      onProgress?.(v.duration || 0, v.duration || 0);
      onEnded?.();
    };
    const onErr = () => {
      setLoading(false);
      setError('This video could not be loaded. The source URL may be unavailable.');
    };

    v.addEventListener('loadedmetadata', onLoaded);
    v.addEventListener('timeupdate', onTime);
    v.addEventListener('play', onPlay);
    v.addEventListener('pause', onPause);
    v.addEventListener('waiting', onWaiting);
    v.addEventListener('playing', onPlaying);
    v.addEventListener('ended', onEnd);
    v.addEventListener('error', onErr);
    return () => {
      v.removeEventListener('loadedmetadata', onLoaded);
      v.removeEventListener('timeupdate', onTime);
      v.removeEventListener('play', onPlay);
      v.removeEventListener('pause', onPause);
      v.removeEventListener('waiting', onWaiting);
      v.removeEventListener('playing', onPlaying);
      v.removeEventListener('ended', onEnd);
      v.removeEventListener('error', onErr);
    };
  }, [onProgress, onEnded, startAt]);

  // Track fullscreen changes (standard, webkit, and iOS native video events).
  useEffect(() => {
    const onFs = () =>
      setFullscreen(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);

    const v = videoRef.current;
    const onBegin = () => setFullscreen(true);
    const onEnd = () => setFullscreen(false);
    v?.addEventListener('webkitbeginfullscreen', onBegin);
    v?.addEventListener('webkitendfullscreen', onEnd);

    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('webkitfullscreenchange', onFs);
      v?.removeEventListener('webkitbeginfullscreen', onBegin);
      v?.removeEventListener('webkitendfullscreen', onEnd);
    };
  }, []);

  // Auto-hide controls while playing. On touch devices a tap toggles them.
  const showControls = useCallback(() => {
    setControlsVisible(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (!videoRef.current?.paused) setControlsVisible(false);
    }, 3000);
  }, []);

  // Tap anywhere on the video: toggle controls (don't play/pause on touch, so
  // the tap target for the controls stays reachable on small screens).
  const handleTouch = useCallback(() => {
    setControlsVisible((v) => {
      if (v) return false;
      clearTimeout(hideTimer.current);
      hideTimer.current = setTimeout(() => {
        if (!videoRef.current?.paused) setControlsVisible(false);
      }, 3500);
      return true;
    });
  }, []);

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      switch (e.key.toLowerCase()) {
        case ' ':
        case 'k':
          e.preventDefault();
          togglePlay();
          break;
        case 'arrowright':
          skip(10);
          break;
        case 'arrowleft':
          skip(-10);
          break;
        case 'arrowup':
          e.preventDefault();
          changeVolume(Math.min(1, volume + 0.1));
          break;
        case 'arrowdown':
          e.preventDefault();
          changeVolume(Math.max(0, volume - 0.1));
          break;
        case 'f':
          toggleFullscreen();
          break;
        case 'm':
          toggleMute();
          break;
        default:
          break;
      }
      showControls();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [togglePlay, skip, changeVolume, volume, toggleFullscreen, toggleMute, showControls]);

  const progressPct = duration ? (current / duration) * 100 : 0;
  const bufferedPct = duration ? (buffered / duration) * 100 : 0;
  const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <div
      ref={containerRef}
      className={cx(
        'group relative w-full select-none overflow-hidden bg-black',
        fullscreen ? 'flex h-full items-center justify-center' : 'aspect-video rounded-xl',
        !controlsVisible && playing && 'cursor-none'
      )}
      onMouseMove={showControls}
      onMouseLeave={() => playing && setControlsVisible(false)}
    >
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <video
        ref={videoRef}
        poster={poster}
        className={cx('bg-black', fullscreen ? 'max-h-full max-w-full' : 'h-full w-full')}
        playsInline
        webkit-playsinline="true"
        onClick={IS_TOUCH ? handleTouch : togglePlay}
        crossOrigin="anonymous"
      >
        {subtitles.map((t) => (
          <track
            key={t.srclang}
            kind="subtitles"
            label={t.label}
            srcLang={t.srclang}
            src={t.src}
          />
        ))}
      </video>

      {/* Loading spinner */}
      {loading && !error && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/30">
          <Loader2 size={52} className="animate-spin text-brand-400" />
        </div>
      )}

      {/* Error overlay */}
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 px-6 text-center">
          <p className="max-w-md text-sm text-slate-300">{error}</p>
          <button
            onClick={() => {
              setError(null);
              setLoading(true);
              videoRef.current?.load();
            }}
            className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-surface-950"
          >
            Retry
          </button>
        </div>
      )}

      {/* Center play button when paused */}
      {!playing && !loading && !error && (
        <button
          onClick={togglePlay}
          className="absolute inset-0 flex items-center justify-center"
          aria-label="Play"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-500/90 text-surface-950 shadow-glow transition hover:scale-105 sm:h-20 sm:w-20">
            <Play size={34} className="ml-1 fill-current" />
          </span>
        </button>
      )}

      {/* Controls */}
      <div
        className={cx(
          'absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/90 via-black/50 to-transparent px-3 pb-2 pt-8 transition-opacity duration-300 sm:pb-3 sm:pt-16 sm:px-4',
          controlsVisible || !playing ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
      >
        {title && (
          <div className="mb-2 line-clamp-1 text-sm font-medium text-white/90">{title}</div>
        )}

        {/* Progress bar */}
        <div className="group/bar relative mb-2 flex h-4 cursor-pointer items-center">
          <input
            type="range"
            min={0}
            max={duration || 0}
            step="0.1"
            value={current}
            onChange={(e) => seek(Number(e.target.value))}
            className="absolute inset-0 z-20 h-4 w-full cursor-pointer opacity-0"
            aria-label="Seek"
          />
          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/25 transition-all group-hover/bar:h-2">
            <div
              className="absolute inset-y-0 left-0 bg-white/30"
              style={{ width: `${bufferedPct}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 bg-brand-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div
            className="pointer-events-none absolute z-10 h-3 w-3 -translate-x-1/2 rounded-full bg-brand-500 opacity-0 shadow transition group-hover/bar:opacity-100"
            style={{ left: `${progressPct}%` }}
          />
        </div>

        {/* Buttons row */}
        <div className="flex items-center gap-1.5 text-white sm:gap-2">
          <Ctrl onClick={togglePlay} label={playing ? 'Pause' : 'Play'}>
            {playing ? <Pause size={20} /> : <Play size={20} className="fill-current" />}
          </Ctrl>

          <Ctrl onClick={() => skip(-10)} label="Back 10 seconds" className="hidden sm:inline-flex">
            <RotateCcw size={18} />
          </Ctrl>
          <Ctrl onClick={() => skip(10)} label="Forward 10 seconds" className="hidden sm:inline-flex">
            <RotateCw size={18} />
          </Ctrl>

          {onNext && (
            <Ctrl onClick={onNext} label="Next episode">
              <SkipForward size={20} />
            </Ctrl>
          )}

          {/* Volume */}
          <div className="group/vol flex items-center">
            <Ctrl onClick={toggleMute} label="Mute">
              <VolumeIcon size={20} />
            </Ctrl>
            <input
              type="range"
              min={0}
              max={1}
              step="0.05"
              value={muted ? 0 : volume}
              onChange={(e) => changeVolume(Number(e.target.value))}
              className="ml-1 h-1 w-0 cursor-pointer accent-brand-500 transition-all duration-200 group-hover/vol:w-16 sm:group-hover/vol:w-20"
              aria-label="Volume"
            />
          </div>

          <span className="ml-1 text-xs font-medium tabular-nums text-white/90 sm:text-sm">
            {formatTime(current)} <span className="text-white/50">/ {formatTime(duration)}</span>
          </span>

          <div className="flex-1" />

          {/* Captions */}
          {subtitles.length > 0 && (
            <Ctrl
              onClick={toggleCaptions}
              label="Subtitles"
              className={captionsOn ? 'text-brand-400' : ''}
            >
              <Subtitles size={19} />
            </Ctrl>
          )}

          {/* Settings / speed */}
          <div className="relative">
            <Ctrl onClick={() => setShowSettings((s) => !s)} label="Playback speed">
              <Settings size={19} />
            </Ctrl>
            {showSettings && (
              <div className="absolute bottom-11 right-0 w-36 overflow-hidden rounded-lg border border-surface-600 bg-surface-800/95 py-1 shadow-card backdrop-blur">
                <p className="px-3 py-1.5 text-[11px] uppercase tracking-wide text-slate-400">
                  Playback speed
                </p>
                {PLAYBACK_SPEEDS.map((s) => (
                  <button
                    key={s}
                    onClick={() => setPlaybackSpeed(s)}
                    className={cx(
                      'flex w-full items-center justify-between px-3 py-1.5 text-sm transition hover:bg-surface-700',
                      s === speed ? 'text-brand-400' : 'text-slate-200'
                    )}
                  >
                    {s === 1 ? 'Normal' : `${s}×`}
                    {s === speed && <span className="text-brand-400">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Ctrl onClick={toggleFullscreen} label="Fullscreen">
            {fullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
          </Ctrl>
        </div>
      </div>
    </div>
  );
}

function Ctrl({ children, onClick, label, className }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/15 hover:text-white',
        className
      )}
    >
      {children}
    </button>
  );
}
