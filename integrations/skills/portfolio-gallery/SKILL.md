---
name: portfolio-gallery
description: >
  Agent-native skill for creating, verifying, and exporting interactive GitHub portfolio themes
  in Portfolio Gallery (inspired by HKUDS/Game-Anything). Use when a user asks to create a new
  visual portfolio theme from their GitHub repositories or README, customize an existing theme,
  or export a standalone GitHub Pages HTML file.
---

# Portfolio Gallery — Agent Creation Skill

Turn any developer's GitHub work (`data/portfolio.json`) into an interactive, zero-build web showcase.

## Creation Modes

Choose the mode that matches the user's request:
- **Native Mode (default)**: User gives a brief metaphor (e.g., *"내 GitHub을 별자리로 만들어줘"*, *"서재 테마 만들어줘"*). Design the visual metaphor, build `themes/<id>/index.html`, register it in `registry.json`, verify, and share a live preview.
- **Guided Mode**: User wants to review concepts first. Propose 2–3 visual metaphors + interaction mappings (owner → ?, repo → ?, release → ?) before writing code.

## Core Design Rules

1. **Single-File Zero-Build Theme**:
   - Place the theme at `themes/<id>/index.html`.
   - No bundler or `npm install` required; use native Web APIs or ESM CDN (`importmap`).
2. **Standard Data Contract (`schema/portfolio.schema.json`)**:
   - Load data via `new URLSearchParams(location.search).get('data') || '../../data/portfolio.json'`.
   - Also support an embedded `<script id="portfolio-data" type="application/json">` fallback so `pg export` can bundle the theme + data into one standalone HTML file for GitHub Pages.
3. **Privacy-First Anonymity**:
   - Never expose URLs or descriptions for entries where `repo.private === true`.
   - Still render them visually so the viewer feels the true density of the creator's effort.
4. **Humble, Clear Visual Communication**:
   - Avoid boastful copy; focus on learning, crafting, and steady accumulation.
   - Always include search/filter, hover tooltip, click inspector, and a `← 갤러리` back link.

## Verification & Export Workflow

After creating or editing a theme, always run:

```bash
node scripts/pg.mjs verify <theme-id>
```

To package a theme + user's `data/portfolio.json` into a single deployable HTML file (for GitHub Pages `docs/`):

```bash
node scripts/pg.mjs export <theme-id> --out dist/<theme-id>.html
```
