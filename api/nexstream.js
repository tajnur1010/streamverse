export default async function handler(req, res) {
  try {
    const { type = "movie", id, season, episode } = req.query;

    if (!id) {
      return res.status(400).json({ error: "TMDB ID is required" });
    }

    const apiKey = process.env.nx_2cad09f6e1cbe42cbfe00e7a36c8037f;

    if (!apiKey) {
      return res.status(500).json({ error: "NexStream API key is not configured" });
    }

    let url;

    if (type === "tv") {
      if (!season || !episode) {
        return res.status(400).json({
          error: "Season and episode are required for TV"
        });
      }

      url = `https://api.codespecters.com/embed/tv/${id}/${season}/${episode}?apikey=${apiKey}`;
    } else {
      url = `https://api.codespecters.com/embed/movie/${id}?apikey=${apiKey}`;
    }

    return res.status(200).json({
      success: true,
      embedUrl: url
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      error: "Failed to create NexStream URL"
    });
  }
}