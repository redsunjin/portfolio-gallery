#!/usr/bin/env node
/**
 * Portfolio Gallery — Community PR Security & Governance Gate
 *
 * Security-first design:
 *  - Runs in unprivileged `pull_request` context (read-only token, zero secrets needed)
 *  - Enforces strict scope guard (blocks personal data/portfolio.json in upstream PRs,
 *    flags non-showcase files as requiring maintainer review)
 *  - Validates append-only integrity, author ownership, theme cross-check, URL uniqueness,
 *    strict HTTPS/non-SSRF/non-shortener URL safety, live HTTP 200 HTML content verification,
 *    and asymmetric quorum (listing vs. delisting + 72h cooling-off).
 */

import fs from 'node:fs';
import { execSync } from 'node:child_process';

const SHORTENER_HOSTS = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'rb.gy', 'is.gd',
  'shorturl.at', 'cutt.ly', 'ow.ly', 'buff.ly', 'tiny.cc', 'rebrand.ly'
]);

const PRIVATE_HOST_RE = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[?::1\]?|.*\.local$|.*\.internal$)/i;
const NOT_FOUND_TITLE_RE = /\b(404|page not found|site not found|there isn't a github pages site here)\b/i;

function entryLabel(entry) {
  if (!entry) return '(unknown)';
  const who = entry.author ? `@${entry.author}` : '?';
  const title = entry.title ? ` "${entry.title}"` : '';
  return `${who}${title}`;
}

function normalizeUrlKey(raw) {
  try {
    const u = new URL(raw.trim());
    return `${u.origin.toLowerCase()}${u.pathname.replace(/\/+$/, '') || '/'}`;
  } catch {
    return String(raw || '').trim().toLowerCase();
  }
}

function isSafePublicHttpsUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return { ok: false, reason: 'URL must be a string' };
  let u;
  try { u = new URL(raw.trim()); } catch { return { ok: false, reason: 'Invalid URL format' }; }
  if (u.protocol !== 'https:') return { ok: false, reason: 'Only https:// URLs are allowed' };
  const host = u.hostname.toLowerCase();
  if (PRIVATE_HOST_RE.test(host) || /^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    return { ok: false, reason: 'Raw IP or local/private host is not allowed' };
  }
  if (SHORTENER_HOSTS.has(host)) {
    return { ok: false, reason: `URL shortener (${host}) is not allowed for security` };
  }
  return { ok: true, url: u.toString() };
}

async function verifyLiveUrl(rawUrl) {
  const check = isSafePublicHttpsUrl(rawUrl);
  if (!check.ok) return check;
  try {
    const res = await fetch(check.url, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
      headers: { 'User-Agent': 'Portfolio-Gallery-Community-Gate/1.1' }
    });
    const finalCheck = isSafePublicHttpsUrl(res.url || check.url);
    if (!finalCheck.ok) return { ok: false, reason: `Redirected to unsafe URL: ${finalCheck.reason}` };
    if (!res.ok) return { ok: false, reason: `HTTP ${res.status} from ${check.url}` };
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!ct.includes('text/html')) {
      return { ok: false, reason: `Expected text/html page, got "${ct || 'unknown'}"` };
    }
    const html = await res.text();
    if (html.trim().length < 100) {
      return { ok: false, reason: `HTML body too small (${html.trim().length} bytes) — appears empty` };
    }
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const pageTitle = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : '';
    if (NOT_FOUND_TITLE_RE.test(pageTitle)) {
      return { ok: false, reason: `Page title looks like a 404/missing site ("${pageTitle}")` };
    }
    const hasPortfolioSignals = /portfolio-data|portfolio-gallery|three\.module|importmap|<canvas/i.test(html);
    return { ok: true, status: res.status, pageTitle, hasPortfolioSignals };
  } catch (err) {
    return { ok: false, reason: `Unreachable URL (${err.message})` };
  }
}

function readJsonFromRef(ref, file) {
  try {
    const out = execSync(`git show ${ref}:${file}`, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
    return JSON.parse(out);
  } catch {
    return { entries: [] };
  }
}

function getChangedFiles(baseRef) {
  if (process.env.CHANGED_FILES) {
    return process.env.CHANGED_FILES.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  }
  try {
    const out = execSync(`git diff --name-only ${baseRef}...HEAD`, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
    return out.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  } catch {
    return [];
  }
}

async function main() {
  const baseRef = process.env.BASE_REF || 'origin/main';
  const prAuthor = (process.env.PR_AUTHOR || '').toLowerCase();
  const prCreatedAt = process.env.PR_CREATED_AT ? Date.parse(process.env.PR_CREATED_AT) : Date.now();
  const approvalsRaw = process.env.PR_APPROVERS || '[]';
  const maintainersRaw = process.env.MAINTAINERS || 'redsunjin';
  const skipNetwork = process.env.SKIP_URL_CHECK === '1';

  const maintainers = new Set(maintainersRaw.split(',').map(s => s.trim().toLowerCase()).filter(Boolean));
  const approvers = new Set(JSON.parse(approvalsRaw).map(s => String(s).toLowerCase()));
  const isMaintainer = maintainers.has(prAuthor);

  const changedFiles = getChangedFiles(baseRef);
  const touchedShowcase = changedFiles.includes('showcase.json');
  const touchedPersonalData = changedFiles.includes('data/portfolio.json');
  const nonShowcaseFiles = changedFiles.filter(f => f !== 'showcase.json');

  const errors = [];
  const notes = [];
  const signals = [];

  // 0. Personal-Data Guard & Strict Scope Guard
  if (touchedPersonalData && !isMaintainer) {
    errors.push(
      'Personal-Data Guard: `data/portfolio.json` must NEVER be committed to upstream PRs. ' +
      'Keep your personal data in your own repo/fork and submit ONLY a link entry in `showcase.json`.'
    );
  }

  if (touchedShowcase && nonShowcaseFiles.length > 0 && !isMaintainer) {
    errors.push(
      `Strict Scope Guard: Community showcase PRs must modify ONLY \`showcase.json\` (also modified: ${nonShowcaseFiles.join(', ')}). ` +
      'Please split code/theme changes into a separate PR.'
    );
  }

  // If showcase.json was not touched (e.g. only data/portfolio.json triggered the guard), report & exit early
  if (!touchedShowcase) {
    const report = [
      '### 🛡️ Portfolio Gallery Boundary Guard Report',
      `- **Changed Files**: ${changedFiles.join(', ') || '(none)'}`,
      ...(errors.length > 0
        ? ['', '#### ❌ Blocking Checks', ...errors.map(e => `- ${e}`)]
        : ['', '#### ✅ Boundary Checks Passed'])
    ].join('\n');
    console.log(report);
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, report + '\n', 'utf8');
    if (errors.length > 0) process.exit(1);
    return;
  }

  const baseData = readJsonFromRef(baseRef, 'showcase.json');
  const headData = JSON.parse(fs.readFileSync('showcase.json', 'utf8'));
  const registry = JSON.parse(fs.readFileSync('registry.json', 'utf8'));
  const liveThemeIds = new Set((registry.themes || []).filter(t => t.status === 'live').map(t => t.id));

  const baseEntries = Array.isArray(baseData.entries) ? baseData.entries : [];
  const headEntries = Array.isArray(headData.entries) ? headData.entries : [];

  const entryKey = e => e.id || `${String(e.author || '').toLowerCase()}::${normalizeUrlKey(e.url)}`;
  const baseById = new Map(baseEntries.map(e => [entryKey(e), e]));
  const headById = new Map(headEntries.map(e => [entryKey(e), e]));
  const existingAuthors = new Set(
    baseEntries.filter(e => !e.hidden).map(e => String(e.author || '').toLowerCase()).filter(Boolean)
  );
  const activeCount = existingAuthors.size;
  const isExistingMember = existingAuthors.has(prAuthor);

  const added = [];
  const modified = [];
  const removedOrHidden = [];

  for (const [id, entry] of headById.entries()) {
    if (!baseById.has(id)) {
      added.push(entry);
    } else {
      const prev = baseById.get(id);
      if (JSON.stringify(prev) !== JSON.stringify(entry)) {
        if (!prev.hidden && entry.hidden) removedOrHidden.push({ prev, next: entry });
        else modified.push({ prev, next: entry });
      }
    }
  }
  for (const [id, prev] of baseById.entries()) {
    if (!headById.has(id)) removedOrHidden.push({ prev, next: null });
  }

  // 1. Check URL safety, uniqueness, valid theme & live HTML quality for added/modified entries
  const baseUrls = new Set(baseEntries.map(e => normalizeUrlKey(e.url)));
  for (const entry of [...added, ...modified.map(m => m.next)]) {
    const label = entryLabel(entry);
    if (liveThemeIds.size > 0 && !liveThemeIds.has(entry.theme)) {
      errors.push(`Entry ${label}: unknown theme "${entry.theme}" (allowed: ${[...liveThemeIds].join(', ')}).`);
    }
    const urlRes = skipNetwork ? isSafePublicHttpsUrl(entry.url) : await verifyLiveUrl(entry.url);
    if (!urlRes.ok) {
      errors.push(`Entry ${label} URL check failed: ${urlRes.reason}`);
    } else if (!skipNetwork) {
      signals.push(
        `${label}: HTTP ${urlRes.status}, title="${urlRes.pageTitle || '(none)'}", portfolioSignals=${urlRes.hasPortfolioSignals ? 'yes' : 'no'}`
      );
    }
    if (entry.github) {
      const ghRes = isSafePublicHttpsUrl(entry.github);
      if (!ghRes.ok) errors.push(`Entry ${label} github URL invalid: ${ghRes.reason}`);
    }
  }
  for (const entry of added) {
    if (baseUrls.has(normalizeUrlKey(entry.url))) {
      errors.push(`Entry ${entryLabel(entry)}: URL "${entry.url}" is already listed in showcase.json.`);
    }
  }

  // 2. Ownership & integrity checks
  for (const m of modified) {
    const targetAuthor = String(m.prev.author || '').toLowerCase();
    if (prAuthor && prAuthor !== targetAuthor && !isMaintainer) {
      errors.push(`Cannot modify another member's entry (${entryLabel(m.prev)} belongs to @${m.prev.author}).`);
    }
  }

  // Filter valid non-self approvals from existing members or maintainers
  const validMemberApprovals = [...approvers].filter(u => u !== prAuthor && existingAuthors.has(u));
  const validMaintainerApprovals = [...approvers].filter(u => maintainers.has(u));

  // 3. Evaluate Listing Quorum
  if (added.length > 0) {
    for (const entry of added) {
      const targetAuthor = String(entry.author || '').toLowerCase();
      if (prAuthor && prAuthor !== targetAuthor && !isExistingMember && !isMaintainer) {
        errors.push(`Impersonation guard: PR author @${prAuthor} does not match entry author @${entry.author}.`);
      }
    }
    if (activeCount < 10) {
      const ok = validMemberApprovals.length >= 1 || validMaintainerApprovals.length >= 1 || isMaintainer;
      notes.push(`Seed Phase (<10 members, current=${activeCount}): requires 1 existing member vouch or 1 maintainer approval (got member=${validMemberApprovals.length}, maintainer=${validMaintainerApprovals.length}).`);
      if (prAuthor && !ok) errors.push('Listing quorum not yet met: need 1 existing member approval or 1 maintainer approval.');
    } else {
      const needed = 3;
      notes.push(`Community Phase (>=10 members, current=${activeCount}): requires ${needed} existing member approvals (got ${validMemberApprovals.length}).`);
      if (prAuthor && validMemberApprovals.length < needed) {
        errors.push(`Listing quorum not yet met: ${validMemberApprovals.length}/${needed} existing member approvals.`);
      }
    }
  }

  // 4. Evaluate Asymmetric Delisting / Hiding Quorum + 72h Cooling-Off
  for (const d of removedOrHidden) {
    const targetAuthor = String(d.prev.author || '').toLowerCase();
    const isSelfRemoval = prAuthor && prAuthor === targetAuthor;
    if (isSelfRemoval) {
      notes.push(`Self-removal/hide by @${targetAuthor}: allowed immediately.`);
      continue;
    }
    const isEmergencyHide = isMaintainer && d.next && d.next.hidden === true;
    if (isEmergencyHide) {
      notes.push(`Emergency security hide (hidden: true) by maintainer @${prAuthor} for ${entryLabel(d.prev)}.`);
      continue;
    }
    const delistQuorum = activeCount < 10
      ? Math.max(3, Math.ceil(activeCount * 0.5))
      : 5;
    const ageHours = (Date.now() - prCreatedAt) / 3600000;
    notes.push(`Community delisting for ${entryLabel(d.prev)}: requires ${delistQuorum} existing member approvals (got ${validMemberApprovals.length}) + 72h cooling-off (elapsed ${ageHours.toFixed(1)}h).`);
    if (validMemberApprovals.length < delistQuorum) {
      errors.push(`Delisting quorum not met for ${entryLabel(d.prev)}: ${validMemberApprovals.length}/${delistQuorum} existing member approvals required.`);
    }
    if (ageHours < 72) {
      errors.push(`72-hour cooling-off period not met for ${entryLabel(d.prev)} (${ageHours.toFixed(1)}h / 72h). Notify @${d.prev.author} to allow response.`);
    }
  }

  const summaryJson = {
    ok: errors.length === 0,
    activeMembers: activeCount,
    changes: { added: added.length, modified: modified.length, removedOrHidden: removedOrHidden.length },
    approvals: { member: validMemberApprovals.length, maintainer: validMaintainerApprovals.length },
    errors
  };

  const summaryLines = [
    '### 🛡️ Portfolio Gallery Community Gate Report',
    `- **Active Community Members**: ${activeCount}`,
    `- **Changes**: +${added.length} added, ~${modified.length} modified, -${removedOrHidden.length} removed/hidden`,
    ...signals.map(s => `- 🌐 Live check — ${s}`),
    ...notes.map(n => `- ${n}`),
    ...(errors.length > 0
      ? ['', '#### ❌ Blocking Checks', ...errors.map(e => `- ${e}`)]
      : ['', '#### ✅ All Security & Governance Checks Passed']),
    '',
    '<details><summary>Machine-Readable Gate Result (JSON)</summary>',
    '',
    '```json',
    JSON.stringify(summaryJson, null, 2),
    '```',
    '</details>'
  ];

  const report = summaryLines.join('\n');
  console.log(report);
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, report + '\n', 'utf8');
  }
  if (errors.length > 0) process.exit(1);
}

main().catch(err => {
  console.error('Community gate error:', err.message);
  process.exit(1);
});
