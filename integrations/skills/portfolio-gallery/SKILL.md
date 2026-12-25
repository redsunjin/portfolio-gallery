---
name: portfolio-gallery
description: >
  Agent-native skill for creating, verifying, and exporting interactive 3D GitHub portfolio themes
  in Portfolio Gallery, generating a user's personal portfolio.json safely, or registering a live
  portfolio link in showcase.json. Use when a user asks to build their portfolio, create a new
  visual theme, customize an existing theme, or submit their site to the Community Showcase.
---

# Portfolio Gallery — Agent Creation Skill

Turn any developer's or student's GitHub work (`data/portfolio.json`) into an interactive, zero-build 3D web showcase.

## Agent Behavioral Contracts (By User Intent)

Follow the exact boundary matching what the user asks for:

1. **Intent A — "Make my portfolio" (*내 포트폴리오 만들어줘*)**:
   - **Never PR personal `data/portfolio.json` to the upstream repo (`redsunjin/portfolio-gallery`).**
   - Generate `data/portfolio.json` strictly inside the **user's own repo or local workspace** (via `node scripts/pg.mjs fetch --user <id>` or manual curation).
   - Ensure every `private: true` entry has **no `url` and no `description`**, then run `node scripts/pg.mjs verify` to prove zero privacy leaks.
   - Recommend deploying via **Use this template (Recommended)**, **Fork (+ Sync fork)**, or **Clone + `pg export` (single HTML)**.
2. **Intent B — "Build and share a new theme" (*새 테마 만들어서 공유해줘*)**:
   - Create a self-contained Zero-Build HTML at `themes/<id>/index.html` supporting `?user=`, `?data=`, and `#portfolio-data` (keeping the exact `<script type="module">` tag).
   - Register it in `registry.json` (`status: "live"`, `entry`, `preview`).
   - Run `node scripts/pg.mjs verify` and open an upstream PR.
3. **Intent C — "List my portfolio in the community" (*내 포트폴리오를 커뮤니티에 올려줘*)**:
   - **Never include personal data files** (`data/portfolio.json`) in the PR (automatically blocked by CI Personal-Data Guard).
   - Use `node scripts/pg.mjs showcase add --author <id> --title "<Title>" --theme <theme-id> --url "https://<url>" --summary "<Summary>"` to safely append 1 link entry to `showcase.json`, then run `node scripts/pg.mjs verify --json` and guide the user to open a PR modifying **only** `showcase.json`.

## Core Design Rules (Themes)

1. **Single-File Zero-Build (`themes/<id>/index.html`)**:
   - No bundler or `npm install`; use native Web APIs or ESM CDN (`<script type="importmap">` + Three.js).
   - Keep an exact `<script type="module">` tag so `pg export` can inject `#portfolio-data`.
2. **3-Way Data Loading Contract (`schema/portfolio.schema.json`)**:
   - `?user=<github-id>`: Fetch public repos from GitHub REST API (`sessionStorage` cache `pg_gh_user_<lower>`), group by `language || 'General'`, map `homepage` URLs to `releases`, preserve `?user=` & `?lang=` on `← 갤러리`.
   - `#portfolio-data`: Embedded `<script id="portfolio-data" type="application/json">` for standalone exports.
   - `params.get('data') || '../../data/portfolio.json'`: Default external JSON fetch.
3. **Privacy-First Anonymity & XSS Safety**:
   - Never expose URLs or descriptions when `repo.private === true`. Still render private entries visually so the viewer feels the true density of effort.
   - Always sanitize dynamic strings interpolated into `innerHTML` with `escapeHtml()`, and validate external links start with `https://` or `http://` with `rel="noopener noreferrer"`.
4. **3D Selection Highlight Rendering (Solve WebGL 1px Line Limit)**:
   - On Windows WebGL, `THREE.LineLoop` / `LineBasicMaterial` is locked to 1px width and becomes nearly invisible at normal zoom distances.
   - Use a **Hollow 3D Ribbon Outline Mesh** (`BufferGeometry` forming a silhouette ring + `MeshBasicMaterial({ side: THREE.DoubleSide })`) so selection outlines stay bold, crisp, and Z-fighting-free from every angle and distance (see `createLeafGeometry()` in `themes/tree-3d/index.html`).
5. **Natural-Color Selection Contrast (Never Distort Subject Color)**:
   - Keep selected subjects in their **natural original color (`emissiveIntensity = 0`)**, and apply vivid gold **exclusively to the thick ribbon outline** (Day `#ffd43b` / Night `#ffe066`).
   - Dim non-selected items (`#b8c4b6`, `opacity: 0.12`) and decorative background elements (`opacity: 0.08`) for instant visual separation.
6. **Copy & Naming Tone**:
   - Avoid boastful labels (e.g., *"거목"*). Prefer a **humble, crisp one-word title** (e.g., `그루`, `숲`, `별자리`, `서재`) paired with a **growth-focused subtitle** (e.g., `배움과 작업의 나무`).
7. **Future Extensibility (`ROADMAP.md` Alignment)**:
   - Keep compatibility with Phase 2 multi-tree (`trees[]`), growth stages (`seedling → sapling → tree`), and non-developer records (`art`, `writing`, `photo`, `making`).

## Verification & Export Workflow

```bash
node scripts/pg.mjs verify
node scripts/pg.mjs export <theme-id> --out dist/<theme-id>.html
```
