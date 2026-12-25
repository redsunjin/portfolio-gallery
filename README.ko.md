<p align="right"><a href="./README.md">English</a> · <strong>한국어</strong></p>

# Portfolio Gallery `v1.0.0`

[![Portfolio Gallery v1.0 — 10종 3D 인터랙티브 GitHub 포트폴리오](./assets/og-banner.png)](https://redsunjin.github.io/portfolio-gallery/?lang=ko)

> **Turn your GitHub work into interactive 3D visual portfolios — built for humans and coding agents.**  
> 개발자와 학생 누구나 하나의 표준 JSON(`portfolio.json`)으로 GitHub 작업을 다양한 3D 시각 테마로 표현하고, GitHub Pages로 키워나가는 Agent-Native 오픈소스 포트폴리오 갤러리 · [변경 이력 (CHANGELOG)](./CHANGELOG.md) · [로드맵 (ROADMAP)](./ROADMAP.md)

대표작 몇 개만 나열하는 정적인 이력서 대신, 그동안 여러 분야에서 만들고 배운 전체 GitHub 작업의 밀도를 직관적인 3D 작품으로 보여줍니다.  
[HKUDS/Game-Anything](https://github.com/HKUDS/Game-Anything)의 **Registry Hub + Agent Creation Skill + Verification & Single-File Export Harness** 아키텍처에서 영감을 받아 설계했습니다.

- **🌐 공식 갤러리 & 즉시 체험 (GitHub Pages)**: **https://redsunjin.github.io/portfolio-gallery/**  
  상단 입력창에 GitHub 아이디만 넣으면 로그인 없이 10개 3D 테마로 내 저장소를 바로 미리볼 수 있습니다. (한국어/영어 전환 및 브라우저 자동 번역 지원)
- **🤖 에이전트 친화 문서**: 코딩 에이전트는 [AGENTS.md](./AGENTS.md), [llms.txt](./llms.txt), [SKILL.md](./integrations/skills/portfolio-gallery/SKILL.md)를 읽고 즉시 새 테마를 제작·검증할 수 있습니다.

---

## 3D 테마 카탈로그 (10종 Live)

| ID | 이름 | 상태 | 설명 |
| :--- | :--- | :---: | :--- |
| `tree-3d` | **그루** *(배움과 작업의 나무)* | **Live** | 계정·조직은 큰 가지, 저장소는 잎, 출시작은 빛나는 열매로 피어나는 3D 인터랙티브 나무 |
| `forest-2d` | **숲** *(3D Forest Diorama)* | **Live** | 조직별 3D 나무와 시냇물·언덕이 어우러지는 3D 숲 디오라마 (낮·노을·반딧불 밤 모드) |
| `constellation` | **별자리** *(3D Observatory)* | **Live** | 황동 천구의 고리 아래 3D 별자리·빛나는 별·고리 달린 행성으로 수놓은 3D 우주 성도 |
| `bookshelf` | **서재** *(3D Library)* | **Live** | 따뜻한 원목 3D 책장 칸에 저장소를 책으로, 출시작을 앞면 표지 에디션으로 전시한 3D 서재 |
| `skyline` | **스카이라인** *(3D City)* | **Live** | 조직은 고층 빌딩, 저장소는 불 켜진 창문, 출시작은 옥상 전망대 비콘으로 빛나는 3D 도시 |
| `voyage` | **항해 일지** *(3D Ocean)* | **Live** | 파도치는 바다 위 섬을 중심으로 저장소 범선이 항해하고 출시작이 등대로 빛나는 3D 항해 |
| `museum` | **미술관** *(3D Gallery)* | **Live** | 화이트큐브 전시관 벽면에 저장소를 모던아트 액자로, 출시작을 중앙 조각으로 전시한 3D 미술관 |
| `railway` | **미니어처 기차역** *(3D Diorama)* | **Live** | 원형 철도 위 조직별 기차역 사이를 저장소 객차와 황금 기관차가 달리는 3D 디오라마 |
| `terrarium` | **테라리움** *(3D Botanical)* | **Live** | 황동 프레임 유리구 안 이끼 언덕에 다육이·수정·빛나는 꽃이 자라는 3D 테라리움 |
| `vinyl-shop` | **레코드 샵** *(3D Music)* | **Live** | 회전하는 3D 턴테이블과 원목 레코드 박스 속 LP 재킷·골드 명반을 탐색하는 레코드 샵 |

---

## 운영 원칙 및 역할 경계

- **제로-코스트 개인 운영**: 운영자가 별도 서버나 DB를 제공하지 않으며, 모든 사용자는 자신의 GitHub 계정과 무료 **GitHub Pages** 위에서 직접 운영합니다.
- **데이터와 테마의 분리**:
  - **개인 포트폴리오 데이터(`data/portfolio.json`)**: 원본 레포(`redsunjin/portfolio-gallery`)에 올리지 않고, 반드시 **각자의 개인 레포**에서만 관리합니다.
  - **원본 오픈소스 레포에 PR하는 것**:
    1. 새로운 공용 테마 (`themes/<id>/index.html` + `registry.json`)
    2. 내가 만든 포트폴리오 사이트 링크 등록 ([`showcase.json`](./showcase.json))
    3. 버그 수정 및 기능 개선

---

## 개인 포트폴리오 시작 방법 3가지 (Node.js 18+ · 의존성 0)

| 방법 | 추천 대상 | 진행 순서 |
| :--- | :--- | :--- |
| **1. `Use this template` *(추천)*** | 과거 커밋 없는 깨끗한 내 새 레포로 시작하고 싶을 때 | **Use this template** 클릭 → `data/portfolio.json` 교체 → GitHub Pages 켜기 |
| **2. `Fork` (+ `Sync fork`)** | 원본에 새 3D 테마가 추가될 때마다 계속 업데이트받고 싶을 때 | **Fork** 클릭 → 내 데이터 수집 → 새 테마 출시 시 **Sync fork** |
| **3. `Clone` + 단일 HTML `export`** | 기존 블로그·프로필 레포에 파일 1장만 얹고 싶을 때 | `node scripts/pg.mjs export <theme-id>`로 단일 HTML 추출 후 배포 |

### 빠른 CLI 실행 (내 개인 레포 / 로컬)
```bash
# 1) 내 GitHub 공개 저장소 자동 수집 (data/portfolio.json 생성)
node scripts/pg.mjs fetch --user <내-아이디>

# (선택) 조직 저장소와 비공개 저장소(자동 익명화)까지 함께 수집할 때:
GITHUB_TOKEN=<내-토큰> node scripts/pg.mjs fetch --user <내-아이디> --orgs org1,org2

# 2) 레지스트리 · 스키마 · 프라이버시 · XSS · showcase.json 자동 검증
node scripts/pg.mjs verify

# 3) (선택) 원하는 테마 1개만 단일 HTML 파일 1장으로 내보내기
node scripts/pg.mjs export tree-3d --out dist/index.html
```
> **프라이버시 원칙**: 비공개 저장소는 이름·설명·URL을 완전히 제거하고 익명 요소로만 저장하므로, 보안 걱정 없이 내가 쏟은 노력의 밀도를 안전하게 보여줄 수 있습니다.

### 🌍 커뮤니티 쇼케이스 & 소통
- **내 포트폴리오 등록(PR)**: 개인 `data/portfolio.json`이 아니라 완성된 사이트 링크 1건만 [`showcase.json`](./showcase.json)(`author`, `title`, `theme`, `url`, `summary`, `date`)에 추가해 PR을 보내주세요! 승인·안전 규칙은 [GOVERNANCE.md](./GOVERNANCE.md)에서 투명하게 확인하실 수 있습니다.
- **질문 · 테마 아이디어 제안**: [GitHub Discussions](https://github.com/redsunjin/portfolio-gallery/discussions) 및 [GitHub Issues](https://github.com/redsunjin/portfolio-gallery/issues)를 이용해 주세요.

---

## AI 에이전트 & MCP 활용법 (Antigravity · Claude Code · Codex · Cursor)

이 저장소는 AI 코딩 에이전트가 규칙을 읽고 → 안전하게 생성·등록하고 → 스스로 검증·수정할 수 있도록 **5계층 Agent-Native 구조**로 설계되었습니다.

1. **멀티 에이전트 진입점**: [AGENTS.md](./AGENTS.md), [CLAUDE.md](./CLAUDE.md), [llms.txt](./llms.txt), [llms-full.txt](./llms-full.txt), [SKILL.md](./integrations/skills/portfolio-gallery/SKILL.md)
2. **실수 방지 CLI & 출발 키트**: `pg showcase add` (커뮤니티 안전 등록) · `pg scaffold <id>` (6대 계약 내장 3D 테마 뼈대 생성)
3. **자가수정 정적 검증**: `node scripts/pg.mjs verify --json` — 실패 항목별 `fixHint`를 JSON으로 반환해 AI 자동 수정 루프 지원
4. **동적 런타임 & 프라이버시 카나리 검증**: `node scripts/pg.mjs verify [theme-id] --runtime [--snapshot]` — 헤드리스 브라우저로 렌더링·에러 0건·가짜 비공개 레포 DOM 누출 0건 실증
5. **Zero-Dep 로컬 MCP 서버**: `node scripts/pg.mjs mcp` (`scripts/pg-mcp.mjs`) — Claude Desktop·Cursor·Antigravity에 바로 연결해 6개 툴 실행

### 에이전트에게 바로 건네볼 프롬프트 예시
- *"이 레포의 `AGENTS.md`와 `SKILL.md`를 읽고, `pg scaffold`로 **해저 탐험(3D)** 테마를 만든 뒤 `pg verify --json`으로 검증해줘."*
- *"`pg showcase add`로 내 배포 URL(`https://...`)을 `showcase.json`에 등록하고 `pg verify --json`까지 통과시켜줘."*

---

## 보안 · 프라이버시 · 라이선스

- **서버리스/무서버 정적 구조**: 백엔드 서버나 DB가 없으며, GitHub Pages만으로 100% 무료 운영됩니다. 방문자 데이터나 개인정보를 운영자 서버에 수집·저장하지 않습니다.
- **XSS 및 링크 보안**: 허브(`index.html`)와 모든 10개 3D 테마는 동적 문자열을 `escapeHtml()`로 이스케이프하고, 외부 링크는 `http(s)://` 프로토콜 검증과 `rel="noopener noreferrer"`를 강제합니다(`pg verify` 자동 검사).
- **비공개 저장소 익명성**: `repo.private === true` 항목은 이름·설명·URL 없이 익명 시각 요소로만 표현되며, `pg verify`가 유출 여부를 자동 감사합니다.
- **저작권·라이선스**: 외부 유료 이미지·폰트·3D 모델 없이 순수 코드, 절차적 Canvas/3D 지오메트리, Three.js(MIT)만 사용합니다. 본 프로젝트는 **MIT License**로 배포됩니다.

---

## 함께 만들기 (Contributing)

새로운 시각 테마(`themes/<id>/index.html`)나 커뮤니티 쇼케이스 링크(`showcase.json`) PR을 언제든 환영합니다! 자세한 규칙은 [CONTRIBUTING.md](./CONTRIBUTING.md)와 [GOVERNANCE.md](./GOVERNANCE.md)를 참고하세요.
