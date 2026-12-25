#!/usr/bin/env node
/**
 * Portfolio Gallery CLI (pg) — Agent-Native, Zero-Build Harness
 *
 * Commands:
 *   node scripts/pg.mjs verify [theme-id] [--json]
 *   node scripts/pg.mjs showcase add --author <id> --title <t> --theme <id> --url <https> --summary <s> [--dry-run] [--json]
 *   node scripts/pg.mjs export <theme-id> [--data data/portfolio.json] [--out dist/<theme-id>.html]
 *   node scripts/pg.mjs fetch --user <id> [--orgs org1,org2]
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const SHORTENER_HOSTS = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'rb.gy', 'is.gd',
  'shorturl.at', 'cutt.ly', 'ow.ly', 'buff.ly', 'tiny.cc', 'rebrand.ly'
]);

const PRIVATE_HOST_RE = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[?::1\]?|.*\.local$|.*\.internal$)/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const [cmd, ...rest] = process.argv.slice(2);

function hasFlag(args, flag) {
  return args.includes(flag);
}

function getFlag(args, flag, fallback = '') {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback;
}

function readJson(relPath) {
  const full = path.resolve(ROOT, relPath);
  if (!fs.existsSync(full)) throw new Error(`Missing file: ${relPath}`);
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

function isSafePublicHttpsUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return { ok: false, reason: 'URL must be a non-empty string' };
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

function normalizeUrlKey(raw) {
  try {
    const u = new URL(raw.trim());
    return `${u.origin.toLowerCase()}${u.pathname.replace(/\/+$/, '') || '/'}`;
  } catch {
    return String(raw || '').trim().toLowerCase();
  }
}

function verifyDataFile(relPath, checks) {
  let data;
  try {
    data = readJson(relPath);
  } catch (e) {
    checks.push({
      id: `data.parse:${relPath}`,
      status: 'fail',
      file: relPath,
      message: `${relPath}: ${e.message}`,
      fixHint: `Ensure ${relPath} exists and contains valid UTF-8 JSON matching schema/portfolio.schema.json.`
    });
    return;
  }

  if (!data.meta?.title || !data.meta?.author) {
    checks.push({
      id: `data.meta:${relPath}`,
      status: 'fail',
      file: relPath,
      message: `${relPath}: meta.title and meta.author are required.`,
      fixHint: 'Add non-empty "meta": { "title": "...", "author": "..." } to the JSON file.'
    });
  } else {
    checks.push({ id: `data.meta:${relPath}`, status: 'pass', file: relPath, message: `${relPath}: meta valid.` });
  }

  if (!Array.isArray(data.owners) || data.owners.length === 0) {
    checks.push({
      id: `data.owners:${relPath}`,
      status: 'fail',
      file: relPath,
      message: `${relPath}: owners must be a non-empty array.`,
      fixHint: 'Provide at least one owner object { "name": "...", "repos": [...] } in "owners".'
    });
    return;
  }

  let privLeaks = 0;
  let invalidOwners = 0;
  for (const owner of data.owners) {
    if (!owner.name || !Array.isArray(owner.repos)) {
      invalidOwners++;
      continue;
    }
    for (const repo of owner.repos) {
      if (repo.private && (repo.url || repo.description)) {
        privLeaks++;
      }
    }
  }

  if (invalidOwners > 0) {
    checks.push({
      id: `data.owner_shape:${relPath}`,
      status: 'fail',
      file: relPath,
      message: `${relPath}: ${invalidOwners} invalid owner entry(s).`,
      fixHint: 'Each item in owners[] must have a non-empty string "name" and an array "repos".'
    });
  }

  if (privLeaks > 0) {
    checks.push({
      id: `data.privacy:${relPath}`,
      status: 'fail',
      file: relPath,
      message: `${relPath}: Privacy violation — ${privLeaks} private repo(s) contain url or description.`,
      fixHint: 'Remove "url" and "description" from every repo where "private": true, or regenerate via `node scripts/pg.mjs fetch --user <id>`.'
    });
  } else {
    checks.push({ id: `data.privacy:${relPath}`, status: 'pass', file: relPath, message: `${relPath}: zero private repo leaks.` });
  }
}

function runVerify(args) {
  const jsonMode = hasFlag(args, '--json');
  const positional = args.filter(a => !a.startsWith('--'));
  const targetThemeId = positional[0] || '';
  const checks = [];

  let registry;
  const liveThemeIds = new Set();
  try {
    registry = readJson('registry.json');
  } catch (e) {
    checks.push({
      id: 'registry.parse',
      status: 'fail',
      file: 'registry.json',
      message: `registry.json: ${e.message}`,
      fixHint: 'Fix JSON syntax in registry.json.'
    });
  }

  if (registry) {
    if (!Array.isArray(registry.themes)) {
      checks.push({
        id: 'registry.themes',
        status: 'fail',
        file: 'registry.json',
        message: 'registry.json: themes must be an array.',
        fixHint: 'Ensure registry.json has a top-level "themes": [...] array.'
      });
    } else {
      const liveThemes = registry.themes.filter(t => t.status === 'live');
      for (const t of liveThemes) liveThemeIds.add(t.id);

      let matchedAny = false;
      for (const t of liveThemes) {
        if (targetThemeId && t.id !== targetThemeId) continue;
        matchedAny = true;
        if (!t.entry || t.entry.startsWith('http')) continue;
        const entryPath = path.resolve(ROOT, t.entry);
        if (!fs.existsSync(entryPath)) {
          checks.push({
            id: `theme.entry:${t.id}`,
            status: 'fail',
            file: t.entry,
            message: `Theme "${t.id}": missing entry file ${t.entry}`,
            fixHint: `Create ${t.entry} or update its "entry" path in registry.json.`
          });
          continue;
        }

        const html = fs.readFileSync(entryPath, 'utf8');
        let themeOk = true;

        if (!html.includes('portfolio-data') || !html.includes("params.get('data')")) {
          themeOk = false;
          checks.push({
            id: `theme.data_loader:${t.id}`,
            status: 'fail',
            file: t.entry,
            message: `Theme "${t.id}": must support both ?data= query and embedded #portfolio-data.`,
            fixHint: "Check for `<script id=\"portfolio-data\">` first, then fall back to `params.get('data') || '../../data/portfolio.json'`."
          });
        }
        if (!html.includes("params.get('user')")) {
          themeOk = false;
          checks.push({
            id: `theme.user_preview:${t.id}`,
            status: 'fail',
            file: t.entry,
            message: `Theme "${t.id}": must support ?user=<github-id> live preview.`,
            fixHint: "Handle `params.get('user')` by fetching public repos from GitHub REST API with sessionStorage cache `pg_gh_user_<lower>`."
          });
        }
        if (!html.includes('<script type="module">')) {
          themeOk = false;
          checks.push({
            id: `theme.module_tag:${t.id}`,
            status: 'fail',
            file: t.entry,
            message: `Theme "${t.id}": missing exact <script type="module"> tag required by pg export.`,
            fixHint: 'Keep the exact literal tag `<script type="module">` so `pg export` can inject `#portfolio-data` right before it.'
          });
        }
        if (!html.includes('escapeHtml')) {
          themeOk = false;
          checks.push({
            id: `theme.xss:${t.id}`,
            status: 'fail',
            file: t.entry,
            message: `Theme "${t.id}": must sanitize dynamic HTML output with escapeHtml().`,
            fixHint: 'Add an `escapeHtml()` helper and wrap all dynamic strings interpolated into `innerHTML`.'
          });
        }
        if (!html.includes('noopener')) {
          themeOk = false;
          checks.push({
            id: `theme.rel_noopener:${t.id}`,
            status: 'fail',
            file: t.entry,
            message: `Theme "${t.id}": external links must include rel="noopener noreferrer".`,
            fixHint: 'Add `rel="noopener noreferrer"` to external `target="_blank"` links.'
          });
        }
        if (t.preview && !t.preview.startsWith('http')) {
          const previewPath = path.resolve(ROOT, t.preview);
          if (!fs.existsSync(previewPath)) {
            themeOk = false;
            checks.push({
              id: `theme.preview:${t.id}`,
              status: 'fail',
              file: t.preview,
              message: `Theme "${t.id}": missing preview image ${t.preview}`,
              fixHint: `Add preview thumbnail at ${t.preview} or update "preview" in registry.json.`
            });
          }
        }
        if (themeOk) {
          checks.push({ id: `theme.ok:${t.id}`, status: 'pass', file: t.entry, message: `Theme "${t.id}": all static contracts passed.` });
        }
      }

      if (targetThemeId && !matchedAny) {
        checks.push({
          id: `theme.not_found:${targetThemeId}`,
          status: 'fail',
          file: 'registry.json',
          message: `Theme "${targetThemeId}" not found among live themes in registry.json.`,
          fixHint: `Use one of: ${[...liveThemeIds].join(', ')}`
        });
      }
    }
  }

  verifyDataFile('data/portfolio.json', checks);
  verifyDataFile('data/portfolio.example.json', checks);

  // Verify showcase.json community registry if present
  const showcasePath = path.resolve(ROOT, 'showcase.json');
  if (fs.existsSync(showcasePath)) {
    try {
      const sc = readJson('showcase.json');
      if (!Array.isArray(sc.entries)) {
        checks.push({
          id: 'showcase.entries',
          status: 'fail',
          file: 'showcase.json',
          message: 'showcase.json: entries must be an array.',
          fixHint: 'Ensure showcase.json has an "entries": [...] array.'
        });
      } else {
        const seenUrls = new Set();
        let showcaseOk = true;

        for (let idx = 0; idx < sc.entries.length; idx++) {
          const entry = sc.entries[idx];
          const label = entry.author ? `@${entry.author}` : `entries[${idx}]`;
          const missing = ['author', 'title', 'theme', 'url', 'summary', 'date'].filter(
            k => typeof entry[k] !== 'string' || !entry[k].trim()
          );
          if (missing.length > 0) {
            showcaseOk = false;
            checks.push({
              id: `showcase.required:${idx}`,
              status: 'fail',
              file: 'showcase.json',
              message: `showcase.json: entry (${label}) is missing required fields: ${missing.join(', ')}.`,
              fixHint: 'Use `node scripts/pg.mjs showcase add --author <id> --title "..." --theme <id> --url "https://..." --summary "..."` to generate a valid entry.'
            });
          } else {
            const urlCheck = isSafePublicHttpsUrl(entry.url);
            if (!urlCheck.ok) {
              showcaseOk = false;
              checks.push({
                id: `showcase.url:${idx}`,
                status: 'fail',
                file: 'showcase.json',
                message: `showcase.json: entry (${label}) invalid url — ${urlCheck.reason}.`,
                fixHint: 'Provide a direct public https:// URL (no http://, localhost, raw IP, or URL shorteners).'
              });
            } else {
              const urlKey = normalizeUrlKey(entry.url);
              if (seenUrls.has(urlKey)) {
                showcaseOk = false;
                checks.push({
                  id: `showcase.duplicate_url:${idx}`,
                  status: 'fail',
                  file: 'showcase.json',
                  message: `showcase.json: duplicate URL detected for ${label} (${entry.url}).`,
                  fixHint: 'Remove the duplicate entry or update the existing entry instead of adding a second one.'
                });
              }
              seenUrls.add(urlKey);
            }

            if (liveThemeIds.size > 0 && !liveThemeIds.has(entry.theme)) {
              showcaseOk = false;
              checks.push({
                id: `showcase.theme:${idx}`,
                status: 'fail',
                file: 'showcase.json',
                message: `showcase.json: entry (${label}) references unknown theme "${entry.theme}".`,
                fixHint: `Set "theme" to one of the live theme IDs in registry.json: ${[...liveThemeIds].join(', ')}.`
              });
            }

            if (!DATE_RE.test(entry.date.trim())) {
              showcaseOk = false;
              checks.push({
                id: `showcase.date:${idx}`,
                status: 'fail',
                file: 'showcase.json',
                message: `showcase.json: entry (${label}) date "${entry.date}" must match YYYY-MM-DD.`,
                fixHint: `Set "date" to ISO format, e.g. "${new Date().toISOString().slice(0, 10)}".`
              });
            }
          }

          if (entry.hidden !== undefined && typeof entry.hidden !== 'boolean') {
            showcaseOk = false;
            checks.push({
              id: `showcase.hidden:${idx}`,
              status: 'fail',
              file: 'showcase.json',
              message: `showcase.json: entry (${label}) hidden field must be a boolean.`,
              fixHint: 'Set "hidden" to true or false, or omit the field.'
            });
          }
        }

        if (showcaseOk) {
          checks.push({
            id: 'showcase.ok',
            status: 'pass',
            file: 'showcase.json',
            message: `showcase.json: ${sc.entries.length} entry(s) passed schema, URL safety, uniqueness, and theme cross-checks.`
          });
        }
      }
    } catch (e) {
      checks.push({
        id: 'showcase.parse',
        status: 'fail',
        file: 'showcase.json',
        message: `showcase.json: ${e.message}`,
        fixHint: 'Fix JSON syntax in showcase.json.'
      });
    }
  }

  const failed = checks.filter(c => c.status === 'fail');
  const passed = checks.filter(c => c.status === 'pass');
  const result = {
    ok: failed.length === 0,
    summary: { passed: passed.length, failed: failed.length, total: checks.length },
    checks
  };

  if (jsonMode) {
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    if (!result.ok) process.exit(1);
    return;
  }

  if (!result.ok) {
    console.error('❌ Verification failed:');
    for (const err of failed) {
      console.error(`  - [${err.id}] ${err.message}`);
      if (err.fixHint) console.error(`      💡 Fix: ${err.fixHint}`);
    }
    process.exit(1);
  }
  console.log(`✅ Portfolio Gallery verification passed (${passed.length} checks: registry, schema, privacy, live themes, showcase).`);
}

function runShowcase(args) {
  const sub = args[0];
  const restArgs = args.slice(1);
  const jsonMode = hasFlag(restArgs, '--json');
  const dryRun = hasFlag(restArgs, '--dry-run');

  if (sub !== 'add') {
    console.log(`Usage:
  node scripts/pg.mjs showcase add \\
    --author <github-id> \\
    --title "<Portfolio Title>" \\
    --theme <live-theme-id> \\
    --url "https://<your-site>" \\
    --summary "<Short one-line summary>" \\
    [--date YYYY-MM-DD] [--role "<Role>"] [--tags "tag1,tag2"] [--dry-run] [--json]`);
    process.exit(sub ? 1 : 0);
  }

  const author = getFlag(restArgs, '--author').trim().replace(/^@/, '');
  const title = getFlag(restArgs, '--title').trim();
  const theme = getFlag(restArgs, '--theme').trim();
  const url = getFlag(restArgs, '--url').trim();
  const summary = getFlag(restArgs, '--summary').trim();
  const date = getFlag(restArgs, '--date', new Date().toISOString().slice(0, 10)).trim();
  const role = getFlag(restArgs, '--role').trim();
  const tagsRaw = getFlag(restArgs, '--tags').trim();

  const errors = [];
  const registry = readJson('registry.json');
  const liveThemes = (registry.themes || []).filter(t => t.status === 'live').map(t => t.id);

  if (!author) errors.push({ field: 'author', message: '--author is required.', fixHint: 'Pass your GitHub username (e.g. --author octocat).' });
  if (!title) errors.push({ field: 'title', message: '--title is required.', fixHint: 'Pass a concise portfolio title.' });
  if (!theme || !liveThemes.includes(theme)) {
    errors.push({ field: 'theme', message: `Invalid or missing --theme "${theme}".`, fixHint: `Use one of: ${liveThemes.join(', ')}` });
  }
  const urlCheck = isSafePublicHttpsUrl(url);
  if (!urlCheck.ok) {
    errors.push({ field: 'url', message: `Invalid --url: ${urlCheck.reason}`, fixHint: 'Use a public https:// GitHub Pages or custom domain URL.' });
  }
  if (!summary) errors.push({ field: 'summary', message: '--summary is required.', fixHint: 'Pass a one-line summary of your portfolio.' });
  if (!DATE_RE.test(date)) errors.push({ field: 'date', message: `Invalid --date "${date}".`, fixHint: 'Use YYYY-MM-DD format.' });

  const showcasePath = path.resolve(ROOT, 'showcase.json');
  const sc = readJson('showcase.json');
  const entries = Array.isArray(sc.entries) ? sc.entries : [];

  if (urlCheck.ok) {
    const urlKey = normalizeUrlKey(url);
    const dup = entries.find(e => normalizeUrlKey(e.url) === urlKey);
    if (dup) {
      errors.push({
        field: 'url',
        message: `URL is already registered in showcase.json by @${dup.author}.`,
        fixHint: 'Update your existing entry in showcase.json instead of adding a duplicate.'
      });
    }
  }

  if (errors.length > 0) {
    if (jsonMode) {
      process.stdout.write(JSON.stringify({ ok: false, errors }, null, 2) + '\n');
    } else {
      console.error('❌ Cannot add showcase entry:');
      for (const e of errors) {
        console.error(`  - [${e.field}] ${e.message}`);
        console.error(`      💡 Fix: ${e.fixHint}`);
      }
    }
    process.exit(1);
  }

  const entry = {
    author,
    title,
    theme,
    url: urlCheck.url,
    summary,
    date,
    ...(role ? { role } : {}),
    ...(tagsRaw ? { tags: tagsRaw.split(',').map(s => s.trim()).filter(Boolean) } : {})
  };

  if (!dryRun) {
    sc.entries = [...entries, entry];
    fs.writeFileSync(showcasePath, JSON.stringify(sc, null, 2) + '\n', 'utf8');
  }

  const nextSteps = [
    'Verify with: node scripts/pg.mjs verify',
    'Confirm ONLY showcase.json is modified (never commit personal data/portfolio.json upstream)',
    `Open a Pull Request on a branch (e.g. feat/showcase-${author})`
  ];

  if (jsonMode) {
    process.stdout.write(JSON.stringify({ ok: true, dryRun, file: 'showcase.json', entry, nextSteps }, null, 2) + '\n');
  } else {
    console.log(dryRun ? '🧪 Dry-run validated showcase entry (not written):' : '✅ Added showcase entry to showcase.json:');
    console.log(JSON.stringify(entry, null, 2));
    console.log('\nNext steps:');
    for (const s of nextSteps) console.log(`  - ${s}`);
  }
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
  if (!themeHtml.includes('<script type="module">')) {
    console.error(`Theme "${themeId}" is missing exact <script type="module"> tag for injection.`);
    process.exit(1);
  }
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
  runVerify(rest);
} else if (cmd === 'showcase') {
  runShowcase(rest);
} else if (cmd === 'export') {
  runExport(rest);
} else if (cmd === 'fetch') {
  const r = spawnSync(process.execPath, [path.join(__dirname, 'fetch-github.mjs'), ...rest], { stdio: 'inherit' });
  process.exit(r.status ?? 0);
} else {
  console.log(`Portfolio Gallery CLI (pg)
Commands:
  node scripts/pg.mjs verify [theme-id] [--json]
  node scripts/pg.mjs showcase add --author <id> --title <t> --theme <id> --url <https> --summary <s> [--dry-run] [--json]
  node scripts/pg.mjs export <theme-id> [--data data/portfolio.json] [--out dist/<theme-id>.html]
  node scripts/pg.mjs fetch --user <github-id> [--orgs org1,org2]`);
}
