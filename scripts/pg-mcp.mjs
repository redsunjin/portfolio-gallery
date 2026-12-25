#!/usr/bin/env node
/**
 * Portfolio Gallery — Zero-Dependency Local MCP Server (stdio JSON-RPC 2.0)
 *
 * Exposes Portfolio Gallery CLI workflows as Model Context Protocol (MCP) tools
 * for Claude Desktop, Cursor, Antigravity, and other MCP-compatible AI clients.
 *
 * Run:
 *   node scripts/pg-mcp.mjs
 *   (or: node scripts/pg.mjs mcp)
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PG_CLI = path.join(__dirname, 'pg.mjs');

const SERVER_INFO = {
  name: 'portfolio-gallery',
  version: '1.0.0'
};

const TOOLS = [
  {
    name: 'pg_list_themes',
    description: 'List all live 3D portfolio themes from registry.json with their IDs, titles, and entry paths.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false }
  },
  {
    name: 'pg_verify',
    description: 'Run Portfolio Gallery static verification (registry, schema, privacy leaks, XSS, showcase) and return structured JSON with fixHints.',
    inputSchema: {
      type: 'object',
      properties: {
        themeId: { type: 'string', description: 'Optional specific theme ID to verify.' }
      },
      additionalProperties: false
    }
  },
  {
    name: 'pg_showcase_add',
    description: 'Safely validate and add a live portfolio link entry to showcase.json (Community Showcase). Never commits personal data/portfolio.json.',
    inputSchema: {
      type: 'object',
      required: ['author', 'title', 'theme', 'url', 'summary'],
      properties: {
        author: { type: 'string', description: 'GitHub username of the portfolio owner.' },
        title: { type: 'string', description: 'Concise portfolio title.' },
        theme: { type: 'string', description: 'Live theme ID from registry.json (e.g. tree-3d).' },
        url: { type: 'string', description: 'Public https:// URL of the live portfolio.' },
        summary: { type: 'string', description: 'Short one-line summary.' },
        date: { type: 'string', description: 'Optional YYYY-MM-DD date (defaults to today).' },
        role: { type: 'string', description: 'Optional role badge.' },
        tags: { type: 'string', description: 'Optional comma-separated tags.' },
        dryRun: { type: 'boolean', description: 'Validate without writing to showcase.json.' }
      },
      additionalProperties: false
    }
  },
  {
    name: 'pg_scaffold_theme',
    description: 'Scaffold a new contract-compliant Zero-Build 3D theme at themes/<id>/index.html.',
    inputSchema: {
      type: 'object',
      required: ['id', 'title'],
      properties: {
        id: { type: 'string', description: 'kebab-case theme ID (e.g. space-station).' },
        title: { type: 'string', description: 'Short theme title.' },
        subtitle: { type: 'string', description: 'Growth-focused subtitle.' },
        icon: { type: 'string', description: 'Emoji icon.' },
        register: { type: 'boolean', description: 'Also register as live in registry.json.' }
      },
      additionalProperties: false
    }
  },
  {
    name: 'pg_export_standalone',
    description: 'Export a theme + portfolio.json into a single zero-build standalone HTML file ready for GitHub Pages.',
    inputSchema: {
      type: 'object',
      required: ['themeId'],
      properties: {
        themeId: { type: 'string', description: 'Live theme ID (e.g. tree-3d).' },
        data: { type: 'string', description: 'Relative path to portfolio JSON (default: data/portfolio.json).' },
        out: { type: 'string', description: 'Output HTML path (default: dist/<themeId>.html).' }
      },
      additionalProperties: false
    }
  },
  {
    name: 'pg_fetch_github',
    description: 'Fetch a GitHub user (and optional orgs) repositories into portfolio.json with automatic private-repo anonymization.',
    inputSchema: {
      type: 'object',
      required: ['user'],
      properties: {
        user: { type: 'string', description: 'GitHub username.' },
        orgs: { type: 'string', description: 'Optional comma-separated organization names.' },
        out: { type: 'string', description: 'Output path (default: data/portfolio.json).' }
      },
      additionalProperties: false
    }
  },
  {
    name: 'pg_add_item',
    description: 'Add an online creation (YouTube video, AI artifact, image, audio, article, prompt, or agent) to a portfolio JSON file with automatic YouTube thumbnail & OpenGraph extraction.',
    inputSchema: {
      type: 'object',
      required: ['url'],
      properties: {
        url: { type: 'string', description: 'Public https:// URL of the creation.' },
        group: { type: 'string', description: 'Category/owner group name (e.g. "AI 영상 · YouTube").' },
        name: { type: 'string', description: 'Optional display title (auto-fetched if omitted).' },
        kind: { type: 'string', description: 'Content kind: code, video, artifact, image, audio, article, prompt, or agent.' },
        description: { type: 'string', description: 'Optional short summary.' },
        thumbnail: { type: 'string', description: 'Optional https:// thumbnail image URL.' },
        tools: { type: 'string', description: 'Optional comma-separated AI tools/models (e.g. "Gemini,Veo,Suno").' },
        data: { type: 'string', description: 'Target portfolio JSON path (default: data/my-portfolio.json).' },
        noFetch: { type: 'boolean', description: 'Skip remote OpenGraph fetch.' }
      },
      additionalProperties: false
    }
  },
  {
    name: 'pg_sync_sources',
    description: 'Sync multiple sources (GitHub, YouTube RSS, Blog RSS, and Custom AI artifacts) from a sources config JSON into a unified portfolio JSON.',
    inputSchema: {
      type: 'object',
      properties: {
        config: { type: 'string', description: 'Path to sources config JSON (default: data/sources.example.json).' },
        out: { type: 'string', description: 'Output portfolio JSON path (default: dist/portfolio.json).' },
        skipNetwork: { type: 'boolean', description: 'Skip remote network sources and merge only custom items.' }
      },
      additionalProperties: false
    }
  }
];

function assertSafeWorkspacePath(raw, fieldName, { disallowOfficialDemo = false } = {}) {
  if (raw === undefined || raw === null || raw === '') return '';
  const p = String(raw).trim();
  if (!p) return '';
  if (path.isAbsolute(p) || /^[a-zA-Z]:/.test(p) || p.includes('\0')) {
    throw new Error(`Invalid ${fieldName}: absolute paths are not allowed (must stay inside workspace).`);
  }
  const resolved = path.resolve(ROOT, p);
  const rel = path.relative(ROOT, resolved);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`Invalid ${fieldName}: path escapes repository workspace.`);
  }
  const normalized = rel.replace(/\\/g, '/').toLowerCase();
  if (disallowOfficialDemo && normalized === 'data/portfolio.json') {
    throw new Error(`Invalid ${fieldName}: overwriting official demo data/portfolio.json is blocked; use a personal path like data/my-portfolio.json or dist/portfolio.json.`);
  }
  return rel.replace(/\\/g, '/');
}

function runPg(args) {
  const r = spawnSync(process.execPath, [PG_CLI, ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: 30000
  });
  return {
    ok: r.status === 0,
    stdout: (r.stdout || '').trim(),
    stderr: (r.stderr || '').trim()
  };
}

function handleToolCall(name, args = {}) {
  if (name === 'pg_list_themes') {
    const reg = JSON.parse(fs.readFileSync(path.join(ROOT, 'registry.json'), 'utf8'));
    const live = (reg.themes || []).filter(t => t.status === 'live').map(t => ({
      id: t.id, title: t.title, title_en: t.title_en, category: t.category, entry: t.entry
    }));
    return { content: [{ type: 'text', text: JSON.stringify({ ok: true, count: live.length, themes: live }, null, 2) }] };
  }

  if (name === 'pg_verify') {
    const cliArgs = ['verify', '--json'];
    if (args.themeId) cliArgs.splice(1, 0, String(args.themeId));
    const res = runPg(cliArgs);
    return {
      isError: !res.ok,
      content: [{ type: 'text', text: res.stdout || res.stderr || '{"ok":false}' }]
    };
  }

  if (name === 'pg_showcase_add') {
    const cliArgs = [
      'showcase', 'add',
      '--author', String(args.author || ''),
      '--title', String(args.title || ''),
      '--theme', String(args.theme || ''),
      '--url', String(args.url || ''),
      '--summary', String(args.summary || ''),
      '--json'
    ];
    if (args.date) cliArgs.push('--date', String(args.date));
    if (args.role) cliArgs.push('--role', String(args.role));
    if (args.tags) cliArgs.push('--tags', String(args.tags));
    if (args.dryRun) cliArgs.push('--dry-run');
    const res = runPg(cliArgs);
    return {
      isError: !res.ok,
      content: [{ type: 'text', text: res.stdout || res.stderr || '{"ok":false}' }]
    };
  }

  if (name === 'pg_scaffold_theme') {
    const cliArgs = ['scaffold', String(args.id || ''), '--title', String(args.title || ''), '--json'];
    if (args.subtitle) cliArgs.push('--subtitle', String(args.subtitle));
    if (args.icon) cliArgs.push('--icon', String(args.icon));
    if (args.register) cliArgs.push('--register');
    const res = runPg(cliArgs);
    return {
      isError: !res.ok,
      content: [{ type: 'text', text: res.stdout || res.stderr || '{"ok":false}' }]
    };
  }

  if (name === 'pg_export_standalone') {
    try {
      const cliArgs = ['export', String(args.themeId || '')];
      const safeData = assertSafeWorkspacePath(args.data, 'data');
      const safeOut = assertSafeWorkspacePath(args.out, 'out');
      if (safeData) cliArgs.push('--data', safeData);
      if (safeOut) cliArgs.push('--out', safeOut);
      const res = runPg(cliArgs);
      return {
        isError: !res.ok,
        content: [{ type: 'text', text: res.stdout || res.stderr }]
      };
    } catch (err) {
      return { isError: true, content: [{ type: 'text', text: JSON.stringify({ ok: false, error: err.message }) }] };
    }
  }

  if (name === 'pg_fetch_github') {
    try {
      const cliArgs = ['fetch', '--user', String(args.user || '')];
      if (args.orgs) cliArgs.push('--orgs', String(args.orgs));
      const safeOut = assertSafeWorkspacePath(args.out, 'out');
      if (safeOut) cliArgs.push('--out', safeOut);
      const res = runPg(cliArgs);
      return {
        isError: !res.ok,
        content: [{ type: 'text', text: res.stdout || res.stderr }]
      };
    } catch (err) {
      return { isError: true, content: [{ type: 'text', text: JSON.stringify({ ok: false, error: err.message }) }] };
    }
  }

  if (name === 'pg_add_item') {
    try {
      const cliArgs = ['add-item', '--url', String(args.url || ''), '--json'];
      if (args.group) cliArgs.push('--group', String(args.group));
      if (args.name) cliArgs.push('--name', String(args.name));
      if (args.kind) cliArgs.push('--kind', String(args.kind));
      if (args.description) cliArgs.push('--description', String(args.description));
      if (args.thumbnail) cliArgs.push('--thumbnail', String(args.thumbnail));
      if (args.tools) cliArgs.push('--tools', String(args.tools));
      const safeData = assertSafeWorkspacePath(args.data, 'data', { disallowOfficialDemo: true });
      if (safeData) cliArgs.push('--data', safeData);
      if (args.noFetch) cliArgs.push('--no-fetch');
      const res = runPg(cliArgs);
      return {
        isError: !res.ok,
        content: [{ type: 'text', text: res.stdout || res.stderr || '{"ok":false}' }]
      };
    } catch (err) {
      return { isError: true, content: [{ type: 'text', text: JSON.stringify({ ok: false, error: err.message }) }] };
    }
  }

  if (name === 'pg_sync_sources') {
    try {
      const cliArgs = ['sync', '--json'];
      const safeConfig = assertSafeWorkspacePath(args.config, 'config');
      const safeOut = assertSafeWorkspacePath(args.out, 'out', { disallowOfficialDemo: true });
      if (safeConfig) cliArgs.push('--config', safeConfig);
      if (safeOut) cliArgs.push('--out', safeOut);
      if (args.skipNetwork) cliArgs.push('--skip-network');
      const res = runPg(cliArgs);
      return {
        isError: !res.ok,
        content: [{ type: 'text', text: res.stdout || res.stderr || '{"ok":false}' }]
      };
    } catch (err) {
      return { isError: true, content: [{ type: 'text', text: JSON.stringify({ ok: false, error: err.message }) }] };
    }
  }

  return {
    isError: true,
    content: [{ type: 'text', text: `Unknown tool: ${name}` }]
  };
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', line => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    return;
  }

  const { id, method, params } = req;
  if (method === 'initialize') {
    send({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO
      }
    });
  } else if (method === 'notifications/initialized') {
    // No response required for notifications
  } else if (method === 'tools/list') {
    send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
  } else if (method === 'tools/call') {
    const result = handleToolCall(params?.name, params?.arguments);
    send({ jsonrpc: '2.0', id, result });
  } else if (id !== undefined) {
    send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
  }
});
