# AGENTS.md — Portfolio Gallery Agent Guide

This repository is an **Agent-Native, Zero-Build Open-Source Portfolio Gallery**.
Any coding agent (Antigravity, Claude Code, Codex, Cursor, Windsurf, Copilot, etc.) can read this file to understand the exact repository contracts and build new themes or register user portfolios without breaking verification.

---

## 1. Repository Map

| Path | Purpose |
| :--- | :--- |
| `index.html` | Main Hub (Theme Gallery + Live GitHub `?user=` preview + Community Showcase + JSON submission helper) |
| `registry.json` | Machine-readable catalog of all themes (`status: "live" \| "planned" \| "idea"`) |
| `showcase.json` | Machine-readable catalog of community portfolios built with Portfolio Gallery (`author`, `title`, `theme`, `url`, `summary`, `date`) |
| `data/portfolio.json` | Default official demo dataset (neutral sample — never commit personal private data here) |
| `data/portfolio.example.json` | Minimal starter dataset for students/beginners |
| `schema/portfolio.schema.json` | JSON Schema shared by all themes |
| `themes/<id>/index.html` | Self-contained, zero-build single-file 3D themes (`tree-3d`, `forest-2d`, `constellation`, `bookshelf`, `skyline`, `voyage`, `museum`, `railway`, `terrarium`, `vinyl-shop`) |
| `scripts/pg.mjs` | Zero-dependency CLI (`verify`, `export`, `fetch`) |
| `scripts/fetch-github.mjs` | GitHub API snapshot fetcher with automatic private-repo anonymization |
| `integrations/skills/portfolio-gallery/SKILL.md` | Agent Skill specification for creating/verifying themes |
| `ROADMAP.md` | Multi-tree (`trees[]`), growth stages (`seedling → sapling → tree`), and non-developer archive roadmap |

---

## 2. Hard Contracts (Enforced by `node scripts/pg.mjs verify`)

When creating or editing any theme at `themes/<id>/index.html`, you **MUST** satisfy all 6 rules:

1. **Single-File Zero-Build**: Everything lives in `themes/<id>/index.html`. No npm build step. External libraries (e.g. Three.js) must be loaded via `<script type="importmap">` + ESM CDN.
2. **Exact `<script type="module">` Tag**: `scripts/pg.mjs export` injects `#portfolio-data` right before `<script type="module">`. Keep that exact tag string.
3. **3-Way Data Loading Priority**:
   - `?user=<github-id>`: Fetch public repos from GitHub REST API (cache in `sessionStorage` key `pg_gh_user_<lower>`, group by `language || 'General'`, map `homepage` URLs to `releases`, preserve `?user=` on `← 갤러리` back link).
   - `#portfolio-data` (`<script id="portfolio-data" type="application/json">`): Used when exported as a standalone HTML file.
   - `params.get('data') || '../../data/portfolio.json'`: Default JSON fetch.
4. **Privacy-First Anonymity**:
   - Whenever `repo.private === true`, **NEVER** render or expose `repo.url` or `repo.description`.
   - Still render the visual node (leaf, star, book, window, etc.) anonymously so the viewer feels the creator's true volume of effort.
5. **Security & XSS Safety**:
   - Always sanitize dynamic strings interpolated into `innerHTML` using `escapeHtml()`.
   - Only render external links whose URL starts with `https://` or `http://` (prevent `javascript:` injection) and always set `rel="noopener noreferrer"`.
   - Zero backend servers or tracking scripts: everything runs statically on GitHub Pages.
6. **Visual & UX Quality Baseline (`그루` Standard)**:
   - Prefer rich 3D Three.js (`PCFSoftShadowMap`, `ACESFilmicToneMapping`, `OrbitControls`, smooth `flyTo` camera transitions, ambient particles, lighting/mood presets).
   - For 3D selection outlines, use a **Hollow 3D Ribbon Outline Mesh** (`BufferGeometry` + `MeshBasicMaterial({ side: THREE.DoubleSide })`) instead of 1px `LineLoop`, keep selected subject colors natural (`emissiveIntensity = 0`), highlight only the gold ribbon (Day `#ffd43b` / Night `#ffe066`), and dim non-selected items (`#b8c4b6`, `opacity: 0.12`).
   - Always include: `← 갤러리` back link, search box, owner quick-jump chips, hover tooltip, click inspector drawer, and responsive mobile framing.

---

## 3. Common Agent Workflows

> **Git Rule**: Never push directly to `main`. Always create a feature/fix branch, commit your changes, open a Pull Request, verify all checks (`node scripts/pg.mjs verify` & `Community Gate`), and merge via PR.

### A. Build a New Theme
1. Read `integrations/skills/portfolio-gallery/SKILL.md` and `themes/tree-3d/index.html` as reference.
2. Scaffold a contract-compliant Zero-Build 3D starter:
   ```bash
   node scripts/pg.mjs scaffold <new-id> --title "<Title>" --subtitle "<Subtitle>" --register --json
   ```
3. Customize the 3D scene in `themes/<new-id>/index.html`.
4. Run static + dynamic verification:
   ```bash
   node scripts/pg.mjs verify <new-id> --json
   node scripts/pg.mjs verify <new-id> --runtime --snapshot
   ```
5. Test standalone export: `node scripts/pg.mjs export <new-id> --out dist/<new-id>-standalone.html`.

### B. Generate a User's Portfolio & Export
```bash
node scripts/pg.mjs fetch --user <github-id>
# With organizations & anonymized private repos:
# GITHUB_TOKEN=<token> node scripts/pg.mjs fetch --user <github-id> --orgs org1,org2
node scripts/pg.mjs verify
node scripts/pg.mjs export tree-3d --out dist/index.html
```

### C. Register a Portfolio in the Community Showcase
Never PR personal `data/portfolio.json` upstream (blocked automatically by CI Personal-Data Guard). Append ONLY 1 link entry to `showcase.json` using the safe CLI helper:
```bash
node scripts/pg.mjs showcase add --author <github-id> --title "<Title>" --theme <theme-id> --url "https://<url>" --summary "<Summary>"
node scripts/pg.mjs verify --json
```
Then open a PR modifying **only** `showcase.json`.
