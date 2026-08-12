// ============================================================================
// Vercel serverless — Mux signed playback URL generator (server-side)
// ----------------------------------------------------------------------------
// Turns a Mux PLAYBACK ID into a short-lived, SIGNED HLS URL that the player
// can stream. The signing key stays on the server (never shipped to the
// browser or committed to GitHub), so a "signed" Mux asset can only be watched
// through a token this endpoint mints — links can't be shared forever.
//
// 100% legal by design: Mux only streams video that YOU uploaded/own to your
// own Mux account. This endpoint just signs access to your own assets. It does
// NOT contact TMDB or any third-party/pirate stream source.
//
// Request:  GET /api/player?playbackId=<MUX_PLAYBACK_ID>[&expiry=<seconds>]
// Response: { url: "https://stream.mux.com/<id>.m3u8?token=<jwt>", signed: true }
//
// Required environment variables (Vercel → Settings → Env Vars) — server-only,
// NO VITE_ prefix so they never reach the browser bundle:
//   MUX_SIGNING_KEY_ID        the Signing Key ID  (Mux → Settings → Signing Keys)
//   MUX_SIGNING_KEY_PRIVATE   the private key Mux gives you (base64 PEM, or raw
//                             PEM). This is a SECRET — never put it in frontend
//                             code or a VITE_ variable.
//
// If the two vars are absent the endpoint returns the UNSIGNED public URL,
// which only plays when the asset's playback policy is "public".
// ============================================================================

import crypto from 'crypto';

const MUX_STREAM = 'https://stream.mux.com';

/** URL-safe base64 of a string or Buffer (JWT segment encoding). */
function b64url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Accept the Mux private key in either form:
 *   • base64-encoded PEM (what Mux hands you on key creation), or
 *   • a raw PEM string (possibly with literal "\n" escapes from an env var).
 */
function normalizePrivateKey(raw) {
  const trimmed = (raw || '').trim();
  if (trimmed.includes('BEGIN')) return trimmed.replace(/\\n/g, '\n');
  return Buffer.from(trimmed, 'base64').toString('utf-8');
}

/**
 * Mint an RS256 JWT for Mux signed playback using Node's built-in crypto
 * (no external dependency). `aud: 'v'` = video/stream access.
 */
function signMuxToken({ playbackId, keyId, privateKeyPem, audience = 'v', expSeconds = 3600 }) {
  const header = { alg: 'RS256', typ: 'JWT', kid: keyId };
  const now = Math.floor(Date.now() / 1000);
  const payload = { sub: playbackId, aud: audience, exp: now + expSeconds };

  const signingInput = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
  const signature = crypto.sign('RSA-SHA256', Buffer.from(signingInput), privateKeyPem);
  return `${signingInput}.${b64url(signature)}`;
}

export default async function handler(req, res) {
  const url = new URL(req.url, 'http://x');
  const playbackId = (url.searchParams.get('playbackId') || url.searchParams.get('id') || '').trim();

  if (!playbackId) {
    res.status(400).json({ error: 'playbackId is required.' });
    return;
  }

  const keyId = process.env.MUX_SIGNING_KEY_ID;
  const privateKeyRaw = process.env.MUX_SIGNING_KEY_PRIVATE;

  // No signing keys → return the public URL. Plays only if the asset's playback
  // policy is "public"; a "signed" asset will 403 without a token (expected).
  if (!keyId || !privateKeyRaw) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ url: `${MUX_STREAM}/${playbackId}.m3u8`, signed: false });
    return;
  }

  try {
    // Clamp the token lifetime to a sane 1 min – 24 h window (default 6 h — long
    // enough to cover any movie without the token expiring mid-playback).
    const expSeconds = Math.min(
      Math.max(parseInt(url.searchParams.get('expiry') || '21600', 10) || 21600, 60),
      86400
    );
    const token = signMuxToken({
      playbackId,
      keyId,
      privateKeyPem: normalizePrivateKey(privateKeyRaw),
      audience: 'v',
      expSeconds,
    });
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      url: `${MUX_STREAM}/${playbackId}.m3u8?token=${token}`,
      signed: true,
      expiresIn: expSeconds,
    });
  } catch (err) {
    res.status(500).json({ error: err?.message || 'Could not sign the Mux playback URL.' });
  }
}
