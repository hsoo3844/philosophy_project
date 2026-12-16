# 구현 담당 브리핑

먼저 [README.md](README.md)(프로젝트·파일 지도·명령·PR 규칙)를 읽는다. `CLAUDE.md`는 자동으로 주어진다.

## 기술 한눈에
- TypeScript 하나. Next.js 16 App Router **정적 내보내기**(`output: 'export'`, `trailingSlash: true`) + Tailwind 4 + zod 4 + Vitest 5. 서버 렌더링·API 라우트(동적)는 없다. 빌드 때 만들 수 있는 것은 `force-static` 라우트로 파일을 내보낸다(`src/app/empathy-cards.json/`, `src/app/data/q/[file]/`).
- 실시간 데이터만 Cloudflare Pages Functions(`functions/`) + D1(`philosophy-empathy`, 바인딩 `DB`). 로직은 `src/lib/<기능>/handler.ts`에 두고 가짜 DB로 단위 테스트, `functions/…`는 얇게 부르기만(`functions/api/empathy.ts` 패턴).
- 기능 켜고 끄기는 빌드 변수: `NEXT_PUBLIC_EMPATHY=1`(공감), `NEXT_PUBLIC_FEEDBACK=1`(의견). CI 배포 빌드(와 비상용 `npm run deploy`)에 들어 있다.
- 어드민은 별도 Pages 프로젝트(`philosophy-admin`). `ADMIN_SITE=1` 빌드 + `scripts/deploy-admin.sh`가 `.admin-deploy/`에 루트 미들웨어(`scripts/admin-site-middleware.ts`, 모든 경로 기본 인증)·`functions/admin/api/*`·어드민용 wrangler.toml을 모아 배포. 본 사이트 `wrangler.toml`은 건드리지 않는다.
- **새 쓰기 API는 본 D1 보호 규칙을 따를 것**(#174, 12/4): preview 환경(staging·drafts·`<해시>`)은 staging D1에 바인딩되고(`wrangler.toml` `[env.preview]`), `functions/api/*`의 POST는 `src/lib/deploy-host.ts`의 `isReadOnlyDeployment(request.url, env.D1_ENV)`면 검사만 하고 쓰지 않는다(empathy·feedback·count·verify 패턴). 쓰는 곳은 본 사이트와 staging뿐. 새 바인딩·변수는 `[env.preview]`에도 적는다(상속 안 됨). 채팅은 preview에서 늘 예시 답 모드.
- **배포 흐름(12/4 기준)**: develop에 병합되면 staging D1 마이그레이션 → 빌드 → staging 배포 → 확인(빌드 ID·`smoke/`·staging D1 쓰기) → main 승격 → `deploy` 작업이 본 D1 마이그레이션 → `npm run views:fetch`(최근 14일 질문 열람 → 홈 순서) → 빌드 → `wrangler pages deploy` → `npm run verify:deploy`(실사이트 5개 주소의 빌드 ID 대조, 다르면 실패). 토큰 secret이 비면 실패. 매일 00:05(KST) `daily-order.yml`이 main을 다시 배포한다(열람 수 반영). 그래서 **빌드 결과가 `.question-views.json` 유무에 따라 홈 순서만 달라질 수 있다**(없으면 고정 무작위 `src/lib/content/seed-order.json`, staging은 늘 이 순서). 새 질문을 더하면 `npm run seed-order`. staging 쓰기 확인은 배포 직후의 `Deployment Not Found`(404)만 최대 12번 다시 보낸다(`scripts/staging-post.ts`). 마이그레이션은 staging에 먼저 적용되므로 이미 적용된 파일은 고치지 말고 새 파일을 더한다.

## 화면 원칙(설계 문서: `docs/design.md`)
- **결론 → "왜?" → 근거** 위계. "왜?"는 `WhyButton` + `ExplainPanel`(`src/components/explain/`), `ExplainProvider` 안에서 **한 번에 하나만** 열린다. 관점 축 문장(어디서 갈리나)·인용 수준 라벨·'이 요약이 놓친 것'(`LimitsNote`)은 접지 않는다.
- 단계 늘리지 않기: 새 페이지·확인 단계보다 그 자리의 펼침. 튜토리얼 금지.
- 모바일 우선(375px), PC(1024px+)도 확인. 터치 목표 44px(`min-h-11`), 작은 링크도 최소 24px(WCAG 2.5.8).
- 색은 토큰만: `bg surface ink muted line accent accent-soft draft draft-soft`(`src/app/globals.css`). 파랑(accent)은 설명·선택에만, 주황(draft)은 주의·검수 전에만. 생각의 결 7색은 `data-school="<결 id>"`를 단 요소 안에서 `text-sc`·`bg-sc`·`bg-sc-soft`·`border-sc-line`, 정체성 표시에만 쓰고 결 이름 글자를 함께 둔다(`docs/design.md` 2장). 밝게·어둡게 둘 다 대비 확인. `opacity`로 글자를 흐리게 하지 않는다(대비 깨짐).
- 팝업은 `<dialog>` + `showModal()`(포커스 가두기·Esc 기본). 홈 질문 팝업(`QuestionModal`)은 주소를 `/q/<id>/`로 바꾸고, 닫기는 `history.back()`으로 한다.

## 자주 만지는 곳
| 하고 싶은 것 | 파일 |
| --- | --- |
| 홈 구성·카드 표면 | `src/app/page.tsx`(서버, 카드 표면 JSX), `src/components/home/HomeBrowser.tsx`(넘기기·보기 기억) |
| 질문 상세(쟁점 페이지·홈 팝업 공통) | `src/components/question/QuestionDetail.tsx` |
| 홈 팝업 내용 불러오기 | `src/components/question/LazyQuestionDetail.tsx`, `src/lib/content/question-payload.ts`, `src/app/data/q/[file]/route.ts` |
| 카드 표면·상세 | `src/components/card/CardSurface.tsx`, `CardDetail.tsx`, `EmpathyButtons.tsx` |
| 테스트 흐름·결과 | `src/components/test/TestFlow.tsx`, `ResultView.tsx`, `PeopleBlock.tsx`, `ShareButtons.tsx` |
| 점수 계산 | `src/lib/scoring/score.ts`(순수 함수), `people.ts`(코사인 유사도), `answers.ts`(짧은 링크 `#a=`) |
| 콘텐츠 규칙 검사 | `src/lib/content/validate.ts`(글자 수·`isDirectQuote`·`testBalance`) |
| 머리글·꼬리말 | `src/app/layout.tsx`, `ThemeToggle.tsx`, `feedback/FeedbackLink.tsx`(꼬리말 의견 보내기, ☰ 메뉴는 12/16 없앰) |
| 보안 헤더 | `public/_headers`(본 사이트), `scripts/deploy-admin.sh`(어드민) |
| 분석 이벤트 | `src/lib/analytics/events.ts`(GA4는 보류, 코드만) |

## 콘텐츠를 코드에서 다룰 때
- 배포 빌드에는 `status: "approved"` 카드만(`publishedCards`). 목록에는 공개 카드가 있는 질문만(`visibleTopics`). 화면에서 `content.cards`를 바로 쓰지 말 것.
- 철학 문장(후킹·해설·발췌·놓친 것)은 **카드 JSON 그대로** 쓴다. 코드나 UI 문구로 새 철학 문장을 만들지 않는다.
- 카드 글자 수: 후킹 25 · 배경 200 · 해설 400 · 발췌(한국어) 60. 인용 수준: `direct`(직접 인용)는 후킹 어절이 발췌 번역에 같은 순서로 모두 있을 때만(`isDirectQuote`), 풀어 쓰면 `paraphrase`(의역), 요약이면 `interpretation`(해석).
- 테스트 선택지 점수 합 2, 계열별 최대 점수 균형(±15%). 문항·성향을 바꾸면 `npm run simulate`로 분포 확인.
- 결과 링크의 `#a=…&n=…`에는 답과 닉네임이 있다. 서버·통계·의견에 보내지 않는다(해시는 서버로 안 감).

## 확인 방법
1. `fnm exec --using=22 npm run check`
2. `NEXT_PUBLIC_EMPATHY=1 NEXT_PUBLIC_FEEDBACK=1 fnm exec --using=22 npm run build`
3. 함수까지: `npx --no-install wrangler@4 d1 migrations apply philosophy-empathy --local` → `npx --no-install wrangler@4 pages dev out --port 8788`(로컬 D1, 원격 아님). 어드민 함수는 `.dev.vars`에 시험용 `ADMIN_USER`·`ADMIN_PASSWORD`(커밋 금지, 끝나면 지우기).
4. 브라우저(띄우는 법은 [README](README.md) '브라우저를 띄울 때' 먼저): `playwright-core`(프로젝트 devDependency) + 이 컴퓨터 Chrome(`executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"`). 375px·1024px, `colorScheme` light·dark. axe-core는 `/Users/hsoo3844/.claude/jobs/9ae08647/tmp/node_modules/axe-core/axe.min.js`를 `addScriptTag`로 넣는다. axe 위반 0, 콘솔 에러 0이 기준.
5. 임시 점검 스크립트는 `.wrangler/` 같은 git 무시 폴더에 두고, 끝나면 지운다. 빌드 결과 복사본을 저장소 안에 두면 린트가 그걸 검사하니 `/tmp`에.

## D1 데이터 보관·복구(계획서 I4, 2026-12-07 코드 대조)
- 지우는 곳: 각 인스턴스가 그날(KST) 처음 받은 쓰기 요청 때 `src/lib/ratelimit/limit.ts`의 정리 → `rate_limit`·`rate_salt` 지난날 것, `rate_stats` 14일 지난 것, `feedback`·`verify_response` 365일 지난 것(`FEEDBACK_RETENTION_DAYS`·`VERIFY_RETENTION_DAYS`). 의견·검증 응답을 새로 받을 때도 같은 기준으로 한 번 더 지운다(`feedback/handler.ts`·`verify/handler.ts`). 방침 2번(1년)과 같다.
- 지우지 않는 곳(식별자 없는 숫자라 방침상 기간 없음): `empathy`(카드별 공감 수), `daily_count`(날짜×이름 숫자, 4주 점검·지인 검증 기간 비교에 씀).
- 한계: 정리는 쓰기 요청이 와야 돈다. 사이트에 쓰기가 하루도 없으면 그날은 안 지워지고, 다음 쓰기 때 한꺼번에 지워진다(쓰기가 없으면 새로 쌓이는 것도 없음).
- 복구: D1 Time Travel은 늘 켜져 있고 추가 비용 없음. 무료 플랜은 최근 7일(유료 30일) 안의 어느 분으로든 되돌린다. 되돌리기는 DB를 그 자리에서 덮어쓰므로 **메인 담당만, 사용자 확인 뒤**:
  1. 시점 책갈피: `npx --yes wrangler@4 d1 time-travel info philosophy-empathy --timestamp=<유닉스 초 또는 RFC3339>`(지금 책갈피는 `--timestamp` 없이)
  2. 되돌리기: `npx --yes wrangler@4 d1 time-travel restore philosophy-empathy --bookmark=<책갈피>`(또는 `--timestamp=…`). 진행 중 쿼리는 취소된다.
  3. 되돌린 것을 취소: restore가 찍어 주는 '이전 책갈피'로 다시 restore(보관 기간 안에서만). 10분에 10번까지.
  4. 전제: `wrangler d1 info philosophy-empathy`에 `version: production`(새 저장소). staging은 `philosophy-empathy-staging`으로 같은 명령.
  - 근거: Cloudflare 문서 D1 Time Travel·Limits(2026-11 갱신본, 12/7 확인).

## 하지 말 것
- `npm run deploy`, `npm run deploy:admin`, `wrangler … --remote` 실행(메인 담당 몫). 마이그레이션 파일은 만들되 원격 적용은 병합 시 CI가 한다.
- 사용자 검수가 필요한 변경(콘텐츠 문장·테스트 문항·사용자 몫 결정)을 일반 PR로 올리기(자동 병합·자동 배포됨 → Draft로).
- IP·쿠키 등 식별 정보 저장, 공감 수 홈 노출·정렬 사용.
- 전역 `node`/`npm` 직접 실행(깨져 있음).
