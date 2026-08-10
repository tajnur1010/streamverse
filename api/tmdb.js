// ============================================================================
// Vercel serverless function — TMDB metadata proxy
// ----------------------------------------------------------------------------
// The admin "Auto-fill" feature calls this endpoint instead of TMDB directly,
// so the API key NEVER ships in the browser bundle. Set it in Vercel as an
// environment variable named  TMDB_API_KEY  (NOT prefixed with VITE_).
//
//   GET /api/tmdb?action=search&query=inception
//   GET /api/tmdb?action=details&id=27205&type=movie
//   GET /api/tmdb?action=list&list=popular&type=movie&page=1
//
// Get a free key at https://www.themoviedb.org/settings/api  (v3 auth key).
// ============================================================================

const TMDB = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p';

// Which TMDB endpoint backs each friendly list id, per media type. Used by the
// admin bulk-import screen to pull whole curated collections at once.
const LISTS = {
  movie: {
    popular: 'movie/popular',
    trending: 'trending/movie/week',
    top_rated: 'movie/top_rated',
    now_playing: 'movie/now_playing',
    upcoming: 'movie/upcoming',
  },
  tv: {
    popular: 'tv/popular',
    trending: 'trending/tv/week',
    top_rated: 'tv/top_rated',
    on_the_air: 'tv/on_the_air',
  },
};

// Normalise a raw TMDB list row into the compact shape the admin UI expects.
function toCard(m, forcedType) {
  const mediaType = forcedType || (m.media_type === 'tv' ? 'tv' : 'movie');
  return {
    id: m.id,
    type: mediaType === 'tv' ? 'series' : 'movie',
    title: m.title || m.name || '',
    year: (m.release_date || m.first_air_date || '').slice(0, 4),
    poster: m.poster_path ? `${IMG}/w200${m.poster_path}` : '',
    overview: m.overview || '',
    rating: m.vote_average ? Math.round(m.vote_average * 10) / 10 : undefined,
  };
}

export default async function handler(req, res) {
  const key = process.env.TMDB_API_KEY;
  if (!key) {
    res
      .status(501)
      .json({ error: 'TMDB is not configured. Add TMDB_API_KEY in your Vercel project settings.' });
    return;
  }

  const { action = 'search', query = '', id = '', type = 'movie', list = 'popular', page = '1' } =
    req.query;

  try {
    // ── List: pull a whole curated collection (popular, trending, …) ─────────
    if (action === 'list') {
      const mediaType = type === 'series' ? 'tv' : 'movie';
      const path = LISTS[mediaType]?.[list];
      if (!path) {
        res.status(400).json({ error: 'Unknown list.' });
        return;
      }
      const safePage = Math.min(Math.max(parseInt(page, 10) || 1, 1), 500);
      const r = await fetch(
        `${TMDB}/${path}?api_key=${key}&include_adult=false&page=${safePage}`
      );
      if (!r.ok) {
        res.status(502).json({ error: 'Could not reach TMDB.' });
        return;
      }
      const data = await r.json();
      const results = (data.results || [])
        .filter((m) => !!(m.title || m.name))
        .map((m) => toCard(m, mediaType));
      res.status(200).json({
        results,
        page: data.page || safePage,
        totalPages: Math.min(data.total_pages || 1, 500),
      });
      return;
    }

    // ── Search: return a short list of matches to choose from ────────────────
    if (action === 'search') {
      if (!query.trim()) {
        res.status(200).json({ results: [] });
        return;
      }
      const r = await fetch(
        `${TMDB}/search/multi?api_key=${key}&include_adult=false&query=${encodeURIComponent(query)}`
      );
      const data = await r.json();
      const results = (data.results || [])
        .filter((m) => m.media_type === 'movie' || m.media_type === 'tv')
        .slice(0, 12)
        .map((m) => ({
          id: m.id,
          type: m.media_type === 'tv' ? 'series' : 'movie',
          title: m.title || m.name || '',
          year: (m.release_date || m.first_air_date || '').slice(0, 4),
          poster: m.poster_path ? `${IMG}/w200${m.poster_path}` : '',
          overview: m.overview || '',
        }));
      res.status(200).json({ results });
      return;
    }

    // ── Details: full record mapped to Movyza's content shape ───────────
    if (action === 'details') {
      if (!id) {
        res.status(400).json({ error: 'Missing id.' });
        return;
      }
      const tmdbType = type === 'series' ? 'tv' : 'movie';
      const r = await fetch(
        `${TMDB}/${tmdbType}/${id}?api_key=${key}&append_to_response=credits,videos`
      );
      if (!r.ok) {
        res.status(404).json({ error: 'Title not found on TMDB.' });
        return;
      }
      const m = await r.json();

      const trailer = (m.videos?.results || []).find(
        (v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser')
      );

      const details = {
        type,
        title: m.title || m.name || '',
        tagline: m.tagline || '',
        description: m.overview || '',
        year: Number((m.release_date || m.first_air_date || '').slice(0, 4)) || undefined,
        runtime: m.runtime || m.episode_run_time?.[0] || undefined,
        rating: m.vote_average ? Math.round(m.vote_average * 10) / 10 : undefined,
        genreNames: (m.genres || []).map((g) => g.name),
        language: m.original_language || undefined,
        posterUrl: m.poster_path ? `${IMG}/w500${m.poster_path}` : '',
        backdropUrl: m.backdrop_path ? `${IMG}/w1280${m.backdrop_path}` : '',
        trailerUrl: trailer ? `https://www.youtube.com/watch?v=${trailer.key}` : '',
        cast: (m.credits?.cast || []).slice(0, 8).map((c) => ({
          name: c.name,
          role: c.character || '',
          photo: c.profile_path ? `${IMG}/w185${c.profile_path}` : '',
        })),
      };
      res.status(200).json({ details });
      return;
    }

    res.status(400).json({ error: 'Unknown action.' });
  } catch (err) {
    res.status(502).json({ error: 'Could not reach TMDB. Please try again.' });
  }
}
