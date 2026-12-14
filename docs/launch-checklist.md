# 공개 체크리스트 (2027-02-15)

M8 완료 기준. '공개 전 할 일'이 모두 체크되면 공개한다. (담당) 표시가 없으면 Claude가 한다. 마지막 갱신 2026-12-07.

## 계정·배포
- [x] Cloudflare 계정·`wrangler login` (12/2)
- [x] D1 `philosophy-empathy` 생성(APAC), `wrangler.toml`에 id (12/2)
- [x] Pages 프로젝트 `philosophy-project`, 첫 배포 → https://philosophy-project.pages.dev (12/2). 공식 주소는 https://gallimgil.com(12/14, custom domain, pages.dev 본 주소는 301)
- [x] Cloudflare API 토큰 → GitHub secret `CLOUDFLARE_API_TOKEN`, 변수 `CLOUDFLARE_ACCOUNT_ID` (12/2)
- [x] 자동 배포: (12/4부터 브랜치 운영) PR → develop 검사 통과·자동 병합 → staging 배포·확인 → main 승격 → `deploy` 작업(D1 마이그레이션 → 질문 열람 수 읽기 `npm run views:fetch` → 빌드 → `wrangler pages deploy` → `npm run verify:deploy`) (12/2 처음, 12/4 복구·강화)
  - 12/4: 토큰 secret이 비면 '건너뜀(성공)'이 아니라 실패로 끝남(#163, 빈 secret이 등록돼 배포가 조용히 빠지던 문제). 문서만 바뀐 PR(`docs/`·루트 `.md`)은 배포하지 않음. 수동 배포는 `gh workflow run check.yml --ref main`(늘 배포).
  - `npm run verify:deploy`(`scripts/verify-deploy.ts`, #165): 방금 빌드한 `.next/BUILD_ID`가 실사이트 주요 주소 5개(홈·질문·테스트·결과·의견) HTML에 들어 있는지 10초 간격 최대 12번 확인, 다르면 실패. 비상용 `npm run deploy`도 끝에 실행.
  - 확인 2026-12-04: #186 병합 실행(check → deploy 성공, '배포 확인 통과: 주소 5개 모두 빌드 …').
- [x] 매일 예약 배포 `.github/workflows/daily-order.yml`: 매일 00:05(KST, cron `5 15 * * *` UTC)에 main을 `views:fetch` → 빌드 → 배포 → `verify:deploy`. 홈 질문 순서(최근 14일 열람 수, 사용자 결정 12/4)를 반영. check.yml 배포와 같은 `deploy-production` 묶음이라 겹치지 않음. 수동 `gh workflow run daily-order.yml --ref main` (12/4 수동 실행 성공, 예약 실행은 아직 확인 전). 12/4부터 홈 '오늘의 한 문장'을 빌드한 날 것으로 HTML에 미리 그려서(LCP) 03:00에서 00:05로 당김. 예약이 늦거나 실패해도 브라우저가 방문한 날의 문장으로 바꿈
- [x] 배포 빌드 변수: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_EMPATHY=1`, `NEXT_PUBLIC_FEEDBACK=1`(CI 배포 단계). 연락처는 `src/lib/site.ts`의 기본값
- [ ] **Actions 분 한도 초과 시 비상 배포**(12/7 정리, 비공개 저장소 무료 월 2,000분. 한도를 넘으면 `check`·배포·예약 배포가 시작되지 않거나 실패하고 자동 병합·승격도 멈춘다)
  1. 상태: 저장소 Settings → Billing and plans → Usage(사용자 몫. `gh api` 청구 API는 user 범위 토큰이 필요해 에이전트는 못 읽음). 매월 1일에 분이 초기화된다.
  2. PR 병합: 자동 병합이 멈추므로 사람이 병합한다(`gh pr merge <번호> --merge`). 검사가 안 돌았으니 먼저 로컬에서 `npm run check`·`npm run build:e2e && npm run check:built`를 통과시킨다. develop → main 승격 PR도 사람이 병합(main 직접 push는 금지 그대로).
  3. **본 D1 마이그레이션을 먼저**: `npm run deploy`는 원격 D1 마이그레이션을 하지 않는다. `git diff <마지막 배포 커밋> origin/main -- migrations/`에 새 파일이 있으면 배포 전에 `npx --yes wrangler@4 d1 migrations apply philosophy-empathy --remote`(이 컴퓨터의 `wrangler login`으로. staging D1은 건드리지 않음). 이미 적용된 것은 건너뛴다. 새 마이그레이션이 없으면 생략.
  4. 배포(main 최신에서): `git switch main && git pull && fnm exec --using=22 npm ci && fnm exec --using=22 npm run check && fnm exec --using=22 npm run deploy` → 빌드(공감·의견 켬) → `wrangler pages deploy out --branch main` → `verify:deploy`(실사이트 5개 주소가 방금 빌드 ID를 담았는지, 실패하면 주소가 찍힘). CI 배포와 달리 `views:fetch`를 하지 않으므로 홈 질문 순서는 고정 무작위(열람 순 아님)이고 커밋 해시 메타도 없다. 열람 순을 맞추려면 `npm run deploy` 직전에 `npm run views:fetch`(원격 D1 읽기).
  5. 한계: 예약 배포(`daily-order`, 매일 00:05 KST)도 멈추므로 홈 질문 순서·'오늘의 한 문장'(브라우저가 방문한 날 것으로 바꿔 줌)이 갱신되지 않을 뿐 사이트는 그대로 뜬다. staging 배포·확인·main 승격 흐름은 수동으로 대신할 수 없으니(승격 PR의 사람 병합이 대신) 한도가 풀리면 `gh workflow run check.yml --ref main`으로 CI 배포를 한 번 돌려 상태를 맞춘다.
  6. 분이 모자라 CI를 못 돌리는 동안 `AUTO_PROMOTE`·`hold`는 바꾸지 않는다(자동 승격은 CI가 돌 때만 동작하니 영향 없음).
- [x] 어드민 사이트 https://philosophy-admin.pages.dev (기본 인증, 모든 경로·401에도 보안 헤더) (12/2~12/3)
- [x] staging D1 `philosophy-empathy-staging` 생성(APAC, 무료 플랜, 12/4 사용자 승인) · preview 환경 전체가 이 DB에 바인딩(`wrangler.toml` `[env.preview]`)
- [x] 검토용 미리보기 https://drafts.philosophy-project.pages.dev (초안 포함, 검색 제외, `npm run deploy:drafts`) (12/3)
  - 12/4 읽기 전용(#174, 사용자 승인, 이후 preview D1은 staging으로 분리 — drafts 주소는 계속 읽기 전용): 당시 미리보기도 본 사이트와 같은 D1에 바인딩돼 있어, 미리보기 주소(`drafts.`·`<해시>.philosophy-project.pages.dev`)의 쓰기 API(공감·의견·하루 합계·채팅)는 요청 검사만 하고 D1에 쓰지 않음(`src/lib/deploy-host.ts`의 `isPreviewDeployment`). 공감 수 조회는 실서비스 값을 읽기만.

## 이름·연락처
- [x] 서비스 이름 '갈림길' 확정 (사용자 12/2)
- [x] 연락처: 사용자 네이버 메일(`src/lib/site.ts`의 `CONTACT_EMAIL`, 12/3 Gmail에서 변경)

## 콘텐츠
- [x] 철학자당 카드 5장 상한(12/3), 카뮈는 저작권 확인 전까지 제외(`content/_excluded/`)
- [x] 질문 26개 모두 공개, 카드 91장 모두 공개(12/3 기준, 현재 99장은 다음 줄), 철학자 24명(12/3 두 번째 전체 승인 뒤: 새 질문 5개·아퀴나스·프로이트·푸코·응원 문장. 같은 날 '남의 시선'·'비교' 질문 합침. 초안은 미리보기에만, 공개 카드가 없는 질문은 배포 목록에서 숨김)
- [x] 12/4 기준: 질문 26개·카드 99장 모두 공개(보강 카드 8장 승인 12/4), 철학자 24명
- [x] 테스트 v3: 29문항 × 선택지 4개(12/3 28문항 일상 언어로 재작성, 12/4 아퀴나스 변별 문항 t29 추가, 선지 화면 순서 고정 섞기·결과 링크 4판). 계열 균형 자동 검사. 자기 일치 24/24, 무작위 최다 8.9%(#167)
- [x] 원문 대조·정정 기록 페이지 `/corrections/`(12/3)
- [x] 공감 버튼 문구 "나랑 비슷해 / 나랑 달라" (11/30)
- [x] 검수 대기 카드(초안 17장) 검수 — 사용자 승인 2026-12-03 ("전부 ㄱㅊ", 시몬 베유 심화 포함)
- [x] 성장 콘텐츠(오늘 해 볼 것·지금 묻는 질문·건네는 한마디·이 사람도 흔들렸다, 21명분 158항목) 검수 — 사용자 승인 2026-12-03
- [ ] (나중에) 카뮈 저작권 확인 후 `content/_excluded/`에서 되돌리기

## 기능 (12/3까지 완료)
- [x] 결과 화면: 가장 닮은 철학자(등급 먼저) → 생각 스타일 → 근거(점수 준 내 답), 공개 카드가 있는 철학자만 결과 후보
- [x] 공유: 링크·결과 이미지(9:16)·카드 '원문 한 장' 이미지, 공유 창을 닫으면 아무것도 안 함
- [x] 링크 미리보기(OG) 이미지: 철학자·질문별 (`npm run og`), JSON-LD·사이트맵
- [x] 의견 보내기(새 질문 제안 포함) + 어드민 의견·공감 대시보드
- [x] 남용 방지: 공감·의견 API 출처 검사·크기 제한·회선당 하루 상한(IP 저장 없음)
- [x] 보안 헤더(본 사이트·어드민), 본 빌드에 `/admin` 없음
- [x] 성장 콘텐츠 화면·스키마(승인 항목만 보임)
- [x] 12/4 결과 화면: 결론 카드 한 화면(375×812), '흔들리는 지점'(서로 당기는 결이 함께 두드러질 때), '지난 결과와 비교'(이 기기에만 저장·지우기), 공유 줄 [이미지 저장][결과 공유] 늘 보임 + 공유받은 결과에 '나도 테스트 해 보기'
- [x] 12/4 홈 질문 순서: 처음엔 고정 무작위, 최근 14일 열람 합계가 질문당 평균 20회를 넘으면 많이 연 순(매일 예약 배포로 반영)

## 품질
- [x] `npm run check`(타입·린트·단위 테스트·콘텐츠 검사), `npm run check:built`(빌드 결과 검사) — CI에서 PR마다
- [x] E2E(Playwright, 모바일·데스크톱, `e2e/*.spec.ts` 19개 파일) — CI에서 사이트에 영향 있는 PR마다(문서만 바뀐 PR은 검사만)
- [x] axe 접근성: 전 화면 밝은·어두운 테마 위반 0, 키보드 조작·Esc·포커스 가두기
- [x] 404 페이지, sitemap.xml, robots.txt
- [x] 외부 감사 1·2차 지적 반영 (12/3)

## 공개 전 할 일
- [ ] **develop → main 자동 승격 끄기**(개발 단계 한정, 사용자 12/4): `gh variable set AUTO_PROMOTE --body off --repo hsoo3844/philosophy_project`. 끄면 staging 확인 뒤 `develop → main` PR만 만들어지고 사용자가 확인해 병합한다. 확인: 다음 develop 병합 실행의 '자동 승격이 꺼져 있습니다' 알림. 다시 켜기는 `--body on`. (사용자 + Claude)
- [x] 실제 휴대폰(iOS Safari, Android Chrome)에서 홈·카드 팝업·테스트·결과·공유 한 번씩 — 사용자 확인 2026-12-03
- [ ] 개인정보처리방침(`/privacy/`) 검토 (사용자)
- [ ] 소개 페이지(`/about/`) 검토 (사용자)
- [x] 방침 시행일: `src/lib/site.ts`의 `PRIVACY_EFFECTIVE_DATE` 2027-02-15 유지 (사용자 결정 12/4)
- [ ] 지인 검증 1차 2026-12-14 ~ 12-27: 어드민 '지인 검증'의 부탁 메시지(링크 `/verify/`)를 실사용자 5~10명에게 보내고 응답을 어드민에서 읽음(`verify_response`, 1년 보관), 계속 여부 기준 5개(설명 가능성·인용 수준 절반 이상, 닮음·공유 평균 3.5점, 같은 곳 3명 막힘)로 판단. 끝나면 어드민 '하루 합계'의 '지인 검증 1차' 기간 버튼으로 그 기간 숫자를 함께 기록 (사용자 + Claude)
- [x] 인스타그램 @gal.lim.gil (2026-12-03, 꼬리말·소개 페이지 링크, JSON-LD sameAs)
- [ ] `/%61dmin/` 등 예전 어드민 셸이 Cloudflare 캐시에 남아 있지 않은지 12/10 이후 재확인
- [ ] 공개 직전 최종 감사: 접근성·보안 헤더·초안 노출(check:built)·콘텐츠 정합성·성능 다시

## 선택 (하면 좋음)
- [x] `RATE_SECRET` 비밀값 등록(공감·의견·하루 합계 상한의 솔트 강화, 사용자 결정 12/4: 등록) — 2026-12-04 사용자 등록, 재배포 뒤 `secret list`에 이름 확인·공감 POST 200 확인
- [x] Cloudflare Web Analytics 켜기(쿠키 없음) — 2026-12-04 사용자가 켬, 재배포 뒤 실사이트 HTML에 `static.cloudflareinsights.com/beacon.min.js` 주입 확인(아래 (b))
- [ ] 의견 보내기에 Cloudflare Turnstile(봇 확인) — 남용이 실제로 생기면
- [ ] 노자 초상 개선
- [x] 테스트 변별 개선: '그 사람처럼 답하면 그 사람' 24/24 (12/4, t29 + 아퀴나스 성향 조정)

## 나중에 (사용자 결정 12/2)
- [x] 도메인 구매·Pages 연결, `NEXT_PUBLIC_SITE_URL` 교체 — gallimgil.com 구매(12/7)·Pages custom domain 연결 → 공식 주소 전환(12/14 사용자 결정 "주소 gallimgil.com 통일"): canonical·og·sitemap·JSON-LD가 gallimgil.com, 본 pages.dev 주소의 화면 요청은 `functions/_middleware.ts`가 같은 경로로 301(미리보기 별칭·`/api/*` 제외, 정적 파일은 `public/_routes.json`에서 함수 호출 제외)
- [ ] 푸코 초상: 사용자 지정 사진으로 교체(12/7, 1970년 미국판 『The Order of Things』 표지 사진, 제리 바우어 1934–2010을 연필 소묘로), 권리 상태 미국에서만 PD(PD-US-dust-jacket)·미국 밖은 보호 중일 수 있음(위험 중간) — 권리자 연락 시 재확인. 베유 사진은 확정 판결 없는 PD-ID-France 근거라 더 확실한 원본·유족 허락이 생기면 교체
- [ ] GA4 속성·측정 ID(`NEXT_PUBLIC_GA_ID`), 데이터 보존 2개월(방침 2번과 맞춤), 실시간 보고서로 이벤트 확인 · CSP에 gtag 허용·맞춤 정의 등록(목록 `docs/analytics.md`, 12/9)

## 공개 뒤 측정 (사용자 결정 12/4, 결정 9)
GA4는 나중에(12/2). 그 대신 개인정보를 늘리지 않는 두 가지를 함께 쓴다. 방침 1·2·4·6번에 반영됨(시행일 2027-02-15).

**(c) D1 하루 합계 카운터** — 코드 완료, 배포에 포함
- 테스트 완주·결과 공유(링크 복사·공유 창)·이미지 저장을 누르면 `POST /api/count {name}`(`functions/api/count.ts`, `src/lib/counter/handler.ts`). 한국 날짜·이름별 숫자만(`daily_count`, `migrations/0005_daily_count.sql`), 식별자 없음.
- Origin 검사 + 회선당 이름마다 하루 30번(IPv6 /48은 300번)까지만 셈(`src/lib/ratelimit/limit.ts` 재사용, 넘으면 204로 조용히 무시, 막힘은 rate_stats `count:*`).
- 켜는 조건: 공감과 같은 `NEXT_PUBLIC_EMPATHY=1` 빌드(= CI 배포).
- 질문 열람(12/4): 같은 표에 `q:<질문 id>`(같은 탭의 같은 질문은 한 번), 회선당 하루 질문 합쳐 200번까지. 홈 질문 순서에 쓴다.
- 보는 곳: 어드민 '의견·공감' → '하루 합계'·'질문별 열람'(기본 최근 30일 / 열람은 최근 14일, `/admin/api/counts`). 기간 버튼('지인 검증 1차 12/14~12/27')이나 날짜 두 개로 지난 기간(최대 92일)도 본다(`?from=&to=`, 12/4). 행은 지우지 않으므로 기간이 지나도 볼 수 있다. 어드민은 `npm run deploy:admin`으로 갱신.
- 4주 점검(K2, 2026-12-07): 어드민 '4주 점검' 섹션이 공개 4주(2027-02-15 ~ 03-14) 숫자를 한 장으로 모은다(`/admin/api/review`): 하루 합계·질문 열람 합계, 의견·새 질문 제안 수, 공감 누적(날짜 없음), 남용 제한 통과·막힘(14일만 보관). 방문 수(Web Analytics)·SNS 숫자는 직접 적는 칸. '보고서용 글 복사'로 3/15 점검 문서에 붙인다. **어드민은 본 사이트 배포와 따로라 `npm run deploy:admin`(메인 담당)을 해야 이 섹션이 생긴다.**
- 원격 D1 마이그레이션은 CI 배포가 자동으로 한다(비상용 수동 `npm run deploy`는 하지 않으니 그때만 `npx --yes wrangler@4 d1 migrations apply philosophy-empathy --remote` 먼저).

**(b) Cloudflare Web Analytics(쿠키 없음)** — 사용자가 대시보드에서 켬, 코드 변경 없음. **완료 2026-12-04**(재배포 뒤 비콘 주입 확인)
1. Cloudflare 대시보드 → Workers & Pages → `philosophy-project` → **Metrics** 탭 → Web Analytics **Enable**.
   (Pages가 다음 배포부터 비콘 스크립트 `static.cloudflareinsights.com/beacon.min.js`를 HTML에 자동으로 넣는다.)
2. 켠 뒤 한 번 다시 배포(`gh workflow run check.yml --ref main`)해 HTML에 비콘이 들어가게 한다.
3. 확인: 실사이트 HTML에 `cloudflareinsights` 가 있는지(`curl -s https://gallimgil.com/ | grep -c cloudflareinsights`), 몇 분 뒤 대시보드 Web Analytics에 방문이 보이는지.
- CSP(H5, 2026-12-07): 스크립트는 이 사이트 + 페이지마다 인라인 스크립트 해시 + `https://static.cloudflareinsights.com`만 실행된다(빌드 뒤 HTML의 `<meta>` CSP, `scripts/csp-lib.ts`, `npm run build`·`build:e2e` 뒤 자동). 브라우저 연결은 `public/_headers`의 `connect-src 'self' https://cloudflareinsights.com`(비콘 수집 주소). `npm run check:built`가 모든 HTML의 해시·허용 범위를 확인한다. 새 바깥 스크립트·연결을 붙이면 `SCRIPT_SOURCES`·`_headers`에 정확한 호스트만 더한다.
- H5 첫 배포 뒤 한 번 확인: 실사이트 개발자 도구 콘솔에 CSP 위반이 없고, 몇 분 뒤 Web Analytics에 방문이 계속 들어오는지.
- 어드민(`philosophy-admin`)에는 켜지 않는다.

## 비밀값 RATE_SECRET (사용자 결정 12/4: 등록)
하루 상한 해시(공감·의견·하루 합계)의 솔트에 섞는 값. 없어도 동작하지만, 있으면 D1 내용만으로는 그날 안에도 회선 해시를 되돌릴 수 없다.
1. 본인 터미널에서(값이 대화·저장소에 남지 않게):
   `openssl rand -hex 32 | npx --yes wrangler@4 pages secret put RATE_SECRET --project-name philosophy-project`
   (직접 붙여 넣으려면 `npx --yes wrangler@4 pages secret put RATE_SECRET --project-name philosophy-project` 후 입력)
2. **다시 배포해야 적용된다**: Pages 비밀값은 다음 배포부터 함수에 들어간다 → `gh workflow run check.yml --ref main`(CI 배포).
3. 확인:
   - 등록: `npx --yes wrangler@4 pages secret list --project-name philosophy-project`에 `RATE_SECRET`이 보임(값은 안 보임).
   - 동작: 배포 뒤 카드 공감을 한 번 누르고 어드민 '남용 제한' 표의 그날 공감 통과 수가 늘면 정상(해시 계산이 실패하면 API가 500으로 실패해 늘지 않는다).
   - 그날 중간에 등록하면 그날 상한 횟수가 새로 시작된다(해시가 바뀜). 개인정보 쪽 영향은 없다.
- 바꿀 때도 같은 명령으로 덮어쓰고 다시 배포. 값은 저장소·대화에 적지 않는다.

