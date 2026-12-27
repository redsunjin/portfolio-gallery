#!/usr/bin/env node
/**
 * Portfolio Gallery — GitHub Snapshot Fetcher (Zero Dependencies)
 *
 * Usage:
 *   node scripts/fetch-github.mjs --user <your-github-id>
 *   GITHUB_TOKEN=ghp_xxx node scripts/fetch-github.mjs --user <your-github-id> --orgs org1,org2
 *
 * Privacy-first:
 *   Private repositories are automatically anonymized (name, description, and url stripped)
 *   so you can show the true volume of your work without leaking confidential details.
 */

import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const getArg = (flag, fallback = '') => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const user = getArg('--user');
const orgsRaw = getArg('--orgs');
const outFile = getArg('--out', 'data/portfolio.json');
const token = process.env.GITHUB_TOKEN || '';

if (!user) {
  console.error('Usage: node scripts/fetch-github.mjs --user <github-username> [--orgs org1,org2] [--out data/portfolio.json]');
  process.exit(1);
}

const headers = {
  'Accept': 'application/vnd.github+json',
  'User-Agent': 'portfolio-gallery-fetcher'
};
if (token) headers['Authorization'] = `Bearer ${token}`;

async function fetchAllPages(url) {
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
  return results;
}

function normalizeRepos(repos) {
  const pub = [];
  let privCount = 0;
  for (const r of repos) {
    if (r.private) {
      privCount++;
    } else {
      pub.push({
        name: r.name,
        private: false,
        archived: Boolean(r.archived),
        ...(r.description ? { description: r.description } : {}),
        url: r.html_url
      });
    }
  }
  pub.sort((a, b) => a.name.localeCompare(b.name));
  for (let i = 1; i <= privCount; i++) {
    pub.push({ name: `비공개 저장소 ${i}`, private: true });
  }
  return pub;
}

async function main() {
  const existingPath = path.resolve(outFile);
  let existing = {};
  if (fs.existsSync(existingPath)) {
    existing = JSON.parse(fs.readFileSync(existingPath, 'utf8'));
  }

  const owners = [];

  // 1. User repositories
  const userUrl = token
    ? 'https://api.github.com/user/repos?affiliation=owner'
    : `https://api.github.com/users/${encodeURIComponent(user)}/repos?type=owner`;
  const userRepos = await fetchAllPages(userUrl);
  owners.push({ name: user, repos: normalizeRepos(userRepos) });

  // 2. Organization repositories (optional)
  const orgs = orgsRaw ? orgsRaw.split(',').map(s => s.trim()).filter(Boolean) : [];
  for (const org of orgs) {
    const orgRepos = await fetchAllPages(`https://api.github.com/orgs/${encodeURIComponent(org)}/repos?type=all`);
    owners.push({ name: org, repos: normalizeRepos(orgRepos) });
  }

  const today = new Date().toISOString().slice(0, 10);
  const output = {
    meta: {
      title: existing.meta?.title && existing.meta.title !== 'Portfolio Gallery' ? existing.meta.title : user,
      subtitle: existing.meta?.subtitle || '배움과 작업의 기록',
      eyebrow: `${user.toUpperCase()} · PORTFOLIO GALLERY`,
      author: user,
      date: today,
      notice: existing.meta?.notice || '비공개 저장소는 익명 요소로 표시되며, 이름과 링크를 공개하지 않습니다.'
    },
    owners,
    releases: existing.releases || {}
  };

  fs.mkdirSync(path.dirname(existingPath), { recursive: true });
  fs.writeFileSync(existingPath, JSON.stringify(output, null, 2), 'utf8');

  const total = owners.flatMap(o => o.repos).length;
  const priv = owners.flatMap(o => o.repos).filter(r => r.private).length;
  console.log(`Saved ${outFile} — ${owners.length} owners, ${total} repos (${priv} anonymized private).`);
}

main().catch(err => {
  console.error(err.message);
  process.exit(1);
});
