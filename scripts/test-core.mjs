#!/usr/bin/env node
/**
 * Portfolio Gallery — Zero-Dependency Core Unit Tests (`node --test`)
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { isSafePublicHttpsUrl, normalizeUrlKey, safeFetch } from './lib/url-safety.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PG_CLI = path.join(__dirname, 'pg.mjs');

test('isSafePublicHttpsUrl allows public HTTPS URLs', () => {
  const res = isSafePublicHttpsUrl('https://octocat.github.io/portfolio-gallery/');
  assert.equal(res.ok, true);
  assert.equal(res.url, 'https://octocat.github.io/portfolio-gallery/');
});

test('isSafePublicHttpsUrl blocks non-HTTPS, private/metadata IPs, IPv6, and shorteners', () => {
  const blocked = [
    '',
    'not-a-url',
    'javascript:alert(1)',
    'http://example.com/',
    'https://localhost:3000/',
    'https://127.0.0.1/',
    'https://10.0.0.1/',
    'https://192.168.1.1/',
    'https://172.16.0.1/',
    'https://169.254.169.254/latest/meta-data/',
    'https://[::1]/',
    'https://[fe80::1]/',
    'https://[fc00::1]/',
    'https://[::ffff:127.0.0.1]/',
    'https://service.local/',
    'https://bit.ly/abc123',
    'https://tinyurl.com/xyz'
  ];
  for (const url of blocked) {
    const res = isSafePublicHttpsUrl(url);
    assert.equal(res.ok, false, `Expected "${url}" to be blocked`);
  }
});

test('normalizeUrlKey normalizes origin casing and trailing slashes', () => {
  assert.equal(
    normalizeUrlKey('https://Example.COM/Portfolio///'),
    'https://example.com/Portfolio'
  );
  assert.equal(
    normalizeUrlKey('https://example.com/'),
    'https://example.com/'
  );
});

test('safeFetch blocks unsafe 302 redirect BEFORE sending second request (anti-blind-SSRF)', async () => {
  const origFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, opts) => {
    calls.push({ url, redirect: opts?.redirect });
    return new Response(null, {
      status: 302,
      headers: { location: 'https://169.254.169.254/latest/meta-data/' }
    });
  };
  try {
    const res = await safeFetch('https://public.example.com/start');
    assert.equal(res.ok, false);
    assert.match(res.reason, /Redirected to unsafe URL/i);
    assert.equal(calls.length, 1, 'Must never send a request to the unsafe redirect target');
    assert.equal(calls[0].redirect, 'manual');
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('pg.mjs verify --json passes all repository contracts', () => {
  const r = spawnSync(process.execPath, [PG_CLI, 'verify', '--json'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr || r.stdout);
  const parsed = JSON.parse(r.stdout);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.summary.failed, 0);
});

test('pg.mjs showcase add --dry-run validates safe URL and rejects private IP', () => {
  const good = spawnSync(
    process.execPath,
    [PG_CLI, 'showcase', 'add', '--author', 'octocat', '--title', 'Demo', '--theme', 'tree-3d', '--url', 'https://octocat.github.io/demo/', '--summary', 'Test', '--dry-run', '--json'],
    { cwd: ROOT, encoding: 'utf8' }
  );
  assert.equal(good.status, 0, good.stderr || good.stdout);
  assert.equal(JSON.parse(good.stdout).ok, true);

  const bad = spawnSync(
    process.execPath,
    [PG_CLI, 'showcase', 'add', '--author', 'octocat', '--title', 'Demo', '--theme', 'tree-3d', '--url', 'https://169.254.169.254/meta', '--summary', 'Test', '--dry-run', '--json'],
    { cwd: ROOT, encoding: 'utf8' }
  );
  assert.equal(bad.status, 1);
  assert.equal(JSON.parse(bad.stdout).ok, false);
});
