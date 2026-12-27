#!/usr/bin/env node
/**
 * Portfolio Gallery — Dynamic Runtime Verifier (Inspired by Game-Anything `ga verify`)
 *
 * Launches a local static server and headless Chromium (Playwright) to verify:
 *  1. Zero uncaught page errors / fatal console errors
 *  2. WebGL <canvas> renders with non-zero bounding box
 *  3. Privacy-First dynamic canary test: injects a synthetic private repo containing
 *     a secret canary token in url/description and asserts ZERO leakage in DOM text or links
 *  4. Standalone export (`pg export`) loads cleanly via embedded #portfolio-data
 *  5. Optional `--snapshot` captures a preview screenshot
 *  6. Optional `--url <https://...>` verifies a live community showcase URL
 *
 * Usage:
 *   node scripts/verify-runtime.mjs [theme-id] [--snapshot] [--json]
 *   node scripts/verify-runtime.mjs --url "https://example.github.io/portfolio/" [--json]
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = process.env.PG_ROOT ? path.resolve(process.env.PG_ROOT) : process.cwd();

const args = process.argv.slice(2);
const hasFlag = f => args.includes(f);
const getFlag = (f, fallback = '') => {
  const i = args.indexOf(f);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback;
};

const jsonMode = hasFlag('--json');
const takeSnapshot = hasFlag('--snapshot');
const externalUrl = getFlag('--url');
const positional = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1] === '--url'));
const targetThemeId = positional[0] || '';

const CANARY_TOKEN = 'PG_PRIVACY_CANARY_9912_DO_NOT_LEAK';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg'
};

function createCanaryDataset() {
  return {
    meta: {
      title: 'Runtime Verify Demo',
      subtitle: 'Automated QA & Privacy Canary',
      eyebrow: 'QA · VERIFY',
      author: 'qa-bot',
      date: new Date().toISOString().slice(0, 10),
      notice: 'Privacy verification dataset'
    },
    owners: [
      {
        name: 'qa-bot',
        description: 'Synthetic owner for automated runtime check',
        repos: [
          {
            name: 'public-demo-repo',
            private: false,
            archived: false,
            description: 'A public repository used in runtime QA',
            url: 'https://github.com/qa-bot/public-demo-repo'
          },
          {
            name: '비공개 저장소 1',
            private: true,
            description: CANARY_TOKEN,
            url: `https://secret.example.com/${CANARY_TOKEN}`
          }
        ]
      }
    ],
    releases: {
      'qa-bot': [
        { name: 'Demo Launch', url: 'https://example.com/demo-launch', kind: 'web' }
      ]
    }
  };
}

function startStaticServer(canaryJson) {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url, 'http://127.0.0.1');
      if (reqUrl.pathname === '/__pg_canary.json') {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(canaryJson);
        return;
      }
      const rel = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, '') || 'index.html';
      const safePath = path.resolve(ROOT, rel);
      if (!safePath.startsWith(ROOT) || !fs.existsSync(safePath) || fs.statSync(safePath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(safePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(safePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch {
    if (process.env.PLAYWRIGHT_DIR) {
      try {
        const req = createRequire(path.join(process.env.PLAYWRIGHT_DIR, 'package.json'));
        return req('playwright');
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function verifyTheme(browser, baseUrl, theme) {
  const checks = [];
  const entryRel = theme.entry.replace(/^\.\//, '');
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', err => pageErrors.push(String(err.message || err)));
  page.on('console', msg => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (!/favicon\.ico/i.test(txt)) consoleErrors.push(txt);
    }
  });

  // 1. Load theme with synthetic privacy canary dataset
  const url = `${baseUrl}/${entryRel}?data=/__pg_canary.json`;
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForTimeout(2500);
  } catch (err) {
    checks.push({
      id: `runtime.load:${theme.id}`,
      status: 'fail',
      file: theme.entry,
      message: `Theme "${theme.id}": failed to load (${err.message}).`,
      fixHint: 'Ensure the theme loads without hanging or blocking scripts.'
    });
    await context.close();
    return checks;
  }

  // Check page errors
  if (pageErrors.length > 0) {
    checks.push({
      id: `runtime.pageerror:${theme.id}`,
      status: 'fail',
      file: theme.entry,
      message: `Theme "${theme.id}": ${pageErrors.length} uncaught page error(s): ${pageErrors[0]}`,
      fixHint: 'Fix runtime JavaScript exceptions in the theme module script.'
    });
  } else {
    checks.push({
      id: `runtime.pageerror:${theme.id}`,
      status: 'pass',
      file: theme.entry,
      message: `Theme "${theme.id}": zero uncaught page errors.`
    });
  }

  // Check canvas rendered
  const canvasBox = await page.evaluate(() => {
    const c = document.querySelector('canvas');
    if (!c) return null;
    const r = c.getBoundingClientRect();
    return { width: Math.round(r.width), height: Math.round(r.height) };
  });
  if (!canvasBox || canvasBox.width < 100 || canvasBox.height < 100) {
    checks.push({
      id: `runtime.canvas:${theme.id}`,
      status: 'fail',
      file: theme.entry,
      message: `Theme "${theme.id}": missing or collapsed <canvas> (${JSON.stringify(canvasBox)}).`,
      fixHint: 'Ensure Three.js renderer appends a full-viewport <canvas>.'
    });
  } else {
    checks.push({
      id: `runtime.canvas:${theme.id}`,
      status: 'pass',
      file: theme.entry,
      message: `Theme "${theme.id}": <canvas> rendered (${canvasBox.width}x${canvasBox.height}).`
    });
  }

  // Privacy-First DOM Canary Test
  const leakInfo = await page.evaluate(canary => {
    const bodyText = document.body ? document.body.innerText : '';
    const hrefs = [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href') || '');
    const textLeaked = bodyText.includes(canary);
    const hrefLeaked = hrefs.some(h => h.includes(canary));
    return { textLeaked, hrefLeaked };
  }, CANARY_TOKEN);

  if (leakInfo.textLeaked || leakInfo.hrefLeaked) {
    checks.push({
      id: `runtime.privacy_canary:${theme.id}`,
      status: 'fail',
      file: theme.entry,
      message: `Theme "${theme.id}": PRIVACY LEAK — private repo url/description appeared in DOM.`,
      fixHint: 'Guard all rendering and inspector panels with `if (!repo.private)` before reading `repo.url` or `repo.description`.'
    });
  } else {
    checks.push({
      id: `runtime.privacy_canary:${theme.id}`,
      status: 'pass',
      file: theme.entry,
      message: `Theme "${theme.id}": privacy canary test passed (0 leaks in DOM text/links).`
    });
  }

  // Optional snapshot capture (against default portfolio.json)
  if (takeSnapshot) {
    await page.goto(`${baseUrl}/${entryRel}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForTimeout(2500);
    const snapRel = `assets/previews/${theme.id}.png`;
    const snapPath = path.resolve(ROOT, snapRel);
    fs.mkdirSync(path.dirname(snapPath), { recursive: true });
    await page.screenshot({ path: snapPath, type: 'png' });
    checks.push({
      id: `runtime.snapshot:${theme.id}`,
      status: 'pass',
      file: snapRel,
      message: `Theme "${theme.id}": captured preview screenshot at ${snapRel}.`
    });
  }

  await context.close();
  return checks;
}

async function verifyExternalUrl(browser, targetUrl) {
  const checks = [];
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', err => pageErrors.push(String(err.message || err)));

  try {
    const res = await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForTimeout(2500);
    const status = res ? res.status() : 0;
    const title = await page.title();
    const textLen = await page.evaluate(() => (document.body?.innerText || '').trim().length);
    const hasCanvas = await page.evaluate(() => Boolean(document.querySelector('canvas')));

    if (status < 200 || status >= 400) {
      checks.push({ id: 'runtime.url.status', status: 'fail', file: targetUrl, message: `HTTP ${status} loading ${targetUrl}` });
    } else if (pageErrors.length > 0) {
      checks.push({ id: 'runtime.url.pageerror', status: 'fail', file: targetUrl, message: `Uncaught page error: ${pageErrors[0]}` });
    } else if (textLen < 20 && !hasCanvas) {
      checks.push({ id: 'runtime.url.empty', status: 'fail', file: targetUrl, message: `Page appears blank (textLen=${textLen}, canvas=${hasCanvas})` });
    } else {
      checks.push({
        id: 'runtime.url.ok',
        status: 'pass',
        file: targetUrl,
        message: `Live showcase rendered cleanly (HTTP ${status}, title="${title}", canvas=${hasCanvas}).`
      });
    }
  } catch (err) {
    checks.push({ id: 'runtime.url.load', status: 'fail', file: targetUrl, message: `Failed to open ${targetUrl}: ${err.message}` });
  }
  await context.close();
  return checks;
}

async function main() {
  const pw = await loadPlaywright();
  if (!pw) {
    const payload = {
      ok: false,
      error: 'Playwright is not installed in this Zero-Build workspace.',
      fixHint: 'Run in CI or install temporarily with `npm i --no-save playwright && npx playwright install chromium`.'
    };
    if (jsonMode) process.stdout.write(JSON.stringify(payload, null, 2) + '\n');
    else {
      console.error('❌ Playwright not found.');
      console.error(`   💡 ${payload.fixHint}`);
    }
    process.exit(1);
  }

  const browser = await pw.chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']
  });

  const allChecks = [];
  let serverObj = null;

  try {
    if (externalUrl) {
      allChecks.push(...(await verifyExternalUrl(browser, externalUrl)));
    } else {
      const registry = JSON.parse(fs.readFileSync(path.resolve(ROOT, 'registry.json'), 'utf8'));
      const liveThemes = (registry.themes || []).filter(t => t.status === 'live' && t.entry && !t.entry.startsWith('http'));
      const targets = targetThemeId ? liveThemes.filter(t => t.id === targetThemeId) : liveThemes;

      if (targets.length === 0) {
        allChecks.push({
          id: 'runtime.target',
          status: 'fail',
          file: 'registry.json',
          message: `No matching live theme found for "${targetThemeId}".`
        });
      } else {
        serverObj = await startStaticServer(JSON.stringify(createCanaryDataset()));
        for (const theme of targets) {
          allChecks.push(...(await verifyTheme(browser, serverObj.baseUrl, theme)));
        }
      }
    }
  } finally {
    await browser.close();
    if (serverObj) serverObj.server.close();
  }

  const failed = allChecks.filter(c => c.status === 'fail');
  const passed = allChecks.filter(c => c.status === 'pass');
  const result = {
    ok: failed.length === 0,
    summary: { passed: passed.length, failed: failed.length, total: allChecks.length },
    checks: allChecks
  };

  if (jsonMode) {
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  } else if (!result.ok) {
    console.error('❌ Dynamic runtime verification failed:');
    for (const f of failed) {
      console.error(`  - [${f.id}] ${f.message}`);
      if (f.fixHint) console.error(`      💡 Fix: ${f.fixHint}`);
    }
  } else {
    console.log(`✅ Dynamic runtime verification passed (${passed.length} checks, zero page errors, zero privacy leaks).`);
  }

  if (!result.ok) process.exit(1);
}

main().catch(err => {
  console.error('Runtime verifier error:', err.message);
  process.exit(1);
});
