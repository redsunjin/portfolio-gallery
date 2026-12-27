/**
 * Portfolio Gallery — Shared Public HTTPS URL Safety & Normalization Helpers
 *
 * Single source of truth used by `pg.mjs`, `sync-sources.mjs`, and `check-community-pr.mjs`
 * to prevent SSRF, private/link-local IP access, and URL shortener bypasses.
 */

export const SHORTENER_HOSTS = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'rb.gy', 'is.gd',
  'shorturl.at', 'cutt.ly', 'ow.ly', 'buff.ly', 'tiny.cc', 'rebrand.ly'
]);

export const PRIVATE_HOST_RE = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.0\.0\.0|\[?::1?\]?|\[?fe[89ab][0-9a-f]:|\[?f[cd][0-9a-f]{2}:|\[?::ffff:|.*\.local$|.*\.internal$)/i;

export function isSafePublicHttpsUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) {
    return { ok: false, reason: 'URL must be a non-empty string' };
  }
  let u;
  try {
    u = new URL(raw.trim());
  } catch {
    return { ok: false, reason: 'Invalid URL format' };
  }
  if (u.protocol !== 'https:') {
    return { ok: false, reason: 'Only https:// URLs are allowed' };
  }
  const host = u.hostname.toLowerCase();
  if (PRIVATE_HOST_RE.test(host) || /^\d+\.\d+\.\d+\.\d+$/.test(host) || /^\[?[0-9a-f:]+\]?$/.test(host)) {
    return { ok: false, reason: 'Raw IP or local/private host is not allowed' };
  }
  if (SHORTENER_HOSTS.has(host)) {
    return { ok: false, reason: `URL shortener (${host}) is not allowed for security` };
  }
  return { ok: true, url: u.toString() };
}

export function normalizeUrlKey(raw) {
  try {
    const u = new URL(raw.trim());
    return `${u.origin.toLowerCase()}${u.pathname.replace(/\/+$/, '') || '/'}`;
  } catch {
    return String(raw || '').trim().toLowerCase();
  }
}
