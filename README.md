<p align="right"><strong>English</strong> · <a href="./README.ko.md">한국어</a></p>

# Portfolio Gallery `v1.0.0`

[![Portfolio Gallery v1.0 — 10 Interactive 3D GitHub Portfolio Worlds](./assets/og-banner.png)](https://redsunjin.github.io/portfolio-gallery/?lang=en)

> **Turn your GitHub work into interactive 3D visual portfolios — built for humans and coding agents.**  
> An agent-native, zero-build open-source gallery that transforms a single `portfolio.json` into 10 interactive 3D visual worlds, hosted free on GitHub Pages. · [Changelog](./CHANGELOG.md) · [Roadmap](./ROADMAP.md)

Instead of listing a handful of links on a static resume, **Portfolio Gallery** lets developers and students showcase the true density of their learning and making as living 3D spaces.  
Inspired by [HKUDS/Game-Anything](https://github.com/HKUDS/Game-Anything)'s **Registry Hub + Agent Creation Skill + Verification & Single-File Export Harness** architecture.

- **🌐 Live Official Gallery & Instant Preview (GitHub Pages)**: **https://redsunjin.github.io/portfolio-gallery/**  
  Enter any GitHub username at the top to preview public repos across all 10 3D themes immediately — no login or backend required. Built-in **English / Korean (`KO/EN`)** switcher and browser auto-translate friendly.
- **🤖 Agent-Native Entrypoints**: Coding agents can read [AGENTS.md](./AGENTS.md), [llms.txt](./llms.txt), and [SKILL.md](./integrations/skills/portfolio-gallery/SKILL.md) to craft, verify, and export new themes.

---

## 3D Theme Catalog (10 Live Themes)

All themes are **zero-build single-file HTML** powered by Three.js ESM CDN, supporting `?user=<github-id>`, `?data=<url>`, standalone `#portfolio-data` export, and `KO / EN` UI switching.

| ID | Theme | Status | Description |
| :--- | :--- | :---: | :--- |
| `tree-3d` | **Gru** *(Tree of Making)* | **Live** | Interactive 3D tree where orgs form branches, repos become leaves, and releases bloom as glowing fruits |
| `forest-2d` | **Forest** *(3D Diorama)* | **Live** | Sculpted 3D trees per org across a meadow island with a winding creek and day/sunset/firefly night moods |
| `constellation` | **Constellation** *(3D Observatory)* | **Live** | 3D star clusters, MST constellation lines, ringed release planets & rotating brass armillary rings |
| `bookshelf` | **Bookshelf** *(3D Library)* | **Live** | Tactile 3D oak shelves with pull-out hardcover books, canvas spine titles & brass sconce lamps |
| `skyline` | **Skyline** *(3D City)* | **Live** | Growing 3D skyscrapers with lit repo windows and rotating rooftop observatory beacons |
| `voyage` | **Voyage** *(3D Ocean)* | **Live** | Animated 3D ocean archipelago where sailboats orbit islands and releases shine as lighthouses |
| `museum` | **Museum** *(3D Gallery)* | **Live** | White-cube 3D exhibition hall with procedural modernist framed artworks & glass-vitrine sculptures |
| `railway` | **Railway** *(3D Diorama)* | **Live** | Tabletop 3D railway loop where repo train cars and golden locomotives glide past org stations |
| `terrarium` | **Terrarium** *(3D Botanical)* | **Live** | Brass-framed geodesic glass dome filled with 3D succulents, amethyst crystals & blooming flowers |
| `vinyl-shop` | **Vinyl Shop** *(3D Music)* | **Live** | Indie 3D record store with a spinning Hi-Fi turntable, pull-up LP album jackets & gold editions |

---

## Operating Principles & Repository Boundaries

- **Zero-Cost Self-Hosted**: No central server or database is operated. Every user hosts their portfolio on their own GitHub account and free **GitHub Pages**.
- **Data vs. Theme Separation**:
  - **Personal data (`data/portfolio.json`)**: Keep strictly in **your own personal repository** — never commit or PR personal data to the upstream repo (`redsunjin/portfolio-gallery`).
  - **What to PR to this upstream open-source repo**:
    1. New shared themes (`themes/<id>/index.html` + `registry.json`)
    2. Your live portfolio site link in [`showcase.json`](./showcase.json)
    3. Bug fixes and feature improvements

---

## 3 Ways to Start Your Own Portfolio (Zero Dependencies · Node.js 18+)

| Method | Best For | How It Works |
| :--- | :--- | :--- |
| **1. `Use this template` *(Recommended)*** | Clean start with zero prior commit history | Click **Use this template** on GitHub → replace `data/portfolio.json` → enable GitHub Pages |
| **2. `Fork` (+ `Sync fork`)** | Receiving new community 3D themes automatically | Click **Fork** → collect your `data/portfolio.json` → use **Sync fork** whenever new themes ship |
| **3. `Clone` + Single-HTML `export`** | Embedding 1 HTML file into an existing blog/profile repo | Run `node scripts/pg.mjs export <theme-id> --out dist/index.html` and upload that single file |

### Quick CLI Steps (Local or Personal Repo)
```bash
# 1) Fetch your public GitHub repositories into data/portfolio.json
node scripts/pg.mjs fetch --user <your-id>

# (Optional) Include organizations and anonymized private repositories:
GITHUB_TOKEN=<your-token> node scripts/pg.mjs fetch --user <your-id> --orgs org1,org2

# 2) Validate registry, schema, privacy, XSS safety & showcase.json
node scripts/pg.mjs verify

# 3) (Optional) Bundle any theme + your data into a single standalone HTML file
node scripts/pg.mjs export tree-3d --out dist/index.html
```
> **Privacy-First**: Private repositories are stripped of names, descriptions, and URLs and rendered strictly as anonymous visual elements so you can safely show the true volume of your work.

### 🌍 Community Showcase & Discussions
- **Showcase your site**: Click **"+ Submit Portfolio (PR)"** in the hub (or edit [`showcase.json`](./showcase.json) with `author`, `title`, `theme`, `url`, `summary`, `date`) and open a PR — see [GOVERNANCE.md](./GOVERNANCE.md) for our transparent approval rules.
- **Questions & Theme Ideas**: Join us on [GitHub Discussions](https://github.com/redsunjin/portfolio-gallery/discussions) or open a [GitHub Issue](https://github.com/redsunjin/portfolio-gallery/issues).

---

## Using with AI Coding Agents (Antigravity · Claude Code · Codex · Cursor)

This repo is designed as an **Agent-Native 5-Layer Architecture**:
1. **Multi-Agent Entrypoints**: [AGENTS.md](./AGENTS.md), [CLAUDE.md](./CLAUDE.md), [llms.txt](./llms.txt), [llms-full.txt](./llms-full.txt), and [SKILL.md](./integrations/skills/portfolio-gallery/SKILL.md)
2. **Safe-Write & Scaffolding CLI**: `pg showcase add` (safe `showcase.json` registration) & `pg scaffold <id>` (6-contract-compliant 3D starter)
3. **Self-Healing Static Verify**: `node scripts/pg.mjs verify --json` returns structured `fixHint` instructions for autonomous AI retry loops
4. **Dynamic Runtime & Privacy Canary QA**: `node scripts/pg.mjs verify [theme-id] --runtime [--snapshot]` runs headless Chromium checks and verifies zero DOM leaks for synthetic private repos
5. **Zero-Dep Local MCP Server**: `node scripts/pg.mjs mcp` (`scripts/pg-mcp.mjs`) exposes 6 tools (`pg_list_themes`, `pg_verify`, `pg_showcase_add`, `pg_scaffold_theme`, `pg_export_standalone`, `pg_fetch_github`) for Claude Desktop, Cursor, and Antigravity

**Example prompts to try with your coding agent:**
- *"Read `AGENTS.md` and `SKILL.md` in this repo, scaffold a new 3D underwater reef theme with `pg scaffold`, and verify it with `pg verify --json`."*
- *"Register my deployed GitHub Pages URL in `showcase.json` using `pg showcase add` and verify with `pg verify --json`."*

---

## Security, Privacy & License

- **100% Static / Zero Server**: Runs entirely on GitHub Pages with no backend database or tracking scripts.
- **XSS & URL Safety**: All dynamic strings are sanitized via `escapeHtml()` and external links enforce `http(s)://` + `rel="noopener noreferrer"` (verified automatically by `pg verify`).
- **License & Assets**: Pure HTML/CSS/JS, procedural Canvas/3D geometry, and Three.js (MIT). Released under the **MIT License**.

---

## Contributing

New single-file themes (`themes/<id>/index.html`) and community showcase links (`showcase.json`) are always welcome! See [CONTRIBUTING.md](./CONTRIBUTING.md) and [GOVERNANCE.md](./GOVERNANCE.md) for details.
