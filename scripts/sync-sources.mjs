#!/usr/bin/env node
/**
 * Portfolio Gallery — Multimodal Content CLI (Zero Dependencies)
 *
 * Subcommands (invoked via `node scripts/pg.mjs <add-item|sync>`):
 *
 * 1) Add a single online creation (YouTube video, AI artifact, article, audio, image, etc.):
 *    node scripts/pg.mjs add-item --url "https://www.youtube.com/watch?v=..." \
 *      [--group "AI 영상 · YouTube"] [--name "..."] [--kind video] \
 *      [--description "..."] [--thumbnail "https://..."] [--tools "Veo,Suno"] \
 *      [--date YYYY-MM-DD] [--data data/my-portfolio.json] [--no-fetch] [--json]
 *
 * 2) Sync multiple sources (GitHub + YouTube RSS + Blog RSS + Custom) into one portfolio JSON:
 *    node scripts/pg.mjs sync --config data/sources.example.json \
 *      [--out dist/portfolio.json] [--skip-network] [--json]
 */

import fs from 'node:fs';
import path from 'node:path';

const VALID_KINDS = new Set(['code', 'video', 'artifact', 'image', 'audio', 'article', 'prompt', 'agent']);
const SHORTENER_HOSTS = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'rb.gy', 'is.gd',
  'shorturl.at', 'cutt.ly', 'ow.ly', 'buff.ly', 'tiny.cc', 'rebrand.ly'
]);
const PRIVATE_HOST_RE = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.0\.0\.0|\[?::1?\]?|\[?fe[89ab][0-9a-f]:|\[?f[cd][0-9a-f]{2}:|\[?::ffff:|.*\.local$|.*\.internal$)/i;

const [mode, ...args] = process.argv.slice(2);

function hasFlag(list, flag) {
  return list.includes(flag);
}

function getFlag(list, flag, fallback = '') {
  const i = list.indexOf(flag);
  return i >= 0 && list[i + 1] && !list[i + 1].startsWith('--') ? list[i + 1] : fallback;
}

function isSafePublicHttpsUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return { ok: false, reason: 'URL must be a non-empty string' };
  let u;
  try { u = new URL(raw.trim()); } catch { return { ok: false, reason: 'Invalid URL format' }; }
  if (u.protocol !== 'https:') return { ok: false, reason: 'Only https:// URLs are allowed' };
  const host = u.hostname.toLowerCase();
  if (PRIVATE_HOST_RE.test(host) || /^\d+\.\d+\.\d+\.\d+$/.test(host) || /^\[?[0-9a-f:]+\]?$/.test(host)) {
    return { ok: false, reason: 'Raw IP or local/private host is not allowed' };
  }
  if (SHORTENER_HOSTS.has(host)) {
    return { ok: false, reason: `URL shortener (${host}) is not allowed for security` };
  }
  return { ok: true, url: u.toString() };
}

async function readTextLimited(res, maxBytes) {
  const cl = Number(res.headers.get('content-length') || 0);
  if (cl > maxBytes * 4) throw new Error(`Response too large (${cl} bytes)`);
  if (!res.body || typeof res.body.getReader !== 'function') {
    const txt = await res.text();
    return txt.slice(0, maxBytes);
  }
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        chunks.push(value.subarray(0, Math.max(0, value.byteLength - (total - maxBytes))));
        await reader.cancel().catch(() => {});
        break;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks.map(c => Buffer.from(c))).toString('utf8');
}

function extractYouTubeId(rawUrl) {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = u.pathname.replace(/^\/+/, '').split('/')[0];
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : '';
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      const v = u.searchParams.get('v');
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
      const m = u.pathname.match(/^\/(shorts|embed|live)\/([A-Za-z0-9_-]{11})/);
      if (m) return m[2];
    }
  } catch {}
  return '';
}

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .trim();
}

function stripTags(str) {
  return decodeXmlEntities(str).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractMetaFromHtml(html, baseUrl) {
  const pickMeta = (patterns) => {
    for (const re of patterns) {
      const m = html.match(re);
      if (m && m[1]) return decodeXmlEntities(m[1]).replace(/\s+/g, ' ').trim();
    }
    return '';
  };

  const title = pickMeta([
    /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i,
    /<meta[^>]+name=["']twitter:title["'][^>]+content=["']([^"']+)["']/i,
    /<title[^>]*>([\s\S]*?)<\/title>/i
  ]);

  const description = pickMeta([
    /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:description["']/i,
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i
  ]);

  let thumbnail = pickMeta([
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
    /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i
  ]);

  if (thumbnail) {
    try {
      const resolved = new URL(thumbnail, baseUrl).toString();
      const safe = isSafePublicHttpsUrl(resolved);
      thumbnail = safe.ok ? safe.url : '';
    } catch {
      thumbnail = '';
    }
  }

  return { title, description, thumbnail };
}

async function fetchOpenGraph(url) {
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
      headers: { 'User-Agent': 'Portfolio-Gallery-Sync/1.0' }
    });
    const finalCheck = isSafePublicHttpsUrl(res.url || url);
    if (!finalCheck.ok) return { title: '', description: '', thumbnail: '' };
    if (!res.ok) return { title: '', description: '', thumbnail: '' };
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!ct.includes('text/html')) return { title: '', description: '', thumbnail: '' };
    const html = await readTextLimited(res, 131072);
    return extractMetaFromHtml(html, finalCheck.url);
  } catch {
    return { title: '', description: '', thumbnail: '' };
  }
}

function parseYouTubeFeed(xml, limit = 10, defaultTools = ['YouTube']) {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/gi) || [];
  const items = [];
  for (const entry of entries.slice(0, limit)) {
    const vidMatch = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/i);
    const titleMatch = entry.match(/<title>([\s\S]*?)<\/title>/i);
    const descMatch = entry.match(/<media:description>([\s\S]*?)<\/media:description>/i);
    const pubMatch = entry.match(/<published>([^<]+)<\/published>/i);
    const vid = vidMatch ? vidMatch[1].trim() : '';
    if (!vid) continue;
    const title = titleMatch ? decodeXmlEntities(titleMatch[1]) : `YouTube Video (${vid})`;
    const rawDesc = descMatch ? stripTags(descMatch[1]) : '';
    const description = rawDesc.length > 160 ? `${rawDesc.slice(0, 157)}...` : rawDesc;
    const date = pubMatch ? pubMatch[1].slice(0, 10) : '';
    items.push({
      name: title,
      kind: 'video',
      private: false,
      ...(description ? { description } : {}),
      url: `https://www.youtube.com/watch?v=${vid}`,
      thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
      ...(defaultTools.length ? { tools: defaultTools } : {}),
      ...(date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? { date } : {})
    });
  }
  return items;
}

function parseGenericFeed(xml, limit = 10, kind = 'article', defaultTools = []) {
  const isAtom = /<feed[\s>]/i.test(xml) && /<entry[\s>]/i.test(xml);
  const blocks = xml.match(isAtom ? /<entry[\s>][\s\S]*?<\/entry>/gi : /<item[\s>][\s\S]*?<\/item>/gi) || [];
  const items = [];
  for (const block of blocks.slice(0, limit)) {
    const titleMatch = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const linkMatch = isAtom
      ? block.match(/<link[^>]+href=["']([^"']+)["'][^>]*>/i)
      : block.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
    const descMatch = block.match(/<(?:summary|description)[^>]*>([\s\S]*?)<\/(?:summary|description)>/i);
    const dateMatch = block.match(/<(?:published|updated|pubDate)[^>]*>([\s\S]*?)<\/(?:published|updated|pubDate)>/i);

    const rawUrl = linkMatch ? decodeXmlEntities(linkMatch[1]) : '';
    const urlCheck = isSafePublicHttpsUrl(rawUrl);
    if (!urlCheck.ok) continue;

    const name = titleMatch ? stripTags(titleMatch[1]) : urlCheck.url;
    const rawDesc = descMatch ? stripTags(descMatch[1]) : '';
    const description = rawDesc.length > 160 ? `${rawDesc.slice(0, 157)}...` : rawDesc;

    let date = '';
    if (dateMatch) {
      const parsed = Date.parse(decodeXmlEntities(dateMatch[1]));
      if (!Number.isNaN(parsed)) date = new Date(parsed).toISOString().slice(0, 10);
    }

    const ytId = extractYouTubeId(urlCheck.url);
    items.push({
      name,
      kind: ytId ? 'video' : (VALID_KINDS.has(kind) ? kind : 'article'),
      private: false,
      ...(description ? { description } : {}),
      url: urlCheck.url,
      ...(ytId ? { thumbnail: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` } : {}),
      ...(defaultTools.length ? { tools: defaultTools } : {}),
      ...(date ? { date } : {})
    });
  }
  return items;
}

async function fetchGitHubOwnerRepos(url, headers) {
  const results = [];
  let page = 1;
  while (true) {
    const sep = url.includes('?') ? '&' : '?';
    const res = await fetch(`${url}${sep}per_page=100&page=${page}`, { headers, signal: AbortSignal.timeout(10000) });
    if (!res.ok) throw new Error(`GitHub API ${res.status} for ${url}`);
    const batch = await res.json();
    if (!Array.isArray(batch) || batch.length === 0) break;
    results.push(...batch);
    if (batch.length < 100) break;
    page++;
  }
  const pub = [];
  let privCount = 0;
  for (const r of results) {
    if (r.private) {
      privCount++;
    } else {
      pub.push({
        name: r.name,
        kind: 'code',
        private: false,
        archived: Boolean(r.archived),
        ...(r.description ? { description: r.description } : {}),
        url: r.html_url
      });
    }
  }
  pub.sort((a, b) => a.name.localeCompare(b.name));
  for (let i = 1; i <= privCount; i++) {
    pub.push({ name: `비공개 저장소 ${i}`, kind: 'code', private: true });
  }
  return pub;
}

function sanitizeCustomItem(item, index) {
  const kind = VALID_KINDS.has(item.kind) ? item.kind : 'artifact';
  if (item.private) {
    return {
      name: item.name || `비공개 작업 ${index + 1}`,
      kind,
      private: true
    };
  }
  const out = {
    name: String(item.name || '').trim() || `창작물 ${index + 1}`,
    kind,
    private: false
  };
  if (item.archived) out.archived = true;
  if (item.description) out.description = String(item.description).trim();
  if (item.url) {
    const check = isSafePublicHttpsUrl(item.url);
    if (check.ok) {
      out.url = check.url;
      const ytId = extractYouTubeId(check.url);
      if (ytId && !item.thumbnail) {
        out.thumbnail = `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
        if (!item.kind) out.kind = 'video';
      }
    }
  }
  if (item.thumbnail) {
    const tCheck = isSafePublicHttpsUrl(item.thumbnail);
    if (tCheck.ok) out.thumbnail = tCheck.url;
  }
  if (item.embedUrl) {
    const eCheck = isSafePublicHttpsUrl(item.embedUrl);
    if (eCheck.ok) out.embedUrl = eCheck.url;
  }
  if (Array.isArray(item.tools) && item.tools.length > 0) {
    out.tools = item.tools.map(t => String(t).trim()).filter(Boolean);
  }
  if (item.date && /^\d{4}-\d{2}-\d{2}$/.test(String(item.date).trim())) {
    out.date = String(item.date).trim();
  }
  return out;
}

async function runAddItem() {
  const jsonMode = hasFlag(args, '--json');
  const noFetch = hasFlag(args, '--no-fetch');
  const rawUrl = getFlag(args, '--url');
  const dataPath = path.resolve(getFlag(args, '--data', 'data/my-portfolio.json'));
  const groupName = getFlag(args, '--group');
  const rawKind = getFlag(args, '--kind').toLowerCase();
  const rawName = getFlag(args, '--name');
  const rawDesc = getFlag(args, '--description');
  const rawThumb = getFlag(args, '--thumbnail');
  const rawTools = getFlag(args, '--tools');
  const rawDate = getFlag(args, '--date') || new Date().toISOString().slice(0, 10);

  const fail = (msg) => {
    if (jsonMode) process.stdout.write(JSON.stringify({ ok: false, error: msg }) + '\n');
    else console.error(`❌ ${msg}`);
    process.exit(1);
  };

  if (!rawUrl) {
    fail('Usage: node scripts/pg.mjs add-item --url "https://..." [--group "AI 아티팩트"] [--name "..."] [--kind video|artifact|image|audio|article|prompt|agent|code] [--description "..."] [--thumbnail "https://..."] [--tools "Gemini,Veo"] [--data data/my-portfolio.json] [--no-fetch] [--json]');
  }

  const urlCheck = isSafePublicHttpsUrl(rawUrl);
  if (!urlCheck.ok) fail(`Invalid --url: ${urlCheck.reason}`);

  if (rawKind && !VALID_KINDS.has(rawKind)) {
    fail(`Invalid --kind "${rawKind}". Allowed: ${[...VALID_KINDS].join(', ')}`);
  }

  let thumbUrl = '';
  if (rawThumb) {
    const tCheck = isSafePublicHttpsUrl(rawThumb);
    if (!tCheck.ok) fail(`Invalid --thumbnail: ${tCheck.reason}`);
    thumbUrl = tCheck.url;
  }

  const ytId = extractYouTubeId(urlCheck.url);
  const inferredKind = rawKind || (ytId ? 'video' : 'artifact');
  if (!thumbUrl && ytId) {
    thumbUrl = `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
  }

  let fetchedMeta = { title: '', description: '', thumbnail: '' };
  if (!noFetch && (!rawName || !rawDesc || !thumbUrl)) {
    fetchedMeta = await fetchOpenGraph(urlCheck.url);
  }

  const finalName = rawName || fetchedMeta.title || (ytId ? `YouTube Video (${ytId})` : new URL(urlCheck.url).hostname);
  const finalDesc = rawDesc || fetchedMeta.description || '';
  const finalThumb = thumbUrl || fetchedMeta.thumbnail || '';
  const tools = rawTools ? rawTools.split(',').map(s => s.trim()).filter(Boolean) : [];
  const defaultGroup = ytId ? 'AI 영상 · YouTube' : 'AI 아티팩트 · 창작물';
  const targetGroup = groupName || defaultGroup;

  let data;
  if (fs.existsSync(dataPath)) {
    data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  } else {
    data = {
      meta: {
        title: '나의 창작 아카이브',
        subtitle: '코드 · 영상 · 아티팩트가 함께 자라는 공간',
        eyebrow: 'PORTFOLIO GALLERY · MULTIMODAL',
        author: 'creator',
        date: new Date().toISOString().slice(0, 10),
        notice: '비공개 작업은 익명 노드로 표시되며 이름·설명·링크를 공개하지 않습니다.'
      },
      owners: [],
      releases: {}
    };
  }

  if (!Array.isArray(data.owners)) data.owners = [];
  let owner = data.owners.find(o => o.name.toLowerCase() === targetGroup.toLowerCase());
  if (!owner) {
    owner = { name: targetGroup, repos: [] };
    data.owners.push(owner);
  }
  if (!Array.isArray(owner.repos)) owner.repos = [];

  const item = {
    name: finalName,
    kind: inferredKind,
    private: false,
    ...(finalDesc ? { description: finalDesc } : {}),
    url: urlCheck.url,
    ...(finalThumb ? { thumbnail: finalThumb } : {}),
    ...(tools.length ? { tools } : {}),
    ...(/^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? { date: rawDate } : {})
  };

  const existingIdx = owner.repos.findIndex(r => !r.private && r.url === item.url);
  const action = existingIdx >= 0 ? 'updated' : 'added';
  if (existingIdx >= 0) owner.repos[existingIdx] = item;
  else owner.repos.push(item);

  data.meta = { ...(data.meta || {}), date: new Date().toISOString().slice(0, 10) };

  fs.mkdirSync(path.dirname(dataPath), { recursive: true });
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2) + '\n', 'utf8');

  const out = { ok: true, action, file: dataPath, group: owner.name, item };
  if (jsonMode) process.stdout.write(JSON.stringify(out, null, 2) + '\n');
  else console.log(`✅ ${action === 'added' ? 'Added' : 'Updated'} [${item.kind}] "${item.name}" in "${owner.name}" -> ${dataPath}`);
}

function sanitizeReleases(rawReleases) {
  const out = {};
  if (!rawReleases || typeof rawReleases !== 'object') return out;
  for (const [key, list] of Object.entries(rawReleases)) {
    if (!Array.isArray(list)) continue;
    const clean = [];
    for (const rel of list) {
      if (!rel || typeof rel !== 'object') continue;
      const check = isSafePublicHttpsUrl(rel.url);
      if (!check.ok) continue;
      clean.push({
        name: String(rel.name || '').trim() || check.url,
        url: check.url,
        ...(rel.kind ? { kind: String(rel.kind).trim() } : {})
      });
    }
    if (clean.length > 0) out[key.toLowerCase()] = clean;
  }
  return out;
}

async function runSync() {
  const jsonMode = hasFlag(args, '--json');
  const skipNetwork = hasFlag(args, '--skip-network');
  const strictMode = hasFlag(args, '--strict');
  const configPath = path.resolve(getFlag(args, '--config', 'data/sources.example.json'));
  const outPath = path.resolve(getFlag(args, '--out', 'dist/portfolio.json'));

  const fail = (msg) => {
    if (jsonMode) process.stdout.write(JSON.stringify({ ok: false, error: msg }) + '\n');
    else console.error(`❌ ${msg}`);
    process.exit(1);
  };

  if (!fs.existsSync(configPath)) fail(`Config file not found: ${configPath}`);
  const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  if (!Array.isArray(cfg.sources) || cfg.sources.length === 0) {
    fail('Config must contain a non-empty "sources" array.');
  }

  const owners = [];
  const report = [];
  const token = process.env.GITHUB_TOKEN || '';
  const ghHeaders = {
    'Accept': 'application/vnd.github+json',
    'User-Agent': 'portfolio-gallery-sync'
  };
  if (token) ghHeaders['Authorization'] = `Bearer ${token}`;

  for (const src of cfg.sources) {
    if (!src || !src.type) continue;

    if (src.type === 'custom') {
      const repos = (src.items || []).map((it, idx) => sanitizeCustomItem(it, idx));
      owners.push({
        name: src.group || 'AI 아티팩트 · 창작물',
        ...(src.description ? { description: src.description } : {}),
        repos
      });
      report.push({ type: 'custom', group: src.group || 'AI 아티팩트 · 창작물', count: repos.length, status: 'ok' });
      continue;
    }

    if (skipNetwork) {
      report.push({ type: src.type, group: src.group || src.user || src.type, count: 0, status: 'skipped (offline)' });
      continue;
    }

    try {
      if (src.type === 'github' && src.user) {
        const userUrl = token
          ? 'https://api.github.com/user/repos?affiliation=owner'
          : `https://api.github.com/users/${encodeURIComponent(src.user)}/repos?type=owner`;
        const userRepos = await fetchGitHubOwnerRepos(userUrl, ghHeaders);
        owners.push({ name: src.user, repos: userRepos });
        report.push({ type: 'github', group: src.user, count: userRepos.length, status: 'ok' });

        for (const org of (src.orgs || [])) {
          const orgRepos = await fetchGitHubOwnerRepos(`https://api.github.com/orgs/${encodeURIComponent(org)}/repos?type=all`, ghHeaders);
          owners.push({ name: org, repos: orgRepos });
          report.push({ type: 'github-org', group: org, count: orgRepos.length, status: 'ok' });
        }
      } else if (src.type === 'youtube' && (src.channelId || src.playlistId)) {
        const feedUrl = src.playlistId
          ? `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(src.playlistId)}`
          : `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(src.channelId)}`;
        const res = await fetch(feedUrl, { redirect: 'follow', signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'Portfolio-Gallery-Sync/1.0' } });
        const finalYt = isSafePublicHttpsUrl(res.url || feedUrl);
        if (!finalYt.ok) throw new Error(`Unsafe redirect: ${finalYt.reason}`);
        if (!res.ok) throw new Error(`YouTube RSS HTTP ${res.status}`);
        const xml = await readTextLimited(res, 2 * 1024 * 1024);
        const repos = parseYouTubeFeed(xml, src.limit || 10, Array.isArray(src.tools) ? src.tools : ['YouTube']);
        owners.push({
          name: src.group || 'YouTube · 영상 아카이브',
          ...(src.description ? { description: src.description } : {}),
          repos
        });
        report.push({ type: 'youtube', group: src.group || 'YouTube · 영상 아카이브', count: repos.length, status: 'ok' });
      } else if (src.type === 'rss' && src.url) {
        const check = isSafePublicHttpsUrl(src.url);
        if (!check.ok) throw new Error(check.reason);
        const res = await fetch(check.url, { redirect: 'follow', signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'Portfolio-Gallery-Sync/1.0' } });
        const finalRss = isSafePublicHttpsUrl(res.url || check.url);
        if (!finalRss.ok) throw new Error(`Unsafe redirect: ${finalRss.reason}`);
        if (!res.ok) throw new Error(`RSS HTTP ${res.status}`);
        const xml = await readTextLimited(res, 2 * 1024 * 1024);
        const repos = parseGenericFeed(xml, src.limit || 10, src.kind || 'article', Array.isArray(src.tools) ? src.tools : []);
        owners.push({
          name: src.group || '블로그 · 아티클',
          ...(src.description ? { description: src.description } : {}),
          repos
        });
        report.push({ type: 'rss', group: src.group || '블로그 · 아티클', count: repos.length, status: 'ok' });
      }
    } catch (err) {
      report.push({ type: src.type, group: src.group || src.user || src.type, count: 0, status: `error: ${err.message}` });
    }
  }

  const output = {
    meta: {
      title: cfg.meta?.title || '나의 창작 아카이브',
      subtitle: cfg.meta?.subtitle || '코드 · 영상 · 아티팩트가 함께 자라는 공간',
      eyebrow: cfg.meta?.eyebrow || 'PORTFOLIO GALLERY · MULTI-SOURCE',
      author: cfg.meta?.author || 'creator',
      date: new Date().toISOString().slice(0, 10),
      notice: cfg.meta?.notice || '비공개 작업은 익명 노드로 표시되며 이름·설명·링크를 공개하지 않습니다.'
    },
    owners,
    releases: sanitizeReleases(cfg.releases)
  };

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(output, null, 2) + '\n', 'utf8');

  const totalItems = owners.reduce((s, o) => s + o.repos.length, 0);
  const errorCount = report.filter(r => r.status.startsWith('error:')).length;
  const hasErrors = errorCount > 0;
  const summary = { ok: !(strictMode && hasErrors), hasErrors, errorCount, out: outPath, groups: owners.length, totalItems, report };
  if (jsonMode) process.stdout.write(JSON.stringify(summary, null, 2) + '\n');
  else {
    console.log(`🌱 Synced ${totalItems} item(s) across ${owners.length} group(s) -> ${outPath}`);
    for (const r of report) console.log(`  - [${r.type}] ${r.group}: ${r.count} (${r.status})`);
  }
  if (strictMode && hasErrors) process.exit(1);
}

if (mode === 'add-item') {
  runAddItem().catch(err => { console.error(err.message); process.exit(1); });
} else if (mode === 'sync') {
  runSync().catch(err => { console.error(err.message); process.exit(1); });
} else {
  console.error('Usage: node scripts/sync-sources.mjs <add-item|sync> [options]');
  process.exit(1);
}
