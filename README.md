# Portfolio Gallery

> **Turn your GitHub work into interactive visual portfolios — built for humans and coding agents.**  
> 하나의 `portfolio.json`으로 GitHub 작업을 다양한 시각 테마로 만들고 운영하는 Agent-Native 오픈소스 포트폴리오 갤러리

대표작 몇 개만 나열하는 정적인 이력서 대신, 그동안 여러 분야에서 만들고 배운 전체 GitHub 작업의 밀도를 직관적인 시각 작품으로 보여줍니다.  
[HKUDS/Game-Anything](https://github.com/HKUDS/Game-Anything)의 **Registry Hub + Agent Creation Skill + Verification & Single-File Export Harness** 아키텍처에서 영감을 받아, 누구나 자신의 GitHub 저장소와 README만으로 다양한 포트폴리오 테마를 만들고 공유·리믹스할 수 있도록 설계했습니다.

---

## 핵심 아키텍처

1. **Portfolio Hub (`registry.json` + `index.html`)**
   - `registry.json`에 등록된 모든 테마를 자동으로 탐색·검색·실행하는 갤러리 허브입니다.
2. **Agent-Native Creation Skill (`integrations/skills/portfolio-gallery/SKILL.md`)**
   - 코딩 에이전트에게 *"내 GitHub 데이터로 별자리(또는 서재/정원) 테마 만들어줘"*라고 말하면, 에이전트가 표준 스키마와 프라이버시 규칙을 지켜 새 테마를 설계·생성·검증합니다.
3. **Zero-Build & Privacy-First**
   - 빌드 도구 없이 GitHub Pages에 바로 배포되며, 비공개 저장소는 이름·설명·링크 없이 익명으로 담아 노력의 밀도만 안전하게 표현합니다.
4. **Verification & Single-File Export (`scripts/pg.mjs`)**
   - `verify`로 스키마와 비공개 정보 유출 여부를 자동 감사하고, `export`로 어떤 테마든 **단일 HTML 파일 1장(원 스크립트)**으로 묶어 배포할 수 있습니다.

---

## 테마 카탈로그

| ID | 이름 | 상태 | 설명 |
| :--- | :--- | :---: | :--- |
| `tree-3d` | **그루** *(배움과 작업의 나무)* | **Live** | 계정·조직은 큰 가지, 저장소는 잎, 출시작은 빛나는 열매로 피어나는 3D 인터랙티브 나무 |
| `forest-2d` | **숲** *(2D Forest)* | Planned | 조직별 나무가 모여 이루는 초경량 2D SVG 숲 |
| `constellation` | **별자리** *(Constellation)* | Idea | 조직은 별자리, 저장소는 별, 출시작은 행성으로 표현 |
| `bookshelf` | **서재** *(Bookshelf)* | Idea | 프로젝트들을 책장에 꽂힌 책으로 탐색 |

---

## 빠른 시작 (CLI · 의존성 0)

Node.js 18 이상만 있으면 별도 패키지 설치 없이 바로 실행됩니다.

```bash
# 1. 내 GitHub 저장소 수집 (비공개 저장소 자동 익명화)
node scripts/pg.mjs fetch --user <your-github-id>
# 조직 포함 + 비공개 저장소 포함 시:
# GITHUB_TOKEN=<your-token> node scripts/pg.mjs fetch --user <your-github-id> --orgs org1,org2

# 2. 레지스트리 · 스키마 · 프라이버시 자동 검증
node scripts/pg.mjs verify

# 3. 선택한 테마 + 내 데이터를 단일 HTML 파일 1장으로 내보내기 (GitHub Pages docs/ 배포용)
node scripts/pg.mjs export tree-3d --out dist/tree-3d.html
```

---

## 프로젝트 구조

```text
portfolio-gallery/
├── index.html                                  # Registry 기반 포트폴리오 갤러리 허브
├── registry.json                               # 테마 카탈로그 레지스트리
├── data/
│   ├── portfolio.json                          # 내 실제 포트폴리오 데이터
│   └── portfolio.example.json                  # 샘플 데이터 (미리보기/테스트용)
├── schema/
│   └── portfolio.schema.json                   # 표준 데이터 스키마
├── themes/
│   └── tree-3d/
│       └── index.html                          # 1호 공식 테마: 그루 (배움과 작업의 나무)
├── integrations/
│   └── skills/
│       └── portfolio-gallery/SKILL.md          # 코딩 에이전트용 테마 제작 스킬
├── scripts/
│   ├── pg.mjs                                  # 통합 CLI (fetch / verify / export)
│   └── fetch-github.mjs                        # GitHub API 수집 & 익명화 스크립트
├── CONTRIBUTING.md                             # 새 테마 PR 기여 가이드
└── LICENSE                                     # MIT
```

---

## 함께 만들기 (Contributing)

포트폴리오를 표현하는 새로운 아이디어를 `themes/<id>/index.html` 단일 파일로 만들고 `registry.json`에 등록해 PR을 보내주세요! 자세한 규칙은 [CONTRIBUTING.md](./CONTRIBUTING.md)를 참고하세요.
