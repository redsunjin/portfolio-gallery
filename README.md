# Portfolio Gallery

> **하나의 `portfolio.json`으로, GitHub 작업을 다양한 시각 테마로 표현하는 오픈소스 포트폴리오 갤러리**

대표작 몇 개만 나열하는 정적인 이력서 대신, 그동안 여러 분야에서 만들고 배운 전체 GitHub 작업의 밀도를 직관적인 시각 작품으로 보여주기 위해 만든 프로젝트입니다.  
빌드 도구나 유료 호스팅 없이 **GitHub 저장소 + GitHub Pages**만으로 누구나 5분 만에 자신의 포트폴리오를 만들 수 있습니다.

---

## 핵심 특징

- **Zero-Build 원 스크립트**: `npm install`이나 번들러 없이 HTML 단일 파일 테마로 GitHub Pages에 바로 배포합니다.
- **Privacy-First (비공개 저장소 익명화)**: 회사 프로젝트나 비공개 실험 저장소도 이름·설명·링크는 숨긴 채 *익명 잎*으로 담아, 공개할 수 없는 노력의 밀도까지 안전하게 표현합니다.
- **표준 데이터 분리 (`portfolio.json`)**: 데이터(`data/portfolio.json`)와 시각화(`themes/*`)가 완전히 분리되어 있어, 데이터만 교체하면 모든 테마가 즉시 내 포트폴리오로 바뀝니다.
- **오픈 테마 생태계**: 누구나 새로운 표현 방식(3D 나무, 숲, 별자리, 서재, 연대기 등)을 단일 HTML 테마로 기여할 수 있습니다.

---

## 테마 카탈로그

| 테마 | 이름 | 상태 | 설명 |
| :--- | :--- | :---: | :--- |
| `themes/tree-3d` | **그루** *(배움과 작업의 나무)* | **Live** | 계정·조직은 큰 가지, 저장소는 잎, 출시작은 빛나는 열매로 피어나는 3D 인터랙티브 나무 |
| `themes/forest-2d` | **숲** *(2D Forest)* | Planned | 조직별 나무가 모여 이루는 초경량 2D SVG 숲 |
| `themes/constellation` | **별자리** *(Constellation)* | Idea | 조직은 별자리, 저장소는 별, 출시작은 행성으로 표현 |
| `themes/bookshelf` | **서재** *(Bookshelf)* | Idea | 프로젝트들을 책장에 꽂힌 책으로 탐색 |

---

## 5분 만에 내 GitHub 포트폴리오 만들기

### 1. 저장소 Fork 또는 Clone
```bash
git clone https://github.com/<your-id>/portfolio-gallery.git
cd portfolio-gallery
```

### 2. 내 GitHub 데이터 생성
외부 패키지 설치 없이 Node.js(18+) 내장 스크립트로 바로 수집할 수 있습니다.

```bash
# 공개 저장소만 수집
node scripts/fetch-github.mjs --user <your-github-id>

# 조직 포함 + 비공개 저장소까지 안전하게 익명화 수집
GITHUB_TOKEN=<your-token> node scripts/fetch-github.mjs --user <your-github-id> --orgs org1,org2
```

생성된 `data/portfolio.json`에서 `meta`(제목·부제)와 `releases`(외부 출시작 링크)를 원하는 대로 수정합니다.

### 3. GitHub Pages 배포
1. 수정한 `data/portfolio.json`을 커밋하고 푸시합니다.
2. GitHub 저장소 **Settings → Pages → Build and deployment**에서 `main` 브랜치의 `/ (root)`를 선택합니다.
3. 잠시 후 `https://<your-id>.github.io/portfolio-gallery/`에서 내 갤러리와 테마가 공개됩니다!

---

## 프로젝트 구조

```text
portfolio-gallery/
├── index.html                  # 테마 갤러리 허브 페이지
├── data/
│   ├── portfolio.json          # 내 실제 포트폴리오 데이터
│   └── portfolio.example.json  # 샘플 데이터 (미리보기/테스트용)
├── schema/
│   └── portfolio.schema.json   # 모든 테마가 공유하는 표준 JSON 스키마
├── themes/
│   └── tree-3d/
│       └── index.html          # 1호 공식 테마: 그루 (배움과 작업의 나무)
├── scripts/
│   └── fetch-github.mjs        # GitHub 저장소 자동 수집 & 익명화 스크립트
├── CONTRIBUTING.md             # 새 테마 기여 가이드
└── LICENSE                     # MIT
```

---

## 함께 만들기 (Contributing)

포트폴리오를 표현하는 새로운 아이디어를 가지고 계신가요?  
[CONTRIBUTING.md](./CONTRIBUTING.md)를 참고해 `themes/<theme-name>/index.html` 단일 파일로 새 테마를 PR해 주세요!
