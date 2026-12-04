# 개발 계획

비교 철학 웹 MVP(2027-02-15 공개)의 개발 계획이다. 콘텐츠·일정·UX 원칙은 계획 문서(https://claude.ai/artifact/3QZ6WKXbqvh56iy3UKfoeF)의 '상세 계획' 탭을 따른다. 이 문서는 코드 쪽 결정과 작업 단위만 다룬다.

## 1. 기술 결정

| 영역 | 결정 | 이유 |
| --- | --- | --- |
| 프레임워크 | Next.js(App Router) + TypeScript, `output: 'export'`(정적 내보내기) | 서버 없이 HTML로 내보낸다. 호스팅은 Cloudflare Pages(2026-11-30 확정) |
| 스타일 | Tailwind CSS | 디자인 토큰을 설정 파일 한 곳에서 관리 |
| 패키지 관리 | npm | 별도 설치 불필요 |
| 콘텐츠 | `content/` 폴더의 JSON + zod 스키마 검증 | 검수 상태를 파일에 두고, 빌드 때 스키마·글자 수를 검사 |
| 공감 수 | Cloudflare Pages Function(`/api/empathy`) + D1 테이블 1개 | 호스팅과 같은 계정 하나로 끝나고, 무료 DB처럼 쉬다가 멈추는 일이 없다. 검수 통과 카드에만 공감을 받는다(빌드 때 내보내는 `/empathy-cards.json`과 대조) |
| 분석 | GA4(gtag), 이벤트는 타입이 정해진 래퍼 함수로만 보냄 | 이벤트 이름 오타 방지 |
| 테스트 | Vitest | 점수 계산·콘텐츠 검사 같은 순수 함수 위주 |
| 공유 이미지 | 브라우저에서 9:16 PNG 생성. 링크 미리보기(OG)는 결과 계열 7종을 빌드 때 미리 생성 | 정적 내보내기에서는 결과마다 서버가 이미지를 만들 수 없다 |

## 2. 폴더 구조

```
content/
  topics.json          대주제 3개, 쟁점 9개, 쟁점별 관점 축
  philosophers.json    철학자 12명
  schools.json         사상 계열 7개
  cards/*.json         카드 1장 = 파일 1개
  test.json            문항 28개(24~32) × 선택지 4개, 선택지별 점수
src/
  app/                 라우트(아래 3장)
  components/
    explain/           WhyButton, ExplainPanel, QuoteTypeLabel, LimitsNote, SortNote
    card/              CardSurface, CardDetail, EmpathyButtons
    test/              QuestionStep, ResultBars, MatchBlock
  lib/
    content/           스키마(zod), 로더, 검사
    scoring/           결과 계산(순수 함수)
    analytics/         GA4 이벤트 래퍼
    empathy/           공감 API 로직(D1) — 브라우저당 1회 제한은 localStorage
scripts/
  check-content.ts     스키마·글자 수·approved 검사
functions/api/
  empathy.ts           Cloudflare Pages Function(공감 API)
migrations/
  0001_empathy.sql     D1 empathy 테이블
wrangler.toml          Pages·D1 설정
```

## 3. 라우트

| 경로 | 화면 | 비고 |
| --- | --- | --- |
| `/` | 홈 | 대주제 3개, 테스트 시작 |
| `/topics/[topic]` | 대주제 | 쟁점 3개로 바로 이동 |
| `/q/[question]` | 쟁점 화면 | 쟁점 탭, 관점 축 문장(항상 보임), 관점별 카드. 카드 상세는 같은 화면에서 펼침, 딥링크는 `#카드id` |
| `/test` | 성향 테스트 | 브라우저에서만 동작 |
| `/result/[person]` | 결과 | 가장 닮은 철학자별 정적 페이지(사용자 결정 2026-12-02: 결과는 사람). 답변은 해시 `#a=`에 담아 기여 답변을 다시 계산(해시는 서버·GA로 전송되지 않음) |
| `/philosophers/[id]` | 철학자 | 이 철학자가 나오는 쟁점 모음 |
| `/about` | 소개 | AI 초안·사람 검수 고지, 번역·출처 원칙, 개인정보처리방침 링크 |

## 4. 데이터 스키마 (요약)

카드(`content/cards/*.json`):

| 필드 | 타입 | 규칙 |
| --- | --- | --- |
| `id` | string | `질문id-철학자id` |
| `question`, `philosopher` | string | topics.json, philosophers.json의 id |
| `axis`, `axisReason` | string | 관점 축 이름, 왜 맞서는지 한 문장 |
| `hook` | string | 25자 이하 |
| `quoteType` | `direct` \| `paraphrase` \| `interpretation` | 인용 수준 라벨 |
| `tags` | string[] | 2~3개 |
| `background` | string | 200자 이하 |
| `explanation` | string | 400자 이하 |
| `limits` | string | '이 요약이 놓친 것' 한 줄 |
| `source` | `{ book, location }` | 권·장·절 |
| `excerpt` | `{ ko, original, lang }` | ko 60자 이하 |
| `copyright` | `expired` \| `protected` \| `check` | |
| `status` | `draft` \| `review` \| `approved` \| `changes` | 빌드는 `approved`만 노출 |
| `reviewedAt` | string(날짜) | approved일 때 필수 |

테스트(`content/test.json`): 문항마다 선택지 4개, 선택지마다 `scores`(계열 코드 → 1 또는 2)와 `echo`(가까운 철학자 문장 카드 id).

## 5. 결과 계산 (설명 가능성의 핵심)

`score(answers) → { totals, percents, contributions, top, low, match, opposite }`

- `contributions`: 계열마다 (문항, 고른 선택지 문장, 점수) 목록. 결과 막대의 "왜?"는 이 목록을 그대로 보여준다.
- `match`: 1위 계열 대표 철학자. 계열에 여럿이면 사용자가 고른 선택지의 `echo`가 가장 많이 가리키는 철학자.
- `opposite`: 최저 계열 대표 철학자 + 사용자가 고르지 않은 선택지 중 그 계열 점수가 가장 큰 것 1개("당신은 A를 골랐고, 이 철학자라면 B").
- 동점 규칙은 고정 순서(A→G)로 정해 결과가 매번 같게 한다.
- 단위 테스트: 합계 100%, 동점, 모든 계열 0점이 아닌지, 기여 목록 합 = 계열 점수.

## 6. 설명 가능성 구성요소

| 컴포넌트 | 역할 |
| --- | --- |
| `WhyButton` | "왜 ~?" 텍스트 버튼. 누르면 `ExplainPanel` 토글, `explain_open` 이벤트 |
| `ExplainPanel` | 한 화면에 하나만 열림(상위 Context로 관리), 키보드 접근 가능(`aria-expanded`) |
| `QuoteTypeLabel` | 직접 인용 / 의역 / 해석 라벨, 카드 표면에 항상 표시 |
| `LimitsNote` | 카드 상세 하단 '이 요약이 놓친 것' |
| `SortNote` | 카드 목록 위 정렬 기준 문구 |

## 7. 마일스톤과 작업 단위

PR 하나 = 아래 항목 하나. 완료 기준을 만족하면 머지한다.

| # | 작업 | 완료 기준 | 시기 |
| --- | --- | --- | --- |
| M0 | 프로젝트 세팅: Next.js 정적 내보내기, Tailwind, ESLint, Vitest, `npm run check` | `npm run build`가 `out/` 생성, 빈 홈 표시 | ✅ 11/30 |
| M1 | 콘텐츠 파이프라인: zod 스키마, 로더, `check-content`, 예시 데이터(쟁점 9개, 철학자 12명, 계열 7개, 예시 카드 1장, 예시 문항 3개) | 잘못된 카드에서 검사가 실패, `approved`가 아닌 카드는 빌드에 안 나옴 | ✅ 11/30 |
| M2 | 결과 계산 모듈 + 단위 테스트 | 5절의 단위 테스트 통과 | ✅ 11/30 |
| M3 | 탐색 화면: 홈, 대주제, 쟁점 화면(관점 축 문장, 카드 표면, 인용 수준 라벨) | 예시 데이터로 모바일에서 탐색 가능 | ✅ 11/30 (SortNote 포함) |
| M4 | 카드 상세 + 설명 구성요소(WhyButton, ExplainPanel, LimitsNote) | 설명이 한 번에 하나만 열림, 키보드로 조작 가능 | ✅ 11/30 |
| M5 | 테스트·결과 화면(기여 답변, 닮은/반대 철학자 설명) | 결과 링크를 열면 같은 결과와 설명이 재현됨 | ✅ 11/30 |
| M6 | 공감(D1) + GA4 이벤트 7개 + UTM | 이벤트가 GA4 실시간 보고서에 보임 | 코드 ✅ 11/30, 계정 연결 대기 |
| M7 | 공유 이미지(9:16)·OG 이미지 7종, 철학자·소개 페이지 | 인스타 스토리에 올릴 수 있는 PNG 저장 | 철학자·소개 페이지 ✅ 11/30, 공유 이미지(9:16) ✅ 12/2, OG 이미지 남음 |
| M8 | 품질: 모바일·접근성 점검(밝은·어두운 테마), 정책 페이지, 호스팅·도메인 연결 | 공개 체크리스트(`docs/launch-checklist.md`) 통과 | 정책 초안·접근성 1차 ✅ 11/30, 계정·도메인 대기 |

M3부터는 예시 데이터로 만들고, 검수된 카드가 생기는 대로 교체한다.

## 8. 작업 방식

- (2026-12-04, 사용자 승인) `feat/*` → PR → `develop`(`check` 통과 시 자동 병합) → staging 배포·확인(별도 D1) → `develop → main` 승격(개발 단계 한정, 저장소 변수 `AUTO_PROMOTE`, 정식 공개 전에 끔) → `deploy` 작업이 본 D1 마이그레이션·배포·배포 뒤 확인. Draft·`hold` 라벨은 자동 병합 제외. 자세한 구성은 CLAUDE.md '운영·배포'.
- 머지 전 `npm run check`(타입 검사, 린트, 단위 테스트, 콘텐츠 검사) 통과.
- 빌드 변수(`NEXT_PUBLIC_EMPATHY`, `NEXT_PUBLIC_FEEDBACK`, 나중에 `NEXT_PUBLIC_GA_ID`)는 CI 배포 단계·`.env.local`에만 두고, 비밀값(`RATE_SECRET`, `CHAT_UPSTREAM_SECRET` 등)은 Pages 비밀값에만 둔다. 커밋하지 않는다.
