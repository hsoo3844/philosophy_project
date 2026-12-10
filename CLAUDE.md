# 비교 철학 웹 (개인 프로젝트)

2030 청년이 일상 질문 하나에 대한 여러 철학자의 관점을 나란히 비교해 보는 웹 서비스. 서비스 이름 "갈림길"(2026-12-02 확정, `src/lib/site.ts`의 `SITE_NAME`), 부제 "같은 질문, 다른 철학자". 혼자 하는 자유 개인 프로젝트이고 수익 목적이 아니다(광고로 운영비만 충당).

## 새 대화를 시작하면
1. 이 파일 → `docs/dev-plan.md`(마일스톤·완료 기준) 순서로 읽는다.
2. `git fetch && git switch -c feat/<작업명> origin/develop` 으로 최신 develop에서 브랜치를 딴다(브랜치 운영은 아래 '운영·배포').
3. 아래 "현재 상태"의 다음 작업부터 진행하고, 끝나면 이 파일의 "현재 상태"를 갱신해 같은 PR에 넣는다.

## 현재 상태 (2026-12-10)
- 1단계(이지선다) 테스트(12/8 사용자 요청, 브랜치 `feat/quick-test` → 12/10 `feat/quick-test-launch`로 본 사이트 반영, 사용자 "이지선다 테스트 접근 방법도 만들어놔"): `/test/quick/`(noindex·사이트맵 제외 유지, '초안' 표시 그대로, 12/10 사용자 "테스트 기본을 이지선다로"·"메인 페이지의 테스트 링크도 이지선다로"(브랜치 `feat/test-default-quick`): `/test/` 기본 시작 화면(`TestPick`)의 주 버튼 '시작하기' → `/test/quick/`, 자세한 테스트(29문항)는 아래 조용한 버튼 → `/test/#full`(닉네임 화면, 해시라 옛 `/test/`·결과 링크 그대로), 홈 아래쪽 '테스트 시작'·생각 스타일 팝업 버튼도 `/test/quick/`, 화면 이름은 '이지선다 테스트'(옛 '1단계 테스트'), 자세한 테스트로 바로 가는 곳은 `#full`(결말 '자세한 테스트로 더 알아보기'·내 결과 '테스트 다시 하기'·지인 검증 띠), 닮은 철학자 후보는 `getContent` = 활성 10명·남은 질문 카드만, 시간 기록은 아직 안 붙임. 12/10 모바일 끌기 수정(브랜치 `feat/quick-drag-lock`): 끌기를 장면 칸 전체에서 받고 그 칸은 `touch-action: none`·플레이 중 `overscroll-behavior-y: none` → 끌 때 페이지가 위아래로 움직이지 않음, 카드는 가로로만. 12/10 사용자 요청 셋(브랜치 `feat/quick-story-legible`): 카드 위 이야기 문장 17 → 19px·줄마다 진한 띠(본문색 바탕에 종이색 글자, 대비 15:1/14:1) · 장면 컷 세 장면 → 두 장면(행동 → 결과, 장면 0.46 → 0.8초, 컷 1.88 → 2.1초, `kit.ts`) · 결과에 닿으면 답을 이 탭 sessionStorage에 두어 결과 안 링크로 나갔다 뒤로 오면 같은 결과·스크롤(`quick-result:v1`, '처음부터 다시 걷기'·'출발하기'가 지움). 12/10 길·미지의 끝(브랜치 `feat/quick-road-fade`): 길 삼각형 대신 멀수록 가늘고 옅은 선·소실점 흐림, 길 끝 하얀 안개 벽이 진행도 세제곱으로 다가옴(`DepthScene` `endFrac`)) 카드 15장 좌우 스와이프(끌기·버튼·←/→) + 1인칭 깊이 장면(넘길 때마다 화면 안쪽으로 한 걸음, `DepthScene`) + 카드(폭 80%·140px)가 멈추면 종이색 흐림 막 55% + 길 위 캐릭터 상반신(카드마다 나이를 먹음: 6살 → 80살, `age.ts`; 넘기면 옆모습으로 돌아서 그 답의 결과 이야기를 세 장면 컷(약 1.9초 + 카드 0.4초, 12/8 v11, 소품·이동, 누르거나 넘기면 건너뜀)으로 연기한 뒤 걷고, 고른 답의 물건이 남음: 카드 한쪽마다 `pose`·`look`, 성향으로 바뀌는 부분 없음, 물건마다 유효 기간(수면 모자는 다음 카드까지 등, `LASTS`), 끝 모습 102가지·방금 물건 보임 100%, 노년 지팡이 늘 보임, 연필 일러스트 세부, `RoadCharacter`/`look.ts`/`poses.ts`) + 답 버튼 아래 '← 이전 카드'(Backspace/↑·브라우저 뒤로, 1번 카드면 '처음으로' = 준비 화면, 플레이 중 모바일 아래 탭 숨김) + 답 = 양쪽 행동 문장(12/9 스토리 v2 `docs/content/quick-story-v2.md`: 오른쪽 나서는 쪽·왼쪽 머무는 쪽, 버튼·끌기 힌트·aria 모두 행동 문장, 이야기 줄 17px) + 닉네임(선택 10자, localStorage만, 2단계와 값 공유 안 함), 문구는 설명 최소·근거는 펼침 안, 갈래 4개, 결말 62개(섞인 7·뚜렷한 42·짙은 7·히든 6, 비율은 2^15 길 전수), 닮은 철학자는 2단계 계산 재사용, 기록 없음. 개발용 결말 바로가기 `SHOW_ENDING_SHORTCUTS`(`src/lib/quick/dev.ts`, 공개 전 false). 설계·표 `docs/content/quick-test.md`, 분포 `npm run simulate:quick`.
- 문장 추천 배치·끌기(12/10 사용자 "아래쪽 정렬이라 이상해·드래그로도 넘기게·화살표는 박스 바깥·이름은 오른쪽 아래", 브랜치 `feat/quote-drag-layout`): 문장은 고정 높이 칸 세로 가운데, 제목 줄은 '문장 추천'만, 말한 사람은 상자 오른쪽 아래 '— 니체'(링크 이름에 포함, 보이는 줄은 aria-hidden). 화살표는 상자 양옆 바깥(모바일은 본문 여백 8px를 빌려 화면 안, 1024px 이상은 본문 칸 밖), 문장 폭은 예전과 같아 고정 높이 그대로. Pointer Events 끌기(터치·마우스): 따라 움직이고 폭 20% 또는 빠른 튕김이면 넘김(`recommend.ts`의 `dragStep`), 끈 뒤 클릭 무시, `touch-pan-y`·글자 선택 없음, 동작 줄이기면 따라오지 않음.
- 통합 반영(12/10 사용자 "서비스 반영하셈, 앞으론 미리보기 없이 다 서비스 반영", 브랜치 `feat/combined-1210` = 미리보기 `preview/combined`): 아래 철학자 10명·시간 기록과 문장 추천을 합쳐 본 사이트로. 합칠 때 고친 것 ① `recommendPool`이 `ACTIVE_PEOPLE`·남은 질문으로 거름(`dailyPayload`가 거쳐 홈 첫 문장과 `/data/daily.json`이 같은 목록, `DailyItem.thinker`) ② 시간 기록 상한 상수를 `analytics/timing.ts`로(화면 번들에 `content/test.json`이 실려 숨긴 질문 id가 새던 것). 12/9 사용자 요청 4건: 생각의 결 라벨 제거(생각 스타일 팝업·카드 칩·철학자 머리, `SchoolChip` 삭제, 결 이름은 철학자 페이지 성향 설명 줄에만) · 거의 흑백(색 토큰을 같은 상대 휘도의 채도 6% 이하로, 대비 그대로, 카드·OG 이미지 다시 그림, 초상·로고는 그대로) · 문장 추천 좌우 전환(`animate-slide-next/prev`)·머리 줄은 이름만 · 홈 '카드 | 철학자' 토글 제거(보기 값 cards·list만, 철학자는 아래 탭).
- 철학자 10명 프로토타입(12/9 사용자 결정 B "인기순 + 생각의 결 7개마다 최소 1명", 브랜치 `feat/philosophers-10`, 미리보기만): 한국어 위키백과 12개월 조회수 상위 10명에서 빈 결을 그 결 최상위(노자·에피쿠로스)로 채우고 가장 몰린 결의 하위(소크라테스·플라톤)를 뺌 → 이어서 서로 너무 닮은 함께와 관계 3명 중 아리스토텔레스를 빼고 그 밖 결 최상위 원효를 넣음(사용자 12/9) → 정약용·붓다·공자·쇼펜하우어·니체·칸트·프로이트·노자·에피쿠로스·원효(표·측정 `docs/content/philosophers-popularity-2026-12.md`). 14명은 숨김. 설정 한 곳 `src/lib/people/active.ts`의 `ACTIVE_PEOPLE`(`null`이면 원래대로), `getContent`가 `activeContent`로 거름(카드·심화·성장·응원·개념 풀이·명언 항목·결 명단·갈래·echo). 숨긴 사람의 `/result/<id>/`는 옛 주소처럼 다시 계산, 철학자 페이지는 없음. 관점(카드 있는 갈래)이 2개 미만인 질문은 카드와 함께 숨김(사용자 12/9 "소수 정예로", 28 → 12개, 같은 `activeContent`). 콘텐츠 파일·검사는 24명 그대로.
- 시간 기록(12/9, 브랜치 `feat/timing-logs`, 사용자 결정 "페이지 점유·문항 응답·테스트 전체 시간" + 12/9 승인 "우리 D1에, 회차 무작위 번호, IP·답·닉네임 없음, 90일 삭제"): `page_time`(화면별 활성 체류, 결과는 스크롤 구간)·`question_time`(문항 id·순번·ms·바꾼 횟수)·`test_complete`(전체 ms)를 sendBeacon으로 `/api/timing` → D1 `timing_log`(`migrations/0007`, 원격 미적용). 탭이 보이는 동안만·상한 30분(`src/lib/analytics/timing.ts`), 90일 삭제는 `limit.ts` daySalt. GA4로는 안 보냄(측정 ID 없음). 표·확인 쿼리·1단계 테스트 붙일 곳 `docs/analytics.md`. 방침 1·2·4·5·6번 반영.
- 탭·뒤로 가기(12/7, PR `back-nav-polish`): ① 팝업 안 링크로 갔다가 뒤로 오면 팝업이 같은 내용·펼친 카드·스크롤로 다시 열림(신고 "메인 → 카드 → 철학자 뒤로 가면 메인으로", `RouteDialog`의 `restoreKey` + history.state, 질문·결과·'그 말, 진짜?'·개념 사전 팝업, 회귀 `e2e/back-restore.spec.ts`) ② 늘 보이는 탭 5개 질문·테스트·명언 출처·철학자·개념 사전(사용자 12/7, `SiteTabs`, 모바일 아래 고정 바·데스크톱 머리글 아래 줄, `e2e/tabs.spec.ts`), ☰ 메뉴는 부수 길만 ③ 개념 사전 `/concepts/`(목록 → 팝업, 단독 페이지·사이트맵) ④ 홈 '읽는 법' 화살표 나열 → 문장, 탭 페이지 첫머리 '무엇·어떤 자료' 한 줄. 결과 화면도 모바일 탭 바가 늘 보임(사용자 12/7 결정 C, PR `result-tabbar`): 결론 카드 간격만 줄여 375×812에서 '왜 이 결과?'가 바 위끝 8px 위(24명·랜덤·self-match 답, 글자 115%로도, `e2e/result-fit.spec.ts`).
- 12/7 정리(브랜치 `feat/sweep-1207`): GitHub Actions 공식 action을 Node 24 메이저로(checkout·setup-node v7, cache v6, upload-artifact v7, 입력값 그대로) · 이미지 스크립트(og·card-images·carousel·logo)가 모두 `scripts/launch-chrome.ts`의 `withChrome`(복제 끔 + 오류 나도 정상 종료) · D1 보관·Time Travel 복구 메모 `docs/agents/implementation.md`(I4) · 어드민 결정 기록에 12/7 결정 8건(`deploy:admin` 해야 반영). 보류: C3 실천 카드 이미지·G1 질문 시리즈·G2 개념 풀이는 공개 뒤(지인 검증 결과 보고), I3 소개 페이지 정정 원칙 한 줄은 I1 방침·소개 검토(2월 1주) 때 Draft로.
- 철학자 막대 통일(12/7, PR `bars-same-ruler`, 사용자 결정 "막대는 ①′ 기대 비율로 통일"): 결과 '생각의 결 비율'·철학자 페이지·철학자 팝업·`/result/[person]`의 철학자 막대 = 대표 성향(`profile`) 대신 그 사람이 29문항을 성향대로 답했을 때의 기대 비율(`Philosopher.bars`, `expectedBars` in `src/lib/scoring/people.ts`, `loadContent`가 빌드 때 계산). 선지 확률 = 선지 점수×성향 합에 비례(매개변수 없음). `profile`은 닮은 순서·AI 채팅 등 계산에 그대로. 근거·수치 `docs/content/test-v3.md` 2-7.
- 조용한 버튼(12/7, PR `link-buttons`): 문장 밖에 홀로 놓인 파란 밑줄 링크·버튼(자세히·접기, 홀로 놓인 "왜?", 페이지로 열기, 나도 테스트 해 보기 등)을 결과 '더 알아보기' 모양의 공용 `btn-quiet`/`btn-quiet-face`/`btn-quiet-mark`(globals.css)로. 문장 끝 "왜?"는 `WhyButton inline`. 함께 다듬기: 홈 질문 카드 빈 높이를 하단 위로, 철학자 '핵심 개념' 상자 반복 → 구분선 목록. 규칙 `docs/design.md` 2장. 같은 PR: 결과 '나 vs 철학자' 막대(`CompareBars`)를 '왜 이 결과?' 밖 별도 섹션 '생각의 결 비율'(`#result-bars`, 공유 줄 아래·'{이름}이 당신에게' 위)로 처음부터(사용자 12/7 결정).
- 결과 화면 정리(12/7, PR `result-modal`): ① 2열 링크 카드의 반복 라벨을 묶음 제목 h3 하나로(`GroupTitle`) ② 결과의 카드·질문·철학자 링크는 팝업(사용자 결정 ①, `ResultModals`·공용 `RouteDialog`, 철학자 팝업은 `/data/p/<id>.json` + 철학자 페이지와 같은 `PhilosopherBody`), 새 시작 버튼은 이동 ③ 랜덤 결과 버튼(테스트 시작 화면 맨 아래, 12/7 사용자 결정으로 모든 환경에 항상), 지난 결과·이벤트·하루 합계에 안 남음. 회귀 `e2e/result-modal.spec.ts`. 본 사이트 캡처의 빈 초상은 `loading=lazy` + 스크롤 없는 풀페이지 캡처 탓(버그 아님).
- 팝업 배경 스크롤 잠금은 `src/lib/scroll-lock.ts`의 `useScrollLock(열림)` 하나로(12/7 신고 "카드 -> 철학자 들어가면 스크롤 안 됨": 홈 질문 팝업 안 이름 링크로 옮겨 가면 html `overflow: hidden`이 남았음). 홈 질문 팝업·'그 말, 진짜?' 팝업이 씀, 회귀 `e2e/scroll-lock.spec.ts`.
- 도메인 gallimgil.com 구매(사용자 12/7). Pages 연결·공식 주소 전환은 미정이라 `NEXT_PUBLIC_SITE_URL`은 그대로.
- CI 분 절약(12/7, 이번 달 분 거의 소진): 같은 PR의 이전 실행 자동 취소 · 라벨 이벤트는 `hold` 떼기만 실행(이미 통과한 커밋이면 병합만) · PR → develop E2E는 mobile만, 전체(mobile+desktop)는 승격 직전 `deploy-staging` 게이트 한 번(`E2E_GATE_ARGS` 변수로 범위 조절) · staging 확인 통과 커밋에 상태 `staging-verified`를 남겨 같은 커밋의 승격 PR·main push는 검사·빌드 생략. 팀원 규칙은 `docs/agents/README.md` 'PR 규칙'.
다음 할 일은 계획서 **"갈림길 추가 고도화 계획 (2026-12)"** https://claude.ai/artifact/Y6Xs2xsDvtZuoZCtbkB1wy (작업 ID A1~K2, 우선순위 P0/P1/P2, 사용자 결정 6장). 공개 2027-02-15, 콘텐츠 동결 2/5, 배포 동결 2/13.

### 공개 콘텐츠 (main 기준, content/에서 셈)
- 질문 **28개**(일·진로 8 · 관계 9 · 불안·마음 6 · 인생·죽음 5) · 카드 **114장 모두 approved** · 철학자 **24명**(심화·실천·묻는 질문·흔들림 이야기·응원 문장 24명 모두 approved) · 테스트 29문항 · 정정 기록 37건.
- 1인 카드 5장 상한(`MAX_CARDS_PER_PHILOSOPHER`, 초안 포함)에 닿은 21명: 사르트르·원효·푸코(3장)를 뺀 전원 → 새 카드는 이 셋에게 넣거나 `_excluded/`로 맞바꿈(12/7 batch-1207c 기준).
- 원문 대조 화면 문장(12/4 사용자 검수, #191·#193): 마르크스 흔들림 uncertain을 독일어 원문 대조로 갱신, 사르트르·베유 실천과 사르트르 흔들림의 '확인 못 함' 문구 정리. 『닫힌 방』 'les Autres' 대문자는 종이책 확인 뒤로 보류(`docs/content/verification/french-2026-12.md`).
- 카드 보강 8장(2026-12-04, PR `cards-boost` 초안 → 사용자 12/4 전부 승인, PR `cards-boost-approve`): 결과 비율 대비 카드가 적은 순으로 원효 +1(성공)·루소 +2(혼자·돈)·소크라테스 +2(죽음·용서)·장자·프로이트·붓다 +1(친구·사람의 본성·분노). 기존 갈래에만 넣음. 결과 분포는 그대로(성향 안 바꿈, 무작위 24/24·최다 8.9%). 조사 표·원문 대조는 `docs/content/verification/boost-2026-12-cards.md`(8개 모두 원전 글자 대조). 다음 후보: 아퀴나스·푸코(3장).
- 콘텐츠 조사·카드 초안 3장(2026-12-07, 브랜치 `feat/content-cards`, 사용자 12/7 전부 승인 → 공개 카드 102장): 정약용 +1(돈, 계획서 E2)·아퀴나스 +1(가족)·세네카 +1(시험, 상한 도달, 갈래 이름 '멈추는 것도 나다, 한 삼태기 더' → '한 걸음 더 간다'). 빈 echo 4개 이음(t10d 쇼펜하우어 고슴도치·t26d 원효 성공·t28d 붓다 불안·t28c 정약용 성공, 110 → 114/116, 점수 그대로). 시대·여성·한국 비율은 콘텐츠 목표 아님(사용자 12/7). 기존 갈래에만, 3장 모두 원전 글자 대조. 분포 조사 표·대조는 `docs/content/verification/content-2026-12-07.md`.
- AI와 일 카드 2장(2026-12-07, 사용자 12/7 승인 → 공개 카드 106장, PR `batch-1207b`): 카드 2장뿐이던 `work-ai`에 갈래마다 1장 — 플라톤 +1(쓰는 방식, 『파이드로스』 274e 테우트·타무스)·키르케고르 +1(쓸모 너머, 1847 백합 강화 SKS 8, 265, 상한 도달). 원전 글자 대조·근거는 `docs/content/verification/work-ai-2026-12-07.md`. 질문 OG `work-ai` 다시 그림.
- 가족·용서 카드 2장(2026-12-07, 사용자 12/7 승인, 정약용 카드가 공자 카드와 같은 장을 다루는 것도 승인. 키르케고르·칸트 5장 상한 수용): 정약용 +1(`relation-family` 공경 갈래, 『논어고금주』 「이인」 幾諫 장 주석)·칸트 +1(`relation-forgive` 곧음 갈래, 「덕론」 §36 AA VI 461, 상한 도달). 아퀴나스는 원죄론(I-II q.85) 때문에 `life-human` 루소 갈래에 넣지 않음. 근거는 `docs/content/verification/family-forgive-2026-12-07.md`.
- 새 질문 2개·카드 8장 공개(2026-12-07, 사용자 12/7 승인, PR `batch-1207c`): 슬픔 `anxiety-sad`·노력 `anxiety-effort`(카드 5장, 브랜치 `feat/new-questions`) + 노력 질문 마르크스 카드 `anxiety-effort-marx`(셋째 갈래 '지침은 내 탓이 아니라 일의 조건이다') + 소크라테스·원효 카드 2장(`feat/content-fill`). 같은 PR에서 가짜 명언 10개·개념 풀이 20개 승인, 초상 원효·정약용(`feat/portraits-4` 88fcc4b까지).
- 카드 3장 질문 보강 2장(2026-12-07, 브랜치 `feat/content-fill`, 사용자 12/7 승인): 소크라테스 +1(`life-freedom` '스스로 정한 법', 크세노폰 『회상』 4.5.3, 상한 도달)·원효 +1(`work-late` '지금을 붙잡아라', 『발심수행장』, 갈래 3:1 쏠림 수용). 마르크스 기대기 초안은 원고에서 지운 대목·주어가 '가난'이라 사용자 판단으로 제외. 원효 life-human·사르트르는 갈래·원문이 안 맞아 안 씀. 대조 `docs/content/verification/fill-2026-12-07.md`.
- 12/3 추가(사용자 결정, 지인 피드백): 시몬 베유·토마스 아퀴나스(공동체)·프로이트(염세, '철학자가 아닌 정신분석가'라고 밝힘)·푸코(실존, 보호 저작물). 원문 대조는 `docs/content/verification/<id>.md`·`docs/content/verification-2026-12.md`. 새 질문 결혼 `relation-marriage`·AI와 일 `work-ai`·시험 `work-exam`·공허함 `anxiety-empty`·기대기 `relation-lean`(#142 두 번째 전체 승인으로 공개).
- 질문 합침: '남의 시선'+'비교' → `relation-gaze`(옛 `/q/relation-compare/`는 meta refresh, 옛 카드 딥링크도 새 id로). 공개 카드 없는 질문은 배포 목록에서 숨김(`visibleTopics`).
- 홈 질문 순서(사용자 결정 12/4, PR `home-order-views`) = 질문 열람 수 순: 최근 14일 합계가 질문당 평균 20회를 넘기 전엔 고정 무작위 순서(`src/lib/content/seed-order.json`, 새 질문은 `npm run seed-order`로 뒤에 붙임), 넘으면 많이 연 순(`question-order.ts`). 열람 수는 하루 합계 카운터 `q:<질문 id>`(날짜×질문 숫자만, 같은 탭 같은 질문 1회), 배포 빌드 직전 `npm run views:fetch`가 D1에서 읽음 + 매일 00:05 KST 예약 배포(`daily-order.yml`). 12/3의 `priority`·`priorityReason`은 데이터만 남기고 화면엔 안 씀. 공감 수로 정렬·노출하지 않음.
- 제외 보관 `content/_excluded/`: 카뮈(국내 저작권 확인 전), 2026-12-02 명단 축소로 빠진 41명, 상한으로 뺀 카드.

- 성장 콘텐츠 스키마 `docs/content/growth-schema.md`(`content/practices|ask|crisis/<id>.json`, 예시는 `content/_examples/`, GROWTH_EXAMPLES=1은 build:e2e만). **콘텐츠를 고치면 `content/corrections.json`에 한 건 추가**, 카드를 승인·수정하면 `npm run card-images`·`og` 후 커밋(빠지면 검사 실패).
- 마일스톤(`docs/dev-plan.md`): M0~M5 완료, M6 코드 완료(GA4 제외), M7·M8 일부(남은 것은 계획서).

- 개념 풀이 20개(2026-12-07, 브랜치 `feat/concepts`, 계획서 G2, 사용자 12/7 전부 승인): `content/concepts.json`(approved만 배포, 승인은 status·reviewedAt을 직접 바꿈). 카드 상세 본문의 개념어(점선 밑줄)를 누르면 작은 창(모바일 아래 시트): 정의 한 줄·예시 한 줄·누구의 말·원어·출처·관련 카드. 카드당 최대 2개·처음 나온 곳 한 군데(`CONCEPT_LIMITS`, `npm run check`). 근거 `docs/content/verification/concepts-2026-12-07.md`. e2e는 `content/_examples/concepts.json` 예시로(`e2e/concepts.spec.ts`).

### 화면 (구조, 자세한 경과는 PR 기록)
- 홈: 히어로(부제만) → 문장 추천(`QuoteRecommend`, 12/9 옛 '오늘의 한 문장'. 첫 문장은 한국 날짜로 같은 발췌로 빌드한 날(KST) 문장을 HTML에 미리 그리고(LCP) 방문 날짜가 다르면 `/data/daily.json`에서 교체. 문장 길이만큼(6초+글자당 0.08초, 최대 10초) 뒤 다음 문장, 양옆 화살표(`DeckArrow`, 카드 넘기기와 같음)·←→·밀기, 멈춤 hover·포커스·넘긴 직후·탭 숨김·화면 밖, 동작 줄이기면 자동 넘김 없음. 문장 → 그 카드를 펼친 질문 팝업. 문장 칸 높이 고정, 넘김은 좌우(다음은 오른쪽에서·이전은 왼쪽에서), 머리 줄은 '문장 추천' + 철학자 이름만(인용 수준·출처·원어는 카드에). 후보는 `recommendPool`이 `ACTIVE_PEOPLE`·남은 질문으로 거름) → 카테고리·전체보기(12/10 '카드 | 철학자' 토글 없음) → 카드 넘기기(갈래 대표 카드, 지금 카드 ±2장만 겉면 전체, DOM 777개) → 생각 스타일 7가지 → 테스트(홈의 유일한 테스트 진입, 아래쪽, 12/10부터 이지선다 `/test/quick/`) → 읽는 법. 결과에서 온 `/#me=<철학자>`면 '{철학자}가 답한 질문 n개' 띠. 질문 상세는 팝업(`/data/q/<id>.json` 지연 로딩, 주소 `/q/<id>/`).
- 테스트 v3(#144·#161·#167): 선지 4개 × 29문항 일상 언어, 화면 순서는 고정 섞기. #167(12/4 사용자 승인): 29번째 문항 t29('다 잘 풀렸는데 마음 한구석이 비어 있다', `life-happiness`, 아퀴나스 함께1+비움1 · 아리스토텔레스 함께1+즐거움1) + 아퀴나스 성향 공동체 52→38·비움 10→24(『신학대전』 2부 1편 2문 8항·3문 5항, 정정 기록 1건). 결과 링크 5판, 3·4판은 28문항 세트(`legacy-order-v4.ts`)로 읽고 28문항 결과를 다시 적을 때도 4판, 3판 선지 순서는 옛 순서표, 1·2판·잘린 링크는 '다시 계산할 수 없어요'. 성향 조정으로 옛 3·4판 링크 약 4.6% 결과가 바뀌는 것은 사용자 수용(12/4, 옛 성향표 고정 안 함). 자기 일치 24/24(아퀴나스 1·2위 차 2.85점, 시몬 베유는 0.21점), 무작위 2만 명 24/24·최다 8.9%, echo 114/116(12/7 빈 echo 4개 이음). 측정 `npm run self-match`(`WHO=<id>`), 새 문항만 섞기 `shuffle-test-options.ts --only <id>`. 검수 문서 `docs/content/test-v3.md`.
- 결과 문구 범용화(12/7 사용자 요청·승인): `schools.json` 결 7개의 특징 줄(thinking) 17개·강점(strength) 7개를 단정 → 여지 있는 말투로(길이 751 → 729자, 최상급 삭제). 별명(persona)·조심할 점·흔들리는 지점·철학자 문장은 그대로. 말투 조정이라 정정 기록 없음(사용자 12/7).
- 결과: 가장 닮은 철학자(코사인 유사도, `src/lib/scoring/people.ts`, 후보 = 공개 카드 1장 이상 `resultCandidates`). 4묶음: 결론 카드(이름·등급·점수 + 생각 스타일 + 특징 줄 + 공유 버튼, #159) → '{이름}이 당신에게'·'다른 철학자와 비교'(2열 링크 카드) → 홈 + 공유. 펼침은 '왜 이 결과?' 하나(비교 막대: 나 파랑, 철학자 결 색 빗금 #162). 375×812에서 24명 모두 '왜 이 결과?'와 공유 줄까지 첫 화면 안(`e2e/result-fit.spec.ts`). 공유 버튼은 늘 보임. 이 탭에서 끝낸 내 결과(`isOwnResult`)가 아니면 공유 줄 아래 '나도 테스트 해 보기 →'를 더하고 닉네임 없으면 '이 사람과'(C4, #166·#168, `e2e/result-received.spec.ts`).
  - 결과 배치(사용자 12/7, PR `result-layout`): '더 알아보기'는 이름 줄 오른쪽 끝의 작은 테두리 버튼(요소는 링크, 보이는 크기 작게·누르는 영역 44px, `MoreLink`), [이미지 저장][결과 공유]는 결론 카드 바깥 바로 아래 한 줄(모바일 가로폭 나눔, 640px 이상 오른쪽). 그래서 375×812 첫 화면 단언은 '왜 이 결과?'까지, 공유 줄은 '카드 바로 아래'(`expectShareRightBelowCard`, `e2e/result-layout.spec.ts`). 공유 이미지(9:16)는 그대로.
  - 흔들리는 지점(C1, 사용자 결정 12/4): 서로 당기는 결 짝 6개(`src/lib/scoring/tension.ts`의 `TENSION_PAIRS`·`MIND`) 중 두 결이 모두 평균보다 3%p 이상이면 특징 줄 '이럴 땐 조심' 자리에 '흔들리는 지점: ○○ 마음과 △△ 마음이 함께 있어요'(같은 높이), 근거(부딪힌 내 답 2개)와 조심할 점은 '왜 이 결과?' 안. 무작위 답의 약 40%에서 보임.
  - 지난 결과와 비교(C2, 사용자 결정 12/4): 이 탭에서 끝낸 내 결과를 localStorage `result-history:v1`에 요약만(철학자·결 비율·날짜·해시 지문, 최근 10개, `src/lib/result-history.ts`). 다시 하면 공유 줄 아래 '지난번(12/20)엔 ○○였어요. 그때보다 ‘결’ +n%p …' + '지난 결과 지우기'. 기록에 있는 결과는 새 탭·다음 날에도 내 결과로 봄(C4 판정 보강). 방침 1번에 기기 저장 한 줄.
- '그 말, 진짜?'(가짜 명언 팩트체크, 사용자 12/7, 브랜치 `feat/myths`, 10개 모두 12/7 승인·공개): 메뉴 '둘러보기'의 항목 → `/myths/` 목록 → 항목 팝업(주소 `/myths/<id>/`, 질문 팝업과 같은 방식, 단독 페이지도). 항목 = 떠도는 문장 → 판정(원문 있음·뜻이 바뀜·출처 없음·다른 사람 말, 회색 칩. '왜곡' → '뜻이 바뀜' 사용자 12/7) → 실제 원문(원어·확인한 자료는 접힘) → 실제 뜻 → 함께 보기(공개 카드·철학자 페이지). 콘텐츠 `content/myths.json`(approved만 공개, `reviewedAt` 필수), 라우트는 `page.myths.tsx`라 보여 줄 항목이 있을 때만 생긴다(`next.config.ts` `mythsRoute`, 없으면 메뉴·사이트맵에도 없음). build:e2e는 예시 `content/_examples/myths.json`. 근거 표 `docs/content/verification/myths-2026-12-07.md`.
- 카드 탭(사용자 12/7, PR `card-tap-expand`): 카드 머리(라벨·굵은 한 줄·초상·이름 줄)를 눌러도 펼침·접힘, 펼친 본문·카드 안 링크·버튼·개념어·글자 선택 중은 토글 안 함. 키보드·스크린리더 컨트롤은 '자세히' 버튼 하나(카드에 role·tabindex 없음). 초상과 이름은 링크 하나(사진을 눌러도 철학자 페이지). `CardSurface` 한 곳이라 홈 팝업·`/q/` 모두 같음(`e2e/card-tap.spec.ts`).
- 철학자 페이지: 소개 → '이 사람도 흔들렸다' → 심화(주장·근거·반론·개념·생애) → '오늘 해 볼 것'. 카드 상세: '왜?' 한 번에 하나, `#카드id` 딥링크, '이미지로 저장'(`public/card/<id>.jpg`), '고친 기록 n건'.
- 생각의 결(`schools.json`) 7개: 통제와 받아들임(stoic)·소박한 즐거움(epicurean)·선택과 책임(existential)·기대 내려놓기(pessimist)·흐름에 맡기기(taoist)·비움과 알아차림(buddhist)·함께와 관계(community). id는 그대로, 학파는 `roots`로만.
- 설명 정리(12/4, 사용자 "explainability 중점, 한눈에 볼 수 있는 양·AI 티 금지" → 더하지 말고 덜어내기): #179 '왜 이 결과?'는 '얼마나 닮았나'부터(뿌리 문단 삭제, 고른 방법 3문장, 면책은 '놓친 것' 줄로) · #180 카드 표면 '이 문장은 누구의 말인가?' 삭제 → 원문 아래 '원어로 보기 · 누구의 말인가?' 맨 위 한 줄(인용 수준 라벨은 늘 보임) · #182 홈 생각 스타일·카드 순서 안내 겹친 문장 하나로. 새 '왜?'·라벨·칩은 더하지 않는다.
- 덜어내기 D1~D4(12/4 사용자 결정): 결과 아래 '테스트 공유' 삭제 · 카드 표면 해시태그 숨김(데이터 유지) · 결론 카드의 철학자 결 칩 삭제 · 철학자 페이지 결 표시는 머리 한 번 + '생각의 성향' 설명 줄.
- 시각: 종이 톤 + 결 7색(`--school-*`, `SchoolChip`, 스토아 회청록 #3f6c6c), 파랑은 '왜?'·링크·고른 답·주요 버튼·근거에만(`docs/design.md`). 초상 3판(`scripts/portraits/sketch.py`, 12/7 원효(고잔지 13세기 원효상)·정약용(1908 『초등대한역사』 삽화) 추가, 베유는 1943 신분증 사진(PD-ID-France, 확정 판결 없음, 사용자 12/7 승인), 푸코는 사용자 지정 사진(1970 미국판 『말과 사물』 표지, 제리 바우어)을 소묘로 반영 #222, 권리 위험 중간 · 갱신 예정은 `docs/launch-checklist.md` 나중에). 카드 이미지·OG·공유 이미지(9:16, 응원 한 문장)도 같은 톤.
- 로고(12/4 사용자 원본, PR `new-logo`): 물음표 말풍선·책·철학자 말풍선. 크림 배경만 뺀 SVG `src/lib/logo.ts` → `npm run logo`(머리글 `public/logo.svg`·파비콘·apple-icon), OG·카드 이미지·결과 공유 이미지에도. 로고 색은 로고에만. 16px 파비콘은 책·옆얼굴이 뭉개짐(축약본은 사용자 결정 전 미적용). 어드민 머리글은 `deploy:admin` 해야 바뀜.
- 그 밖: 의견 보내기 `/feedback/`(새 질문 제안 항목 포함, 저장 최소), 정정 기록 `/corrections/`, 소개·개인정보처리방침(시행일 2027-02-15), 404·sitemap·robots·JSON-LD, 보안 헤더 `public/_headers`.

### 운영·배포
- 테스트 선지 비슷함 검수(2026-12-07, 브랜치 `feat/test-options-audit`, #222로 반영(12/7)): 같은 문항 안에서 태도가 겹치던 12문항 16선지 문구만 다시 씀(점수·echo·순서 그대로 → 무작위 분포·자기 일치 24/24·echo 114/116 전후 같음). 표·그대로 둔 쌍은 `docs/content/test-v3.md` 2-6.
- 운영 다듬기(2026-12-07, 브랜치 `feat/ops-polish`, 계획서 H5·K2·D2·D3): CSP script-src = 이 사이트 + 페이지별 인라인 스크립트 해시 + Cloudflare 비콘(빌드 뒤 HTML `<meta>`, `scripts/csp-lib.ts`, `postbuild`), `_headers`에 `connect-src 'self' https://cloudflareinsights.com` · 어드민 '4주 점검'(`/admin/api/review`, **`npm run deploy:admin` 해야 반영**) · 정약용 0.2% 원인 기록과 빈 echo 6개 후보 표(`docs/content/test-v3.md` 2-5, 콘텐츠는 안 바꿈).
- 로컬 브라우저 실행(2026-12-04, PR `chrome-clone`): 설치된 Chrome이 남기는 앱 복제본 누적을 막음. E2E는 headless shell, `og`·`card-images`는 복제 끔(`scripts/launch-chrome.ts`), Lighthouse는 `--disable-features=MacAppCodeSignClone` 필수. `carousel`·`logo`도 12/7부터 같은 방식(`withChrome`).
- E2E 중복 정리(2026-12-04, 사용자 승인, PR `e2e-trim`): 데스크톱 반복만 뺌(288 → 220개, 모바일 검증은 그대로). 화면 크기와 무관하거나 375px 고정인 테스트는 `e2e/fixtures.ts`의 `mobileOnly` 태그 → desktop 프로젝트가 `grepInvert`로 제외. 하루 합계·해시 되살림은 `test-flow` 완주 하나에 합침.
- **브랜치 운영(사용자 승인 12/4)**: `feat/*`(작업마다, 병합 후 삭제) → PR → `develop`(CI 통과 시 자동 병합) → staging https://develop.philosophy-project.pages.dev 배포·확인(빌드 ID·브라우저 스모크 `smoke/`·쓰기가 staging D1에만) → 모두 통과하면 같은 실행이 `develop → main` PR을 만들어 병합하고 본 사이트 배포. 하나라도 실패하면 승격하지 않고 실패로 남는다. 사용자 검수가 필요한 것(콘텐츠 문장·테스트 문항·방침·사용자 몫 결정)은 Draft라 develop에도 들어가지 않는다. 급한 수정은 main에서 브랜치 → PR → main(E2E 포함, 사람이 병합) → `gh pr create --base develop --head main`으로 반영(반영 전에는 승격이 실패함). main·develop에 직접 push하지 않는다. 브랜치 보호는 비공개 저장소 무료 요금제라 못 건다.
  - **자동 승격은 개발 단계 한정**이며 정식 공개 전에 끈다: `gh variable set AUTO_PROMOTE --body off`(값이 `on`일 때만 병합, `scripts/ci/promote.sh`). 이번 것만 멈추려면 `develop → main` PR에 `hold` 라벨. 꺼진 동안은 PR만 만들어지고 사용자가 확인해 병합한다.
  - staging은 같은 Pages 프로젝트의 preview 환경이고 D1은 별도 `philosophy-empathy-staging`(`wrangler.toml`의 `[env.preview]`, `D1_ENV=staging`). 검색 제외·방문 통계 비콘 차단(`npm run mark:preview`), GA 없음, 홈 질문은 고정 무작위 순서.
- 사이트 https://philosophy-project.pages.dev (Cloudflare Pages `philosophy-project`, D1 `philosophy-empathy`). 공감·의견 API는 Pages Function + D1, 남용 제한(Origin 검사, 회선당 하루 상한, IP는 그날 솔트의 HMAC만, `src/lib/ratelimit/`).
- CI(`.github/workflows/check.yml`, #156) 작업은 둘:
  - `check`: 범위 판정(`scripts/ci/site-changed.sh`) → `npm run check` → `build:e2e` → `check:built` → E2E → 자동 병합(**develop 대상 PR만**, 마지막 단계라 앞이 실패하면 병합 안 됨, Draft·`hold` 라벨 제외). 문서만 바뀐 PR(`docs/`·`out-marketing/`·루트 `.md` 등)은 검사만 하고 빌드·E2E 건너뜀(성공). push와 `develop → main` PR은 E2E 생략(급한 수정 main PR은 돈다). 수동 실행(`gh workflow run check.yml --ref main|develop`)은 전부.
  - `deploy-staging`(develop 병합 뒤·develop push·수동): `npm run check` → staging D1 마이그레이션 → 빌드 → 배포 → 확인 3가지 → 승격. 배포부터 승격까지 한 번에 하나(concurrency), 확인한 커밋만 승격(그사이 develop이 움직이면 새 실행이 이어받음).
  - `deploy`(승격 직후·main push·main 수동 실행): 토큰 확인(secret `CLOUDFLARE_API_TOKEN`이 비면 '건너뜀'이 아니라 실패, 로그 `HAS_TOKEN=0/1`, #163) → 본 D1 마이그레이션 → 빌드(공감·의견 켬) → `wrangler pages deploy` → `npm run verify:deploy`(실사이트 홈·질문·테스트·결과·의견이 방금 빌드 ID를 담았는지, 다르면 실패). 문서만 승격되면 건너뜀.
- 배포는 자동이다(12/4 사용자가 토큰 재등록): develop에 병합하면 끝, 수동 배포 불필요. 본 사이트만 다시 배포하려면(비밀값 바꾼 뒤 등) `gh workflow run check.yml --ref main`. 토큰이 비어 실패하면 사용자 본인 터미널에서 `gh secret set CLOUDFLARE_API_TOKEN`(대화형, 권한 D1 Edit + Pages Edit). 이 컴퓨터의 `npm run deploy`는 비상용(원격 마이그레이션을 하지 않음). **Actions 분 한도(비공개 저장소 월 2,000분)를 넘기면 CI·배포가 멈추니** 비상 절차는 `docs/launch-checklist.md`의 'Actions 분 한도 초과 시 비상 배포'(D1 마이그레이션 먼저 → 로컬 검사 → `npm run deploy`).
- 어드민 https://philosophy-admin.pages.dev (기본 인증, 계정은 그 프로젝트 비밀값에만): 현황·지인 검증(부탁 메시지·응답)·결정 기록(`src/app/admin/page.admin.tsx`의 `DECISIONS`)·의견·공감·남용 제한 표. 본 빌드에는 없음. 배포는 수동 `npm run deploy:admin`.
- 검토용 미리보기(초안 포함, noindex) https://drafts.philosophy-project.pages.dev, `npm run deploy:drafts`(수동). preview 환경이라 D1은 staging D1이고, drafts·`<해시>` 주소의 쓰기 API(공감·의견·카운터·지인 검증)는 검사만 하고 쓰지 않는다. 쓰는 미리보기는 staging 주소뿐(`src/lib/deploy-host.ts`의 `isReadOnlyDeployment`, #174의 본 D1 보호는 유지). 남용 제한은 막힌 요청도 D1에 쓰지 않는다(읽기로 판정, 막힘 집계는 1분 묶음, #175). D1 무료 플랜은 DB 하나 최대 500MB, 계정당 10개.
- AI 채팅(12/4 사용자 결정): 모델·서버는 친구 몫, 우리 쪽 연결부만 완료(#158, 명세 `docs/ai/integration.md`, `/api/chat` 중계, `CHAT_ENABLED` 꺼짐). 화면은 미리보기 빌드 전용(#154). 위치·켜는 시점은 사용자 결정 대기.
- 공개 뒤 측정(사용자 결정 12/4): D1 하루 합계 카운터(`/api/count`, 테스트 완주·결과 공유·이미지 저장, 날짜별 숫자만, `daily_count`, 어드민 '하루 합계') + Cloudflare Web Analytics(쿠키 없음, 사용자가 Pages 대시보드에서 켬). 절차·RATE_SECRET 등록은 `docs/launch-checklist.md`.
- 아직 없는 것: GA4(나중에, 사용자 12/2), 실사용자 검증 0명(지인에게 보낼 링크·응답·확정 기준은 어드민에 있음).
- 지인 검증 1차 준비(12/4, PR `verify-kit-ops`): 어드민 키트를 최신 화면(29문항·결론 카드·흔들리는 지점·지난 결과 비교·공유 줄)에 맞추고 점수 문항은 질문지 9번, '하루 합계'·'질문별 열람'에 기간 버튼(12/14~27)·날짜 범위(`/admin/api/counts?from=&to=`). 예약 배포 `daily-order.yml`(매일 00:05 KST) 포함 운영 문서는 `docs/launch-checklist.md`·`docs/agents/`.
- 지인 검증을 링크 방식으로(12/4 사용자 요청, #199 병합): 참여 화면 `/verify/`(검색 제외·메뉴 없음) → 카드·테스트(참여 중에만 아래 띠 '테스트 하기/설문 하기') → 설문 8문항 `/verify/survey/` → D1 `verify_response`(`/api/verify`, 답·받은 시각만, 1년, 미리보기는 저장 안 함). 어드민은 부탁 메시지·응답·기준 대비(기록 양식·질문지·관찰 목록 삭제, 통과 기준 값은 그대로, 설명 가능성은 1번 답을 사람이 읽고 판단).
  - 참여 띠 점검(12/7, PR `verify-ready`): 결과 후보 24명 모두 375×812·390×844 첫 화면에서 [이미지 저장][결과 공유]가 띠에 안 가려지고 360×740도 스크롤하면 눌림(`e2e/verify-bar.spec.ts`, 코드 변경 없음). 참여 표시는 탭 sessionStorage에만 있어 카카오톡 인앱 → 다른 브라우저·새 탭이면 띠가 사라진다(안내 `/verify/`·설문 `/verify/survey/` 주소는 그대로 열림). 그래서 어드민 부탁 메시지 끝에 설문 직접 링크 한 줄을 더함(사용자 승인 12/7, `VerifyInvite`). 같은 답 24시간 안 중복 저장 안 함·한 회선 하루 10건(`handler.ts`)은 지인 5~10명 검증에 문제 없음(PR 설명).
  - e2e '오늘의 한 문장' CLS 테스트가 빌드 날짜의 문장 쌍에 따라 Linux CI에서만 0.01을 넘어(12/7) `build:e2e`가 기준일을 고정(`E2E_DAILY_DAY`, `scripts/e2e-daily-day.ts`: 기준일·+1일·+5일 문장이 모두 40자 이상·출처 40자 이하인 첫 날, 본 빌드는 영향 없음).

### 결정 기록 요약 (전체는 어드민 '결정 기록')
- 서비스 최종 목적(사용자 12/3): 혼란스러운 청년이 내 상태·와닿는 철학자·내 성향과의 맞음을 깨닫고 삶을 이끌어 갈 기반과 힘을 얻는 것.
- 홈은 테스트를 이미 한 사람 기준(12/3): 테스트 진입은 아래쪽만. 감사·리뷰가 다시 제안해도 유지.
- 결과는 가장 닮은 철학자 한 사람(12/2), 등급 먼저 '아주 가까움 · 82점'(%) 아님. 근거 카드 없는 철학자는 결과 후보에서 뺌(승인되면 자동 복귀).
- 테스트: 새 질문을 잇기 위한 문항 추가 안 함. echo를 가산점으로 쓰지 않음(12/2 시험에서 변별이 나빠짐).
- 명단 다양성(12/3): 1인 카드 5장 상한. 명단 밖 철학자 추가는 사용자에게 먼저 묻기.
- 하지 않음: 공감 수·인기순 정렬, 맞대결·인기 투표, 이메일 뉴스레터·로그인, 대화 저장, 철학자 1인칭 역할극, 디자인 리뷰의 '보기 전환 하나로'·'메뉴에서 질문 카드 빼기'(12/2 결정과 충돌).
- SNS 게시물 생성은 사용자가 다시 지시할 때까지 멈춤(12/4). 계정 @gal.lim.gil, 소개글 2안은 확인 대기.
- 연락처 hsoo3844@naver.com(사용자가 연락용으로 줌). 도메인·GA4는 사용자가 먼저 꺼낼 때까지 진행하지 않음.

## 문서
- 에이전트 팀 브리핑: `docs/agents/README.md`(역할·파일 지도·명령·PR 규칙) + 역할별 implementation / marketing / audit
- 에이전트 역할 정의: `.claude/agents/team-member.md`(기본 작업자) · `team-lead.md`(PR 여러 개인 큰 묶음 때만 쓰는 팀장). `subagent_type: "team-member"`로 부른다.
- 원 기획안: `docs/blueprint.md`
- 개발 계획: `docs/dev-plan.md`
- 고도화 계획(2026-12, 지금 할 일의 기준): https://claude.ai/artifact/Y6Xs2xsDvtZuoZCtbkB1wy
- 계획 문서(Claude Docs, 사용자와 공유): https://claude.ai/artifact/3QZ6WKXbqvh56iy3UKfoeF
  - 탭: 사업 계획 / 상세 계획(콘텐츠 설계·카드 규격·테스트·화면 흐름·설명 가능성·기술·주차별 작업·SNS) / 할 일(정할 것 + 체크리스트) / 조사 자료(2024~2026)
  - 기획·콘텐츠 결정이 바뀌면 이 문서도 같이 고친다. 코드 결정은 `docs/dev-plan.md`에만 둔다.

## 역할과 소통
- 사용자: 프로젝트 방향 결정, 콘텐츠 검수. 구현은 **전부 Claude에게 위임**(언어·DB·아키텍처·Git 포함, 2026-11-30). 방향이 바뀌는 결정, 비용이 드는 일, 외부 계정 생성만 묻는다.
- 답변은 핵심 먼저 짧게. 전문 용어는 그대로 쓰고 처음 나올 때 한 줄 정의.
- 토큰이 많이 드는 이미지 생성·화면 캡처는 사용자가 요청할 때만.

## 개발
- 언어 TypeScript 하나. Next.js 16(App Router) 정적 내보내기(`output: 'export'`) + Tailwind 4, zod 4, Vitest 5.
- 콘텐츠는 DB 없이 `content/` JSON(Git). 실시간 DB는 Cloudflare D1(공감 수만, `functions/api/empathy.ts`, `migrations/`). 분석 GA4(M6).
- Node 22: 전역 Homebrew node는 깨져 있다(icu4c 불일치). 항상 `fnm exec --using=22 npm …` 로 실행(`.nvmrc` = 22).
- 명령: `npm run dev`(초안 카드 포함) · `npm run check`(타입 검사·린트·단위 테스트·콘텐츠 검사) · `npm run build` → `out/`(approved 카드만) · `SHOW_DRAFTS=1 npm run build`(초안 포함 미리보기) · `npm run approve -- <카드id…|--all-drafts> [--dry-run]`(검수 통과 반영: status·reviewedAt·OG·카드 이미지·대기 echo `content/pending-on-approve.json`·검사까지) · 이미지 장부: `npm run og`·`card-images`가 `public/{og,card}/manifest.json`에 그림 HTML 해시를 적고, 콘텐츠가 바뀌었는데 다시 안 그리면 `npm run check`가 '이미지 낡음'으로 실패(감사 3차 N8)
- 브라우저 자동 테스트(E2E, Playwright + axe): `npm run build:e2e && npm run e2e`(`e2e/`, 모바일 390·데스크톱 1280, 핵심 화면은 밝게·어둡게). 로컬·CI 모두 Playwright headless shell(로컬 처음 한 번 `npx playwright install chromium`, 설치된 Chrome은 `PW_CHANNEL=chrome`). Chrome 복제본 누적 방지는 `docs/agents/README.md` '브라우저를 띄울 때'. 공감·의견 API는 테스트가 가짜로 응답. 실패 리포트는 `playwright-report/`(CI는 아티팩트). 선택자는 역할·라벨 위주, 고정 대기 대신 상태 기다리기.
- Git: GitHub `hsoo3844/philosophy_project`(비공개). `feat/<작업명>` → push → `gh pr create --base develop` → GitHub Actions `check`(검사·빌드·E2E) 통과 시 자동 병합하고 브랜치를 지운다 → staging 확인 → main 승격(위 '브랜치 운영'). 자동 병합을 막으려면 Draft PR 또는 `hold` 라벨. 커밋 메시지는 한국어.
- 백그라운드(job) 세션은 작업 공간 격리 규칙 때문에 메인 체크아웃에서 git을 못 쓰고 main에 직접 병합·push하지 않는다. 일반 대화 세션도 main·develop에는 직접 push하지 않는다.

## 코드 규칙
- 생각의 결(`schools.json`) 이름은 성향 이름이다. 화면에 '○○ 계열'·학파명을 라벨로 쓰지 않는다('생각의 결: 이름'). 학파·사상을 실제로 말하는 문장(철학자 소개·profileNote·카드·`about`·`roots`)은 학파명 그대로.
- 인용 수준 라벨은 카드의 굵은 한 줄(후킹)에 대한 것. '직접 인용'은 후킹 어절이 원문 발췌 번역에 같은 순서로 모두 있을 때만(`validate.ts`의 `isDirectQuote`, 감사 12/3). 이야기를 요약한 후킹은 '해석'.
- 결과의 닮음은 '아주 가까움 · 82점'처럼 등급 먼저(`closeness`). 50점 = 닮지도 다르지도 않음이라 %로 쓰지 않는다.
- 카드는 `status: "approved"`일 때만 배포 빌드에 나온다(`publishedCards`). approved에는 `reviewedAt` 필수.
- 카드 id = `<쟁점id>-<철학자id>`. 글자 수: 후킹 25 · 배경 200 · 해설 400 · 발췌(한국어) 60.
- 테스트 선택지 점수 합은 2점(+2 하나 또는 +1·+1). 계열별 최대 점수가 평균의 ±15% 안(문항 24~32개일 때 검사, `validate.ts`의 `testBalance`). 문항마다 선택지 정확히 4개, `reason`은 검수용(화면에 안 씀).
- `scoreTest`는 순수 함수다. 결과 화면과 공유 링크(`#a=`, 해시라 GA로 안 나감)가 같은 기여 답변(contributions)으로 "왜?"를 보여준다.
- 색은 `globals.css`의 토큰(bg, surface, ink, muted, line, accent, draft, 결 색 `--school-<id>`)만 쓴다. 결 색은 `data-school="<결 id>"` 안에서 `text-sc`·`bg-sc-soft`·`border-sc-line`(정체성 표시 전용, 파랑과 섞지 않기, `docs/design.md` 2장). 테마는 기본이 기기 설정, 머리글에서 시스템/밝게/어둡게 선택(사용자 결정 2026-11-30, `src/lib/theme.ts`). 밝은·어두운 두 벌 모두 대비 확인.

## 원칙
- **서비스 최종 목적**: 혼란스러운 청년이 내 상태·와닿는 철학자·내 성향과의 맞음을 깨닫고, 삶을 이끌어 갈 기반과 힘을 얻는 것(사용자 2026-12-03). 새 기능은 이 목적에 비춰 판단한다.
- **UI/UX는 explainability(설명 가능성) 중심.** 결과 비율, 철학자 추천, 관점 대립 배치, 요약 문장, 정렬 순서마다 "왜?"를 한 번에 볼 수 있게 한다. 근거 = 점수를 준 내 답, 인용 수준(직접 인용/의역/해석), 원문·위치, '이 요약이 놓친 것'. 설명은 기본 접힘·한 번에 하나만 펼침, 단 관점 축 문장과 인용 수준 라벨은 항상 보임.
- 번역본 문장을 그대로 쓰지 않는다. 저작권 만료 원서는 원어에서 직접 번역하고, 보호 중인 저작물(프롬, 사르트르 등)은 한 문장 이내 인용 + 출처. 카뮈는 국내 보호기간 확인 필요.
- 시장 조사는 최근 3개년 자료를 최대한 많이, 원문 페이지를 직접 열어 확인한 수치만 쓴다.

## 확정 사항
- 일정: 2026-11-30 주부터 조금씩. 사용자 부담은 주 1~2시간(검수 위주). 2027-02-15 공개, 3/15 4주 지표 점검. (12/28 팀 발표는 이 프로젝트와 무관, 사용자 12/2)
- MVP: 대주제 일·진로 / 관계 / 불안·마음, 쟁점 9개, 카드 27장, 철학자 20명(2026-12-02: 11 → 61 → 32(유명세+다양성) → 20(유명도 순, 20번째 세네카). 빠진 41명은 `content/_excluded/`(철학자·초상·카드·심화), 그 결과 링크는 예전 주소로 남겨 다시 계산. 비게 된 관점은 남은 사람으로 채움: 사랑 "받기보다 하는 것"(아리스토텔레스), 가족 "내 길은 내가"(사르트르). 카뮈는 저작권 확인 전까지 제외). 철학자마다 성향 프로필(계열 7개에 100점, 12/2 10점 → 100점) + 이유 한 줄, 성향 테스트 25문항(변별력 때문에 10 → 25, 사용자 결정 2026-11-30), 문항마다 선택지 5개(4 → 5, 사용자 결정 2026-12-02)·사상 계열 7개. → 2026-12-03 테스트 v3(사용자 결정, 지인 피드백 "선지가 너무 많음"·어미 호응): 선지 4개 × 28문항 일상 언어로 전면 재작성, 짧은 링크 3판(5진수 + 확인값). 1·2판 링크와 문항 수가 다른 `#a=` 링크는 옛 문항 세트라 '다시 계산할 수 없어요' 안내. 검수 문서 `docs/content/test-v3.md`.
