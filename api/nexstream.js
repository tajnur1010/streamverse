export default async function handler(req, res) {
  const { tmdbId, type = "movie", season, episode } = req.query;

  if (!tmdbId) {
    return res.status(400).json({ error: "tmdbId is required" });
  }

  const apiKey = process.env.nx_2cad09f6e1cbe42cbfe00e7a36c8037f;

  if (!apiKey) {
    return res.status(500).json({ error: "NEXSTREAM_API_KEY is not configured" });
  }

  let url;

  if (type === "tv") {
    if (!season || !episode) {
      return res.status(400).json({
        error: "season and episode are required for TV"
      });
    }

    url = `https://api.codespecters.com/embed/tv/${tmdbId}/${season}/${episode}?apikey=${encodeURIComponent(apiKey)}`;
  } else {
    url = `https://api.codespecters.com/embed/movie/${tmdbId}?apikey=${encodeURIComponent(apiKey)}`;
  }

  return res.status(200).json({
    embedUrl: url
  });
}