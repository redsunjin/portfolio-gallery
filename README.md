# Portfolio Gallery `v1.0.0`

> **Turn your GitHub work into interactive 3D visual portfolios — built for humans and coding agents.**  
> 개발자와 학생 누구나 하나의 표준 JSON(`portfolio.json`)으로 GitHub 작업을 다양한 3D 시각 테마로 표현하고, GitHub Pages로 키워나가는 Agent-Native 오픈소스 포트폴리오 갤러리 · [변경 이력 (CHANGELOG)](./CHANGELOG.md) · [로드맵 (ROADMAP)](./ROADMAP.md)

대표작 몇 개만 나열하는 정적인 이력서 대신, 그동안 여러 분야에서 만들고 배운 전체 GitHub 작업의 밀도를 직관적인 3D 작품으로 보여줍니다.  
[HKUDS/Game-Anything](https://github.com/HKUDS/Game-Anything)의 **Registry Hub + Agent Creation Skill + Verification & Single-File Export Harness** 아키텍처에서 영감을 받아 설계했습니다.

- **🌐 공식 갤러리 & 즉시 체험 (GitHub Pages)**: **https://redsunjin.github.io/portfolio-gallery/**  
  상단 입력창에 GitHub 아이디만 넣으면 로그인 없이 10개 3D 테마로 내 저장소를 바로 미리볼 수 있습니다.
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

## 나만의 갤러리 만들기 (학생·개발자 5분 가이드)

별도의 번들러나 `npm install` 없이 **Node.js 18 이상**만 있으면 바로 시작할 수 있습니다.

### 1단계. 설치 없이 먼저 체험해 보기
갤러리 허브(`index.html`) 상단의 **「내 GitHub으로 바로 체험」** 입력창에 내 GitHub 아이디를 넣으면, 공개 저장소가 언어별 그룹으로 자동 정리되어 4개 3D 테마에서 즉시 열립니다. (저장소에 `Homepage` URL을 등록해 두면 자동으로 출시작 열매·행성·표지로 전시됩니다!)

### 2단계. 내 저장소로 Fork하고 데이터 수집하기
```bash
# 1) 이 저장소를 Fork한 뒤 내 PC에 클론
git clone https://github.com/<내-아이디>/portfolio-gallery.git
cd portfolio-gallery

# 2) 내 GitHub 공개 저장소 자동 수집 (data/portfolio.json 생성)
node scripts/pg.mjs fetch --user <내-아이디>

# (선택) 조직 저장소와 비공개 저장소(자동 익명화)까지 함께 수집할 때:
GITHUB_TOKEN=<내-토큰> node scripts/pg.mjs fetch --user <내-아이디> --orgs org1,org2
```
> **프라이버시 원칙**: 비공개 저장소는 이름·설명·URL을 완전히 제거하고 익명 요소로만 저장하므로, 보안 걱정 없이 내가 쏟은 노력의 밀도를 안전하게 보여줄 수 있습니다.

### 3단계. 검증 후 GitHub Pages로 공개하기
```bash
# 스키마 · 프라이버시 · 레지스트리 자동 검증
node scripts/pg.mjs verify

# (선택) 원하는 테마 1개만 단일 HTML 파일 1장으로 내보내기
node scripts/pg.mjs export tree-3d --out dist/index.html
```
저장소에 커밋·푸시한 뒤 GitHub 저장소의 **Settings → Pages → Branch: `main` / `/ (root)`**를 켜면 나만의 포트폴리오 갤러리 사이트가 열립니다.

### 4단계. 🌍 갤러리 커뮤니티에 내 포트폴리오 등록·홍보하기
배포가 끝났다면 허브 상단의 **「+ 내 갤러리 등록」** 버튼으로 JSON을 자동 생성해 [community.json](./community.json)에 추가하고 PR을 보내주세요! 공식 허브의 **갤러리 커뮤니티**에 함께 소개됩니다.

---

## AI 에이전트 스킬 사용법 (Antigravity · Claude Code · Codex · Cursor)

이 저장소에는 AI 코딩 에이전트가 프로젝트 규칙을 즉시 이해하고 새 테마를 제작할 수 있도록 3가지 진입점이 준비되어 있습니다.

1. **[AGENTS.md](./AGENTS.md)** — 저장소 구조, `pg verify` 필수 계약, 프라이버시 규칙, 작업 워크플로우
2. **[integrations/skills/portfolio-gallery/SKILL.md](./integrations/skills/portfolio-gallery/SKILL.md)** — 에이전트 스킬 규격 (Native / Guided / Showcase 모드)
3. **[llms.txt](./llms.txt)** — LLM·웹 크롤러용 초경량 프로젝트 인덱스

### 에이전트에게 바로 건네볼 프롬프트 예시
- *"이 레포의 `AGENTS.md`와 `SKILL.md`를 읽고, 내 GitHub 작업을 **항해하는 배와 군도(3D)** 테마로 만들어줘."*
- *"조직을 고층 빌딩, 저장소를 불 켜진 창문으로 표현하는 **스카이라인 도시** 테마를 `그루` 수준으로 만들고 `pg verify`까지 통과시켜줘."*
- *"내 배포 URL(`https://...`)을 `community.json`에 등록하고 검증해줘."*

---

## 프로젝트 구조

```text
portfolio-gallery/
├── index.html                                  # 허브 (테마 갤러리 + GitHub 즉시 체험 + 커뮤니티)
├── registry.json                               # 테마 카탈로그 레지스트리
├── community.json                              # 커뮤니티 포트폴리오 쇼케이스 목록
├── AGENTS.md                                   # AI 코딩 에이전트용 아키텍처·규약 가이드
├── llms.txt                                    # LLM 친화 요약 인덱스
├── data/
│   ├── portfolio.json                          # 공식 데모 데이터
│   └── portfolio.example.json                  # 미니 샘플 데이터
├── schema/
│   └── portfolio.schema.json                   # 표준 데이터 스키마
├── themes/
│   ├── tree-3d/index.html                      # 그루 (3D 인터랙티브 나무)
│   ├── forest-2d/index.html                    # 숲 (3D 숲 디오라마)
│   ├── constellation/index.html                # 별자리 (3D 천구 우주 성도)
│   ├── bookshelf/index.html                    # 서재 (3D 원목 서재)
│   ├── skyline/index.html                      # 스카이라인 (3D 도시)
│   ├── voyage/index.html                       # 항해 일지 (3D 바다와 섬·범선·등대)
│   ├── museum/index.html                       # 미술관 (3D 화이트큐브 전시관)
│   ├── railway/index.html                      # 미니어처 기차역 (3D 철도 디오라마)
│   ├── terrarium/index.html                    # 테라리움 (3D 유리구 생태계)
│   └── vinyl-shop/index.html                   # 레코드 샵 (3D LP·턴테이블)
├── integrations/
│   └── skills/
│       └── portfolio-gallery/SKILL.md          # 코딩 에이전트용 테마 제작 스킬
├── scripts/
│   ├── pg.mjs                                  # 통합 CLI (fetch / verify / export)
│   └── fetch-github.mjs                        # GitHub API 수집 & 익명화 스크립트
├── CONTRIBUTING.md                             # 새 테마 & 커뮤니티 등록 PR 가이드
└── LICENSE                                     # MIT
```

---

## 보안 · 프라이버시 · 라이선스

- **서버리스/무서버 정적 구조**: 백엔드 서버나 DB가 없으며, GitHub Pages만으로 100% 무료 운영됩니다. 방문자 데이터나 개인정보를 운영자 서버에 수집·저장하지 않습니다.
- **XSS 및 링크 보안**: 허브(`index.html`)와 모든 10개 3D 테마는 동적 문자열을 `escapeHtml()`로 이스케이프하고, 외부 링크는 `http(s)://` 프로토콜 검증과 `rel="noopener noreferrer"`를 강제합니다(`pg verify` 자동 검사).
- **비공개 저장소 익명성**: `repo.private === true` 항목은 이름·설명·URL 없이 익명 시각 요소로만 표현되며, `pg verify`가 유출 여부를 자동 감사합니다.
- **저작권·라이선스**: 외부 유료 이미지·폰트·3D 모델 없이 순수 코드, 절차적 Canvas/3D 지오메트리, Three.js(MIT)만 사용합니다. 본 프로젝트는 **MIT License**로 배포됩니다.

---

## 함께 만들기 (Contributing)

새로운 시각 테마(`themes/<id>/index.html`)나 커뮤니티 쇼케이스(`community.json`) PR을 언제든 환영합니다! 자세한 규칙은 [CONTRIBUTING.md](./CONTRIBUTING.md)를 참고하세요.
