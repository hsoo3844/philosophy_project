# 공개 체크리스트 (2027-02-15)

M8 완료 기준. '공개 전 할 일'이 모두 체크되면 공개한다. (담당) 표시가 없으면 Claude가 한다. 마지막 갱신 2026-12-03.

## 계정·배포
- [x] Cloudflare 계정·`wrangler login` (12/2)
- [x] D1 `philosophy-empathy` 생성(APAC), `wrangler.toml`에 id (12/2)
- [x] Pages 프로젝트 `philosophy-project`, 첫 배포 → https://philosophy-project.pages.dev (12/2)
- [x] Cloudflare API 토큰 → GitHub secret `CLOUDFLARE_API_TOKEN`, 변수 `CLOUDFLARE_ACCOUNT_ID` (12/2)
- [x] 자동 배포: PR 검사 통과 → 자동 병합 → D1 마이그레이션 → 빌드 → 배포 (12/2, 동작 확인)
- [x] 배포 빌드 변수: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_EMPATHY=1`, `NEXT_PUBLIC_FEEDBACK=1`(CI 배포 단계). 연락처는 `src/lib/site.ts`의 기본값
- [x] 어드민 사이트 https://philosophy-admin.pages.dev (기본 인증, 모든 경로·401에도 보안 헤더) (12/2~12/3)
- [x] 검토용 미리보기 https://drafts.philosophy-project.pages.dev (초안 포함, 검색 제외, `npm run deploy:drafts`) (12/3)

## 이름·연락처
- [x] 서비스 이름 '갈림길' 확정 (사용자 12/2)
- [x] 연락처: 사용자 네이버 메일(`src/lib/site.ts`의 `CONTACT_EMAIL`, 12/3 Gmail에서 변경)

## 콘텐츠
- [x] 철학자 21명(12/3 시몬 베유 추가, 철학자당 카드 5장 상한), 카뮈는 저작권 확인 전까지 제외(`content/_excluded/`)
- [x] 질문 26개 모두 공개, 카드 91장 모두 공개, 철학자 24명(12/3 두 번째 전체 승인 뒤: 새 질문 5개·아퀴나스·프로이트·푸코·응원 문장. 같은 날 '남의 시선'·'비교' 질문 합침. 초안은 미리보기에만, 공개 카드가 없는 질문은 배포 목록에서 숨김)
- [x] 테스트 25문항 × 선택지 5개 검수, 계열 균형 자동 검사, 선택지 어감 다듬기(12/3)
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

## 품질
- [x] `npm run check`(타입·린트·단위 테스트·콘텐츠 검사), `npm run check:built`(빌드 결과 검사) — CI에서 PR마다
- [x] E2E(Playwright, 모바일·데스크톱) 160여 개 — CI에서 PR마다
- [x] axe 접근성: 전 화면 밝은·어두운 테마 위반 0, 키보드 조작·Esc·포커스 가두기
- [x] 404 페이지, sitemap.xml, robots.txt
- [x] 외부 감사 1·2차 지적 반영 (12/3)

## 공개 전 할 일
- [x] 실제 휴대폰(iOS Safari, Android Chrome)에서 홈·카드 팝업·테스트·결과·공유 한 번씩 — 사용자 확인 2026-12-03
- [ ] 개인정보처리방침(`/privacy/`) 검토 (사용자)
- [ ] 소개 페이지(`/about/`) 검토 (사용자)
- [ ] 방침 시행일 확정: `src/lib/site.ts`의 `PRIVACY_EFFECTIVE_DATE`(지금 2027-02-15)
- [ ] 지인 검증 키트(어드민 '지인 검증 키트')로 실사용자 테스트 5~10명, 계속 여부 기준으로 판단 (사용자 + Claude)
- [x] 인스타그램 @gal.lim.gil (2026-12-03, 꼬리말·소개 페이지 링크, JSON-LD sameAs)
- [ ] `/%61dmin/` 등 예전 어드민 셸이 Cloudflare 캐시에 남아 있지 않은지 12/10 이후 재확인
- [ ] 공개 직전 최종 감사: 접근성·보안 헤더·초안 노출(check:built)·콘텐츠 정합성·성능 다시

## 선택 (하면 좋음)
- [x] `RATE_SECRET` 비밀값 등록(공감·의견·하루 합계 상한의 솔트 강화, 사용자 결정 12/4: 등록) — 2026-12-04 사용자 등록, 재배포 뒤 `secret list`에 이름 확인·공감 POST 200 확인
- [x] Cloudflare Web Analytics 켜기(쿠키 없음) — 2026-12-04 사용자가 켬, 재배포 뒤 실사이트 HTML에 `static.cloudflareinsights.com/beacon.min.js` 주입 확인(아래 (b))
- [ ] 의견 보내기에 Cloudflare Turnstile(봇 확인) — 남용이 실제로 생기면
- [ ] 노자 초상 개선
- [ ] 테스트 변별 개선(20명 중 16명만 '그 사람처럼 답하면 그 사람', 계열 축 한계)

## 나중에 (사용자 결정 12/2)
- [ ] 도메인 구매·Pages 연결, `NEXT_PUBLIC_SITE_URL` 교체
- [ ] GA4 속성·측정 ID(`NEXT_PUBLIC_GA_ID`), 데이터 보존 2개월(방침 2번과 맞춤), 실시간 보고서로 이벤트 확인

## 공개 뒤 측정 (사용자 결정 12/4, 결정 9)
GA4는 나중에(12/2). 그 대신 개인정보를 늘리지 않는 두 가지를 함께 쓴다. 방침 1·2·4·6번에 반영됨(시행일 2027-02-15).

**(c) D1 하루 합계 카운터** — 코드 완료, 배포에 포함
- 테스트 완주·결과 공유(링크 복사·공유 창)·이미지 저장을 누르면 `POST /api/count {name}`(`functions/api/count.ts`, `src/lib/counter/handler.ts`). 한국 날짜·이름별 숫자만(`daily_count`, `migrations/0005_daily_count.sql`), 식별자 없음.
- Origin 검사 + 회선당 이름마다 하루 30번(IPv6 /48은 300번)까지만 셈(`src/lib/ratelimit/limit.ts` 재사용, 넘으면 204로 조용히 무시, 막힘은 rate_stats `count:*`).
- 켜는 조건: 공감과 같은 `NEXT_PUBLIC_EMPATHY=1` 빌드(= CI 배포).
- 보는 곳: 어드민 '의견·공감' → '하루 합계'(최근 30일, `/admin/api/counts`). 어드민은 `npm run deploy:admin`으로 갱신.
- 원격 D1 마이그레이션은 CI 배포가 자동으로 한다(비상용 수동 `npm run deploy`는 하지 않으니 그때만 `npx --yes wrangler@4 d1 migrations apply philosophy-empathy --remote` 먼저).

**(b) Cloudflare Web Analytics(쿠키 없음)** — 사용자가 대시보드에서 켬, 코드 변경 없음. **완료 2026-12-04**(재배포 뒤 비콘 주입 확인)
1. Cloudflare 대시보드 → Workers & Pages → `philosophy-project` → **Metrics** 탭 → Web Analytics **Enable**.
   (Pages가 다음 배포부터 비콘 스크립트 `static.cloudflareinsights.com/beacon.min.js`를 HTML에 자동으로 넣는다.)
2. 켠 뒤 한 번 다시 배포(`gh workflow run check.yml --ref main`)해 HTML에 비콘이 들어가게 한다.
3. 확인: 실사이트 HTML에 `cloudflareinsights` 가 있는지(`curl -s https://philosophy-project.pages.dev/ | grep -c cloudflareinsights`), 몇 분 뒤 대시보드 Web Analytics에 방문이 보이는지.
- 보안 헤더(`public/_headers`)의 CSP는 스크립트를 제한하지 않아 비콘이 막히지 않는다. 나중에 H5(CSP script-src)를 넣으면 `static.cloudflareinsights.com`(script-src)과 `cloudflareinsights.com`(connect-src)을 허용해야 한다.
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

