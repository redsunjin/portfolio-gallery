# Community Governance & Safety Policy (커뮤니티 운영·승인 규칙)

**Portfolio Gallery** aims to be a safe, transparent, and low-maintenance open-source community for developers and students.  
모든 등록·수정·숨김·삭제 과정은 **공개 GitHub Pull Request 및 자동 보안 검사**로 투명하게 기록됩니다.

---

## 1. Automated Security Gate (100% 자동 보안 검사)

Every Pull Request that touches `showcase.json` is automatically verified by `.github/workflows/community-gate.yml` (`scripts/check-community-pr.mjs`):

1. **Personal-Data & Strict Scope Guard**:
   - Upstream PRs containing personal `data/portfolio.json` are blocked automatically.
   - Community showcase PRs must modify *only* `showcase.json`; mixing code or theme files requires a separate PR and maintainer review.
2. **Ownership & Anti-Impersonation**: Adding or editing an entry requires the PR author to match `entry.author` (unless sponsored by an existing member or maintainer).
3. **Append-Only Integrity & Uniqueness**: Contributors cannot silently alter or delete another member's entry, submit duplicate URLs, or reference unregistered theme IDs.
4. **URL, Anti-Phishing & Live HTML Check**:
   - `https://` only (`http://`, `javascript:`, raw IPs, `localhost`, and URL shorteners like `bit.ly` are blocked).
   - Live HTTP `200` `text/html` verification with strict timeout, redirect-domain validation, non-empty HTML body check, and 404/missing-site title detection.
5. **Static & Dynamic Theme QA**:
   - `node scripts/pg.mjs verify --json` must pass with zero errors on every PR.
   - PRs modifying `themes/*/index.html` automatically run the trusted `BASE_REF` Playwright verifier (`scripts/verify-runtime.mjs`) to verify zero uncaught errors, `<canvas>` rendering, and zero private-repo DOM leaks (Privacy Canary Test).

---

## 2. Asymmetric Approval Quorum (등록 vs 내리기 비대칭 합의제)

To prevent spam without creating maintainer bottlenecks — and to protect participants from unfair takedowns — **delisting requires significantly higher consensus than listing**:

| Action | Condition | Required Approvals | Notes |
| :--- | :--- | :--- | :--- |
| **Self-Edit / Self-Removal** *(본인 수정 · 자진 철회)* | PR author == `entry.author` | **0 (Auto-pass security gate)** | Full data sovereignty for every participant |
| **New Listing — Seed Phase** *(신규 등록 · 10명 미만)* | Active members `< 10` | **1 existing member** OR **1 maintainer** | Protects early quality without deadlock |
| **New Listing — Community Phase** *(신규 등록 · 10명 이상)* | Active members `>= 10` | **3 existing community members** | Self-sustaining community governance |
| **Community Delisting** *(일반 내리기 · 규정 위반/분쟁)* | Non-self removal/hide | **5 existing members** *(or 50% of members if < 10, min 3)* + **72h cooling-off period** | Affected `@author` must be notified for fair response |
| **Emergency Security Hide** *(긴급 보안 임시 숨김)* | Phishing, malware, hijacked domain | **Maintainer** (`hidden: true` only) | Immediate visitor protection; public reason required; restorable via PR |
| **Dead Link Cleanup** *(깨진 링크 정리)* | Weekly health check fails | Automated weekly report | Entries unreachable for 14+ days may be set `hidden: true` |

---

## 3. Participant Safety Guarantees (참여자 보호 원칙)

- **Zero Elevated Fork Execution**: Workflows run under unprivileged `pull_request` with `contents: read` (never `pull_request_target` with PR checkout), protecting both the repository and contributors.
- **No Silent Deletions**: Prefer `hidden: true` (reversible temporary hide) over hard deletion unless requested by the author.
- **No Private Data Collected**: `showcase.json` stores only voluntarily submitted public GitHub usernames, public portfolio URLs, and short descriptions. Any participant can remove their entry at any time via a self-removal PR.
