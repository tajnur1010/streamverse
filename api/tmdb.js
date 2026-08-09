// ============================================================================
// Vercel serverless function — TMDB metadata proxy
// ----------------------------------------------------------------------------
// The admin "Auto-fill" feature calls this endpoint instead of TMDB directly,
// so the API key NEVER ships in the browser bundle. Set it in Vercel as an
// environment variable named  TMDB_API_KEY  (NOT prefixed with VITE_).
//
//   GET /api/tmdb?action=search&query=inception
//   GET /api/tmdb?action=details&id=27205&type=movie
//
// Get a free key at https://www.themoviedb.org/settings/api  (v3 auth key).
// ============================================================================

const TMDB = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p';

export default async function handler(req, res) {
  const key = process.env.TMDB_API_KEY;
  if (!key) {
    res
      .status(501)
      .json({ error: 'TMDB is not configured. Add TMDB_API_KEY in your Vercel project settings.' });
    return;
  }

  const { action = 'search', query = '', id = '', type = 'movie' } = req.query;

  try {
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

    // ── Details: full record mapped to StreamVerse's content shape ───────────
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
