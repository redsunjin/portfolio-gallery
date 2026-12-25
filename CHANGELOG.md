# Changelog

All notable changes to **Portfolio Gallery** are documented in this file.

## [1.0.0] — 2026-12-25

**Portfolio Gallery v1.0.0** 공식 첫 정식 릴리스입니다.  
개발자와 학생 누구나 별도의 빌드 도구나 서버 없이, 하나의 `portfolio.json`으로 GitHub 작업을 10가지 3D 인터랙티브 포트폴리오 테마로 표현하고 GitHub Pages에서 운영할 수 있습니다.

### ✨ 10종 Live 3D 테마 (Single-File Zero-Build · Three.js)
- **🌳 그루 (`tree-3d`)** — 계정·조직은 가지, 저장소는 잎, 출시작은 빛나는 열매로 피어나는 3D 나무 (3D 리본 테두리 메쉬 & 자연색 대비 적용)
- **🌲 숲 (`forest-2d`)** — 시냇물과 언덕 위 조직별 3D 나무가 모여 이루는 숲 디오라마 (낮·노을·반딧불 밤 모드, 3D 리본 테두리 적용)
- **✨ 별자리 (`constellation`)** — 황동 천구의 고리 아래 3D 별자리(MST)·별·고리 달린 행성을 항해하는 우주 성도
- **📚 서재 (`bookshelf`)** — 원목 3D 책장, 호버 시 책 꺼내기 모션, 캔버스 책등 텍스처, 앞면 표지 출시작 전시
- **🏙️ 스카이라인 (`skyline`)** — 저장소가 쌓일수록 높아지는 고층 빌딩, 불 켜진 창문, 옥상 전망대 비콘
- **⛵ 항해 일지 (`voyage`)** — 일렁이는 3D 바다, 조직별 섬, 항해하는 범선, 회전 빛줄기 등대
- **🏛️ 미술관 (`museum`)** — 화이트큐브 3D 전시관, 절차적 모던아트 액자, 유리 진열대 중앙 조각
- **🚂 미니어처 기차역 (`railway`)** — 원형 철도 디오라마 위 기차역 사이를 달리는 객차와 황금 기관차
- **🏝️ 테라리움 (`terrarium`)** — 황동 프레임 유리구 안 이끼 언덕의 다육이·수정·빛나는 꽃
- **🎛️ 레코드 샵 (`vinyl-shop`)** — 회전하는 3D 턴테이블, 원목 레코드 박스 속 LP 재킷과 골드 명반

### 🌐 허브 · 즉시 체험 · 커뮤니티
- **GitHub 아이디 즉시 체험 (`?user=<github-id>`)**: 로그인·서버 없이 공개 저장소를 언어별 그룹으로 즉시 시각화 (`sessionStorage` 캐싱)
- **🌍 갤러리 커뮤니티 (`community.json`)**: 이 오픈소스로 만든 포트폴리오를 PR로 등록·홍보하는 커뮤니티 쇼케이스 및 원클릭 JSON 등록 도우미 모달

### 🔒 보안 · 프라이버시 · CLI & AI 에이전트
- **Zero-Build CLI (`scripts/pg.mjs`)**: `fetch` (비공개 저장소 자동 익명화) · `verify` (스키마·프라이버시·XSS·URL·커뮤니티 자동 감사) · `export` (단일 HTML 1장 내보내기)
- **보안 강화**: 허브 및 10개 전체 테마에 `escapeHtml()` XSS 방어 및 `http(s)://` 프로토콜 검증 적용
- **AI 에이전트 친화 진입점**: `AGENTS.md`, `llms.txt`, `integrations/skills/portfolio-gallery/SKILL.md`, `ROADMAP.md` 정비
