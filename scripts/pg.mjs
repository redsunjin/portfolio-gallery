#!/usr/bin/env node
/**
 * Portfolio Gallery CLI (pg) — Inspired by HKUDS/Game-Anything harness
 *
 * Commands:
 *   node scripts/pg.mjs verify [theme-id]      Validate registry, data schema, privacy rules, and live themes
 *   node scripts/pg.mjs export <theme-id>      Bundle a theme + portfolio.json into one standalone HTML file
 *   node scripts/pg.mjs fetch --user <id>      Fetch GitHub repositories with automatic private anonymization
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const [cmd, ...rest] = process.argv.slice(2);

function getFlag(args, flag, fallback = '') {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
}

function readJson(relPath) {
  const full = path.resolve(ROOT, relPath);
  if (!fs.existsSync(full)) throw new Error(`Missing file: ${relPath}`);
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

function verifyDataFile(relPath, errors) {
  let data;
  try {
    data = readJson(relPath);
  } catch (e) {
    errors.push(`${relPath}: ${e.message}`);
    return;
  }
  if (!data.meta?.title || !data.meta?.author) {
    errors.push(`${relPath}: meta.title and meta.author are required.`);
  }
  if (!Array.isArray(data.owners) || data.owners.length === 0) {
    errors.push(`${relPath}: owners must be a non-empty array.`);
    return;
  }
  let privLeaks = 0;
  for (const owner of data.owners) {
    if (!owner.name || !Array.isArray(owner.repos)) {
      errors.push(`${relPath}: invalid owner entry.`);
      continue;
    }
    for (const repo of owner.repos) {
      if (repo.private && (repo.url || repo.description)) {
        privLeaks++;
      }
    }
  }
  if (privLeaks > 0) {
    errors.push(`${relPath}: Privacy violation — ${privLeaks} private repo(s) contain url or description.`);
  }
}

function runVerify(targetThemeId) {
  const errors = [];
  const registry = readJson('registry.json');
  if (!Array.isArray(registry.themes)) {
    errors.push('registry.json: themes must be an array.');
  } else {
    const liveThemes = registry.themes.filter(t => t.status === 'live');
    for (const t of liveThemes) {
      if (targetThemeId && t.id !== targetThemeId) continue;
      if (!t.entry || t.entry.startsWith('http')) continue;
      const entryPath = path.resolve(ROOT, t.entry);
      if (!fs.existsSync(entryPath)) {
        errors.push(`Theme "${t.id}": missing entry file ${t.entry}`);
        continue;
      }
      const html = fs.readFileSync(entryPath, 'utf8');
      if (!html.includes('portfolio-data') || !html.includes("params.get('data')")) {
        errors.push(`Theme "${t.id}": must support both ?data= query and embedded #portfolio-data.`);
      }
      if (!html.includes("params.get('user')")) {
        errors.push(`Theme "${t.id}": must support ?user=<github-id> live preview.`);
      }
      if (!html.includes('escapeHtml')) {
        errors.push(`Theme "${t.id}": must sanitize dynamic HTML output with escapeHtml().`);
      }
    }
  }

  verifyDataFile('data/portfolio.json', errors);
  verifyDataFile('data/portfolio.example.json', errors);

  // Verify showcase.json community registry if present
  const showcasePath = path.resolve(ROOT, 'showcase.json');
  if (fs.existsSync(showcasePath)) {
    try {
      const sc = readJson('showcase.json');
      if (!Array.isArray(sc.entries)) {
        errors.push('showcase.json: entries must be an array.');
      } else {
        for (const entry of sc.entries) {
          if (!entry.author || !entry.title || !entry.theme || !entry.url || !entry.summary || !entry.date) {
            errors.push(`showcase.json: entry by "${entry.author || '?'}" is missing required fields (author, title, theme, url, summary, date).`);
          } else if (!/^https:\/\//i.test(entry.url)) {
            errors.push(`showcase.json: entry by "${entry.author}" url must use https://.`);
          }
          if (entry.hidden !== undefined && typeof entry.hidden !== 'boolean') {
            errors.push(`showcase.json: entry by "${entry.author}" hidden field must be a boolean.`);
          }
        }
      }
    } catch (e) {
      errors.push(`showcase.json: ${e.message}`);
    }
  }

  if (errors.length > 0) {
    console.error('❌ Verification failed:');
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }
  console.log('✅ Portfolio Gallery verification passed (registry, schema, privacy, live themes).');
}

function runExport(args) {
  const themeId = args[0];
  if (!themeId || themeId.startsWith('--')) {
    console.error('Usage: node scripts/pg.mjs export <theme-id> [--data data/portfolio.json] [--out dist/<theme-id>.html]');
    process.exit(1);
  }
  const dataRel = getFlag(args, '--data', 'data/portfolio.json');
  const outRel = getFlag(args, '--out', `dist/${themeId}.html`);

  const registry = readJson('registry.json');
  const theme = registry.themes.find(t => t.id === themeId);
  if (!theme || !theme.entry || theme.entry.startsWith('http')) {
    console.error(`Theme "${themeId}" is not a local exportable theme.`);
    process.exit(1);
  }

  const themeHtml = fs.readFileSync(path.resolve(ROOT, theme.entry), 'utf8');
  const dataJson = JSON.stringify(readJson(dataRel));
  const safeJson = dataJson.replace(/<\/script>/gi, '<\\/script>');
  const injected = themeHtml.replace(
    '<script type="module">',
    `<script id="portfolio-data" type="application/json">${safeJson}</script>\n<script type="module">`
  );

  const outPath = path.resolve(ROOT, outRel);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, injected, 'utf8');
  console.log(`📦 Exported standalone HTML: ${outRel} (${(Buffer.byteLength(injected) / 1024).toFixed(1)} KB)`);
}

if (cmd === 'verify') {
  runVerify(rest[0]);
} else if (cmd === 'export') {
  runExport(rest);
} else if (cmd === 'fetch') {
  const r = spawnSync(process.execPath, [path.join(__dirname, 'fetch-github.mjs'), ...rest], { stdio: 'inherit' });
  process.exit(r.status ?? 0);
} else {
  console.log(`Portfolio Gallery CLI (pg)
Commands:
  node scripts/pg.mjs verify [theme-id]
  node scripts/pg.mjs export <theme-id> [--data data/portfolio.json] [--out dist/<theme-id>.html]
  node scripts/pg.mjs fetch --user <github-id> [--orgs org1,org2]`);
}
