---
name: portfolio-gallery
description: >
  Agent-native skill for creating, verifying, and exporting interactive 3D GitHub portfolio themes
  in Portfolio Gallery, or registering a user's showcase in community.json. Use when a user asks to
  create a new visual portfolio theme (e.g., building, ship, garden, museum), customize an existing
  theme, fetch their GitHub portfolio data, or export a standalone GitHub Pages HTML file.
---

# Portfolio Gallery — Agent Creation Skill

Turn any developer's or student's GitHub work (`data/portfolio.json`) into an interactive, zero-build 3D web showcase.

## Creation Modes

Choose the mode that matches the user's request:
- **Native Mode (default)**: User gives a brief metaphor (e.g., *"내 GitHub으로 항해하는 배 테마 만들어줘"*, *"도시 빌딩 숲 테마 만들어줘"*). Design the visual metaphor (`owner → ?`, `repo → ?`, `release → ?`), build `themes/<id>/index.html`, register it in `registry.json`, verify, and preview.
- **Guided Mode**: User wants to explore concepts first. Propose 2–3 visual metaphors + interaction mappings before writing code.
- **Showcase Registration Mode**: User wants to publish their portfolio to the Community Showcase. Add an entry to `community.json` and run `node scripts/pg.mjs verify`.

## Core Design Rules

1. **Single-File Zero-Build Theme (`themes/<id>/index.html`)**:
   - No bundler or `npm install`; use native Web APIs or ESM CDN (`<script type="importmap">` + Three.js).
   - Keep an exact `<script type="module">` tag so `pg export` can inject `#portfolio-data`.
2. **3-Way Data Loading Contract (`schema/portfolio.schema.json`)**:
   - `?user=<github-id>`: Fetch public repos from GitHub REST API (`sessionStorage` cache `pg_gh_user_<lower>`), group by `language || 'General'`, map `homepage` URLs to `releases`, and preserve `?user=` on the `← 갤러리` link.
   - `#portfolio-data`: Embedded `<script id="portfolio-data" type="application/json">` for standalone exports.
   - `params.get('data') || '../../data/portfolio.json'`: Default external JSON fetch.
3. **Privacy-First Anonymity & XSS Safety**:
   - Never expose URLs or descriptions when `repo.private === true`. Still render private entries visually (anonymous leaf, star, linen notebook, lit window, etc.) so the viewer sees the true density of effort.
   - Always sanitize dynamic strings interpolated into `innerHTML` with `escapeHtml()`, and validate external links start with `https://` or `http://` with `rel="noopener noreferrer"`.
4. **3D Selection Highlight Rendering (Solve WebGL 1px Line Limit)**:
   - On Windows WebGL, `THREE.LineLoop` / `LineBasicMaterial` is locked to 1px width and becomes nearly invisible at normal zoom distances.
   - Instead of 1px lines, build a **Hollow 3D Ribbon Outline Mesh** (`BufferGeometry` forming a silhouette ring + `MeshBasicMaterial({ side: THREE.DoubleSide })`) so selection outlines stay bold, crisp, and Z-fighting-free from every angle and distance (see `createLeafGeometry()` in `themes/tree-3d/index.html`).
5. **Natural-Color Selection Contrast (Never Distort Subject Color)**:
   - Do **not** wash out selected branches, leaves, or objects with yellow/gold `emissive` tint (which makes green foliage look wilted or brown).
   - Keep selected subjects in their **natural original color (`emissiveIntensity = 0`)**, and apply vivid gold **exclusively to the thick ribbon outline** (Day `#ffd43b` / Night `#ffe066`).
   - Dim non-selected items to a pale muted silhouette (`#b8c4b6`, `opacity: 0.12`) and decorative background elements to `opacity: 0.08` for instant visual separation.
6. **Copy & Naming Tone**:
   - Avoid boastful or exaggerated labels (e.g., *"거목"*).
   - Prefer a **humble, crisp one-word title** (e.g., `그루`, `숲`, `별자리`, `서재`) paired with a **growth-focused subtitle** celebrating steady learning and making (e.g., `배움과 작업의 나무`).
7. **Museum-Grade Visual Polish (`그루` Quality Standard)**:
   - Use rich 3D lighting (`PCFSoftShadowMap`, `ACESFilmicToneMapping`, `FogExp2`), smooth `flyTo` camera flights, ambient particles, and at least 2 lighting/mood presets (e.g., Day / Night).
   - Always include: `← 갤러리` back link, search/filter, owner quick-jump chips, hover tooltip, click inspector, and responsive aspect-ratio camera framing.

## Future Extensibility (`ROADMAP.md` Alignment)

When designing new themes or data adapters, keep compatibility with the planned Phase 2 expansion in `ROADMAP.md`:
- **Multi-Tree (`trees[]`)**: Starting from 1 person's single tree (`그루`) and naturally growing into a family/team forest as small trees (`stage: "seedling" | "sapling" | "tree"`) are planted beside it.
- **Non-Developer Records**: Supporting creative works beyond GitHub repos (`art`, `writing`, `photo`, `making`, learning notes) alongside `source: "github"`.

## Verification & Export Workflow

After creating or editing a theme or `community.json`, always run:

```bash
node scripts/pg.mjs verify
```

To package a theme + `data/portfolio.json` into a single deployable HTML file (for GitHub Pages):

```bash
node scripts/pg.mjs export <theme-id> --out dist/<theme-id>.html
```
