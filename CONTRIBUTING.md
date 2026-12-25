# Contributing to Portfolio Gallery

포트폴리오를 표현하는 새로운 시각 테마, 접근성 개선, 데이터 수집기 개선 등 모든 기여를 환영합니다!

## 새 테마 추가 규칙

누구나 빌드 과정 없이 GitHub Pages에 바로 올릴 수 있도록 아래 4가지 원칙을 지킵니다.

1. **단일 HTML 파일(Zero-Build)**
   - `themes/<theme-name>/index.html` 파일 하나로 동작해야 합니다.
   - 외부 라이브러리가 필요하면 ESM CDN(`importmap` + jsDelivr/unpkg)을 사용합니다.
2. **표준 스키마(`schema/portfolio.schema.json`) 준수**
   - 기본으로 `../../data/portfolio.json`을 `fetch`하며, `?data=<path>` URL 쿼리 파라미터를 지원해야 합니다.
   - `meta.title`, `meta.subtitle`, `owners`, `releases`를 데이터에서 읽어 렌더링합니다.
3. **비공개 저장소 익명성 존중**
   - `repo.private === true`인 항목은 링크를 열려고 시도하지 말고, 익명 항목임을 명확히 표시합니다.
4. **갤러리 허브 등록**
   - 루트 `index.html`의 테마 카드 목록과 `README.md` 카탈로그 표에 새 테마를 추가해 주세요.

## 갤러리 커뮤니티에 내 포트폴리오 등록하기

이 프로젝트로 나만의 포트폴리오를 만들고 GitHub Pages 등에 배포했다면, `community.json`의 `entries` 배열에 아래 형식으로 항목을 추가해 PR을 보내주세요! 허브의 **🌍 갤러리 커뮤니티** 섹션에 함께 소개됩니다.

```json
{
  "id": "your-id-tree-3d",
  "title": "나만의 배움과 작업의 나무",
  "author": "your-github-id",
  "github": "https://github.com/your-github-id",
  "theme": "tree-3d",
  "url": "https://your-github-id.github.io/portfolio-gallery/",
  "role": "Community Maker",
  "description": "포트폴리오에 대한 간단한 한 줄 소개",
  "tags": ["그루", "3D", "포트폴리오"],
  "addedAt": "2026-12-25"
}
```

허브 상단의 **+ 내 갤러리 등록** 버튼을 누르면 위 JSON을 자동으로 생성해 복사할 수 있습니다. PR 전 `node scripts/pg.mjs verify`로 형식을 검증해 주세요.

## 로컬 테스트 방법

```bash
# Node.js 또는 Python으로 루트 폴더를 정적 서빙
python -m http.server 4174
# 브라우저에서 http://localhost:4174/ 접속
```

샘플 데이터로 테스트할 때는 URL 뒤에 `?data=../../data/portfolio.example.json`을 붙여 확인해 주세요.
