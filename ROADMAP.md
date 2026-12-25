# Portfolio Gallery Roadmap — 한 그루에서 자연스러운 숲으로

> **"한 사람의 작은 나무(그루)로 시작해, 옆에 아이들과 가족·동료의 작은 나무를 한 그루씩 심어가면 자연스럽게 숲이 됩니다."**

`Portfolio Gallery`는 단순히 개발자 1명의 GitHub 저장소를 나열하는 도구를 넘어, **시간이 흐르며 함께 자라는 포트폴리오·아카이브 엔진**을 지향합니다.

---

## Phase 1 — 한 그루 (`Live`)
- **1호 테마 `그루` (`themes/tree-3d`)**: 1인의 전체 GitHub 작업(계정·조직 = 큰 가지, 저장소 = 잎, 출시작 = 열매)을 3D 단일 HTML로 시각화
- **Privacy-First**: 비공개 저장소는 이름·설명·링크 없이 익명 잎으로 안전하게 표현
- **Agent-Native Harness**: `registry.json` 허브 + `SKILL.md` 에이전트 스킬 + `scripts/pg.mjs` (`fetch` / `verify` / `export`)

---

## Phase 2 — 옆에 심는 작은 나무들 (`Next`)
1그루용 `portfolio.json`을 하위 호환성을 유지하면서 **멀티 트리(`trees[]`) 구조**로 확장합니다.

### 1. 멀티 트리 데이터 확장 (Draft)
```json
{
  "meta": { "title": "우리의 숲", "subtitle": "함께 자라는 기록" },
  "trees": [
    {
      "id": "main",
      "name": "그루",
      "stage": "tree",
      "source": "github",
      "owners": [ ... ],
      "releases": { ... }
    },
    {
      "id": "kid-1",
      "name": "첫째의 작은 나무",
      "stage": "sapling",
      "source": "custom",
      "items": [
        { "title": "첫 그림책", "kind": "art", "date": "2026-11-10", "url": "..." },
        { "title": "블록 로봇 만들기", "kind": "making", "date": "2026-12-01" }
      ]
    },
    {
      "id": "kid-2",
      "name": "둘째의 새싹",
      "stage": "seedling",
      "source": "custom",
      "items": []
    }
  ]
}
```

### 2. 핵심 기능 목표
- **비개발자 기록 지원**: GitHub 저장소뿐 아니라 **그림, 글, 사진, 만들기 기록, 배운 것들**을 잎·꽃·열매로 쉽게 등록
- **성장 단계 시각화 (`stage`)**:
  - `seedling` (새싹) → `sapling` (어린 묘목) → `tree` (성목)
  - 기록이 쌓일수록 나무가 자연스럽게 자라고 가지가 뻗어나가는 경험
- **자동 레이아웃 전환**:
  - `trees.length === 1` → 지금의 **그루(1그루)** 중심 시점
  - `trees.length >= 2` → 언덕이 자연스럽게 넓어지며 **가족/팀의 숲**으로 자동 확장

---

## Phase 3 — 열린 테마 갤러리 (`Vision`)
- **다양한 표현 테마**: `숲(3D Forest)`, `별자리(Constellation)`, `서재(Bookshelf)`, `연대기(Timeline)` 등 커뮤니티 PR 테마 확대
- **README / 로컬 폴더 자동 수집기**: GitHub뿐 아니라 Markdown 폴더·Obsidian 볼트·이미지 폴더에서도 바로 `portfolio.json` 생성
- **원클릭 GitHub Actions**: 매주 자동으로 나무가 자라고 업데이트되는 워크플로우 템플릿 제공
