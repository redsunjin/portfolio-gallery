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

## 5-Minute Quick Start (Zero Dependencies · Node.js 18+)

### 1. Try Instantly in Your Browser (No Setup)
Open **https://redsunjin.github.io/portfolio-gallery/** and enter your GitHub username in **"Try Live with GitHub ID"**. Your public repos are grouped by language across all 10 3D themes, and any repo with a `Homepage` URL automatically appears as a featured release!

### 2. Fork & Collect Your GitHub Snapshot
```bash
# 1) Fork this repo and clone your fork
git clone https://github.com/<your-id>/portfolio-gallery.git
cd portfolio-gallery

# 2) Fetch your public GitHub repositories into data/portfolio.json
node scripts/pg.mjs fetch --user <your-id>

# (Optional) Include organizations and anonymized private repositories:
GITHUB_TOKEN=<your-token> node scripts/pg.mjs fetch --user <your-id> --orgs org1,org2
```
> **Privacy-First**: Private repositories are stripped of names, descriptions, and URLs and rendered strictly as anonymous visual elements so you can safely show the true volume of your work.

### 3. Verify & Publish Free on GitHub Pages
```bash
# Validate registry, schema, privacy, XSS safety & community showcase
node scripts/pg.mjs verify

# (Optional) Bundle any theme + your data into a single standalone HTML file
node scripts/pg.mjs export tree-3d --out dist/index.html
```
Push to your fork and enable **Settings → Pages → Branch: `main` / `/ (root)`** to publish your own live gallery.

### 4. 🌍 Showcase Your Portfolio in the Community
Click **"+ Submit Portfolio"** in the hub to generate your `community.json` entry and open a Pull Request to be featured alongside other makers!

---

## Using with AI Coding Agents (Antigravity · Claude Code · Codex · Cursor)

This repo provides three machine-friendly entrypoints:
1. **[AGENTS.md](./AGENTS.md)** — Repository map, 6 hard contracts (including 3D Ribbon Outline & XSS rules), and workflows
2. **[integrations/skills/portfolio-gallery/SKILL.md](./integrations/skills/portfolio-gallery/SKILL.md)** — Theme creation & showcase registration skill
3. **[llms.txt](./llms.txt)** — Compact LLM index

**Example prompts to try with your coding agent:**
- *"Read `AGENTS.md` and `SKILL.md` in this repo, then build a new 3D underwater reef theme and verify it with `pg verify`."*
- *"Add my deployed GitHub Pages portfolio URL to `community.json` and run `node scripts/pg.mjs verify`."*

---

## Security, Privacy & License

- **100% Static / Zero Server**: Runs entirely on GitHub Pages with no backend database or tracking scripts.
- **XSS & URL Safety**: All dynamic strings are sanitized via `escapeHtml()` and external links enforce `http(s)://` + `rel="noopener noreferrer"` (verified automatically by `pg verify`).
- **License & Assets**: Pure HTML/CSS/JS, procedural Canvas/3D geometry, and Three.js (MIT). Released under the **MIT License**.

---

## Contributing

New single-file themes (`themes/<id>/index.html`) and community showcase entries (`community.json`) are always welcome! See [CONTRIBUTING.md](./CONTRIBUTING.md) for details.
