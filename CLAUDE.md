# CLAUDE.md — Portfolio Gallery Agent Entrypoint

This repository is an **Agent-Native, Zero-Build Open-Source 3D Portfolio Gallery**.
Before making any changes, read [AGENTS.md](./AGENTS.md) and [llms.txt](./llms.txt) for the full contracts.

## Hard Boundaries (Never Violate)
1. **Never push directly to `main`**: Always use a feature/fix branch and open a Pull Request.
2. **Never PR personal `data/portfolio.json` upstream**: Personal data stays in the user's own repo/fork. Upstream PRs are strictly for shared themes (`themes/<id>`), community showcase links (`showcase.json` ONLY), or core fixes.
3. **Privacy-First**: Never expose `url` or `description` when `repo.private === true`.
4. **Zero-Build**: No `npm install` or bundler required in the repository root.

## Essential Commands (AI Self-Healing Loop)
- Verify everything (machine-readable JSON with `fixHint`): `node scripts/pg.mjs verify --json`
- Register a community showcase link safely: `node scripts/pg.mjs showcase add --author <id> --title "<Title>" --theme <id> --url "https://<url>" --summary "<Summary>" --json`
- Scaffold a new contract-compliant 3D theme: `node scripts/pg.mjs scaffold <id> --title "<Title>" --register --json`
- Run dynamic browser + privacy canary verification: `node scripts/pg.mjs verify <id> --runtime --json`
- Start local Zero-Dep MCP server: `node scripts/pg.mjs mcp`
