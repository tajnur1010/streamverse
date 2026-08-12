// ============================================================================
// Player source resolver (client) — turns a Mux playback id into a signed,
// streamable HLS url by asking our own server (/api/player). The Mux signing
// key lives only on the server, so the browser never sees a secret.
//
// Legal by design: Mux only serves video you uploaded to your own account.
// ============================================================================

/**
 * Exchange a Mux playback id for a short-lived signed HLS (.m3u8) url.
 * Returns '' on any failure so the caller can fall back (e.g. to the trailer).
 */
export async function resolveMuxSource(playbackId) {
  if (!playbackId) return '';
  try {
    const res = await fetch(`/api/player?playbackId=${encodeURIComponent(playbackId)}`);
    if (!res.ok) return '';
    const data = await res.json();
    return data?.url || '';
  } catch {
    return '';
  }
}
