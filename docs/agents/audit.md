# 감사 담당 브리핑

먼저 [README.md](README.md)를 읽는다. `CLAUDE.md`는 자동으로 주어진다. 감사는 **지적만** 한다: 재현 방법·근거·심각도·제안을 적어 보고하고, 고치는 일은 구현 담당에게 넘긴다.

## 보는 범위와 기준
| 영역 | 기준 | 어디서 |
| --- | --- | --- |
| 설명 가능성 | 결론마다 "왜?"가 한 번에 보이는지, 근거(내 답·인용 수준·원문·위치·놓친 것)가 맞는지, 설명은 한 번에 하나만 열리는지 | 홈 팝업·쟁점·결과 |
| 콘텐츠 정합성 | 인용 수준 라벨이 맞는지(`direct`는 후킹 어절이 발췌 번역에 같은 순서로 모두 있을 때만, `src/lib/content/validate.ts`의 `isDirectQuote`), 글자 수(후킹 25·배경 200·해설 400·발췌 60), 출처 위치, 번역본 베끼기·저작권(보호 저작물 한 문장 이내, 카뮈 제외) | `content/cards/`, `content/thinkers/` |
| 테스트 공정성 | 선택지가 특정 계열을 깎아내리지 않는지, 점수 합 2·계열 균형, 결과 분포(`npm run simulate`) | `content/test.json`, `src/lib/scoring/` |
| 접근성 | WCAG 2.2 AA: axe 위반 0, 키보드만으로 전 흐름, 포커스 가두기·되돌리기, 라벨, 대비(밝게·어둡게), 터치 목표(44px 권장·최소 24px) | 전 화면 |
| 개인정보 | 식별 정보(IP·쿠키) 저장 없음, 결과 해시(`#a=`·`n=`)가 서버·통계·의견으로 새지 않음, 방침(`src/app/privacy/page.tsx`)과 실제 동작 일치 | `functions/`, `src/lib/feedback/`, `src/lib/analytics/` |
| 보안 | 어드민 전 경로 인증(인코딩 경로 `/%61dmin/` 포함), API 출처 검사·크기 제한·남용 방지, 보안 헤더(`public/_headers`) | `functions/`, `scripts/admin-site-middleware.ts` |
| 성능 | 홈 DOM(권장 1,500 이하)·HTML 크기, 느린 4G·휴대폰 CPU에서 첫 화면 | `out/index.html` |

## 점검 방법
- 로컬: `fnm exec --using=22 npm run check` → `NEXT_PUBLIC_EMPATHY=1 NEXT_PUBLIC_FEEDBACK=1 fnm exec --using=22 npm run build` → 함수까지 보려면 `npx --no-install wrangler@4 d1 migrations apply philosophy-empathy --local` 후 `npx --no-install wrangler@4 pages dev out`.
- 브라우저(띄우는 법은 [README](README.md) '브라우저를 띄울 때' 먼저): `playwright-core` + 이 컴퓨터 Chrome, 375px·1024px, light·dark. axe-core는 `/Users/hsoo3844/.claude/jobs/9ae08647/tmp/node_modules/axe-core/axe.min.js`.
- 실사이트(https://gallimgil.com, 옛 주소 https://philosophy-project.pages.dev는 301)는 **읽기만**. 공감·의견·하루 합계(`/api/count`) API에 시험 데이터를 넣지 않는다(실데이터에 섞이고, 하루 합계는 홈 질문 순서와 지인 검증 지표에 쓰인다). 쓰기 동작을 실서버에서 봐야 하면 미리보기 주소(https://drafts.philosophy-project.pages.dev)에서: 12/4부터 미리보기의 쓰기 API는 검사만 하고 D1에 쓰지 않는다(`src/lib/deploy-host.ts`).
- 배포가 실제로 반영됐는지는 CI `deploy` 작업의 '배포 뒤 확인'(`npm run verify:deploy`, 빌드 ID 대조) 로그로 본다. 어드민은 비밀번호가 없으니 인증 우회 여부(401이 나와야 함)만 본다.
- 콘텐츠는 원문 대조가 핵심: 발췌 번역 ↔ `excerpt.original`(원어) ↔ `source.location`. 의심되면 원문 위치를 근거로 적는다.

## 지난 감사(2026-12-03)에서 나온 것과 처리
- 반영됨: 테스트 필수 동의 제거, 인용 라벨 22장 수정 + `isDirectQuote` 검사, 닮음 '%' → '아주 가까움 · 82점', 공감 API Origin 없는 POST 거부, 어드민 인코딩 경로 우회(루트 미들웨어), 테스트 선택지 어감(23개 문장), 운영 용어·이름 중복·공유 취소 시 몰래 복사·꼬리말 터치 크기·보안 헤더·홈 팝업 지연 로딩(DOM 3,909 → 약 800).
- 반영하지 않기로 함: 홈 히어로의 테스트 진입점(#69에서 넣었다가 사용자 결정으로 뺌. 홈은 테스트를 이미 한 사람이 결과 링크로 들어오는 곳이 기본, 테스트 진입은 아래쪽 섹션). 다시 지적하지 않는다.
- 남은 것: CSP 전체(스크립트 제한)는 테마 초기화 인라인 스크립트·Next 인라인 데이터·GA4 때문에 아직 `frame-ancestors`·`base-uri`·`object-src`·`form-action`만. 테스트 변별은 12/4 해결(29문항, '그 사람처럼 답하면 그 사람' 24/24, `npm run self-match`).
- 12/4 운영: `RATE_SECRET` 등록·재배포 확인, Cloudflare Web Analytics 켬(비콘 주입 확인) — `docs/launch-checklist.md`. 다시 지적하지 않는다.

## 보고 형식
지적마다 한 줄 요약 → 심각도(높음·중간·낮음) → 재현(주소·화면 폭·테마·누른 순서) → 근거(스크린샷 대신 DOM·수치·원문 위치) → 제안. 사용자 결정이 필요한 것(콘텐츠 문장·방향)은 따로 묶는다.
