# Contributing to Portfolio Gallery

포트폴리오를 표현하는 새로운 시각 테마, 커뮤니티 쇼케이스 등록, 접근성·자동 검증 개선 등 모든 기여를 환영합니다!  
*(모든 변경은 `main`에 직접 푸시하지 않고 Pull Request로 제출합니다.)*

---

## 1. 갤러리 커뮤니티에 내 포트폴리오 등록하기 (`showcase.json`)

이 프로젝트로 나만의 포트폴리오를 만들고 개인 GitHub Pages 등에 배포했다면, 개인 데이터(`data/portfolio.json`)가 아니라 **완성된 사이트 링크 1건만** `showcase.json`에 추가해 PR을 보내주세요! 허브의 **🌍 갤러리 커뮤니티** 섹션에 함께 소개됩니다.

### 방법 A — CLI 한 줄로 안전하게 등록 (사람 · AI 에이전트 추천)
```bash
node scripts/pg.mjs showcase add \
  --author your-github-id \
  --title "나만의 배움과 작업의 나무" \
  --theme tree-3d \
  --url "https://your-github-id.github.io/portfolio-gallery/" \
  --summary "포트폴리오에 대한 간단한 한 줄 소개"

node scripts/pg.mjs verify --json
```

### 방법 B — `showcase.json` 직접 편집 (또는 허브의 `+ 내 갤러리 등록` 버튼 활용)
```json
{
  "author": "your-github-id",
  "title": "나만의 배움과 작업의 나무",
  "theme": "tree-3d",
  "url": "https://your-github-id.github.io/portfolio-gallery/",
  "summary": "포트폴리오에 대한 간단한 한 줄 소개",
  "date": "2026-12-25"
}
```

> **자동 보안 게이트 규칙 ([GOVERNANCE.md](./GOVERNANCE.md))**:
> - PR에는 **`showcase.json`만** 포함되어야 합니다 (`data/portfolio.json` 혼입 시 자동 차단).
> - `https://` 공개 URL만 허용되며, 중복 URL·유효하지 않은 `theme` ID·빈 페이지/404 페이지는 자동 차단됩니다.

---

## 2. 새 테마 추가 규칙 (`themes/<id>/index.html`)

누구나 빌드 과정 없이 GitHub Pages에 바로 올릴 수 있도록 아래 원칙을 지킵니다.

1. **단일 HTML 파일 (Zero-Build)**
   - `themes/<theme-id>/index.html` 파일 하나로 동작해야 합니다.
   - 외부 라이브러리는 `<script type="importmap">` + ESM CDN을 사용하고, `pg export` 주입을 위해 정확한 `<script type="module">` 태그를 유지합니다.
2. **3-Way 데이터 로딩 (`schema/portfolio.schema.json`)**
   - `?user=<github-id>` 실시간 프리뷰, `#portfolio-data` 내장 JSON, `?data=<path>`(기본 `../../data/portfolio.json`)를 모두 지원합니다.
3. **비공개 저장소 익명성 & XSS 안전**
   - `repo.private === true` 항목은 `url`/`description`을 절대 노출하지 않고 익명 요소로 표현합니다.
   - 동적 문자열은 `escapeHtml()`로 이스케이프하고, 외부 링크는 `https://` 검증과 `rel="noopener noreferrer"`를 적용합니다.
4. **허브 등록 & 자동 검증**
   - `registry.json`에 테마 메타데이터(`status: "live"`, `entry`, `preview`)를 등록하고 프리뷰 이미지(`assets/previews/<theme-id>.webp`)를 추가합니다.
   - PR 전 반드시 `node scripts/pg.mjs verify` (AI 에이전트는 `--json`)를 통과해야 합니다.

---

## 3. 로컬 테스트 방법

```bash
# Node.js 또는 Python으로 루트 폴더를 정적 서빙
python -m http.server 4174
# 브라우저에서 http://localhost:4174/ 접속
```

샘플 데이터로 테스트할 때는 URL 뒤에 `?data=../../data/portfolio.example.json`을 붙여 확인해 주세요.
