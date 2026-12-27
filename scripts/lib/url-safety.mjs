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

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

/**
 * Fetch a public HTTPS URL while validating EVERY redirect hop BEFORE sending the request
 * (prevents blind SSRF via 302 redirects to private/link-local/metadata IPs).
 */
export async function safeFetch(rawUrl, { method = 'GET', headers = {}, timeoutMs = 8000, maxRedirects = 5 } = {}) {
  let current = rawUrl;
  for (let hop = 0; hop <= maxRedirects; hop++) {
    const check = isSafePublicHttpsUrl(current);
    if (!check.ok) {
      return { ok: false, reason: hop === 0 ? check.reason : `Redirected to unsafe URL: ${check.reason}` };
    }
    const res = await fetch(check.url, {
      method,
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
      headers
    });
    if (REDIRECT_STATUSES.has(res.status)) {
      const loc = res.headers.get('location');
      if (!loc) return { ok: false, reason: `HTTP ${res.status} redirect without Location header` };
      try {
        current = new URL(loc, check.url).toString();
      } catch {
        return { ok: false, reason: 'Invalid redirect Location URL' };
      }
      if (hop === maxRedirects) {
        return { ok: false, reason: `Too many redirects (>${maxRedirects})` };
      }
      continue;
    }
    return { ok: true, response: res, finalUrl: check.url };
  }
  return { ok: false, reason: `Too many redirects (>${maxRedirects})` };
}
