# 팀 브리핑 (에이전트용)

새로 투입된 에이전트가 **저장소 전체를 뒤지지 않고** 이 폴더만 읽고 일을 시작하기 위한 문서다.
`CLAUDE.md`(규칙·현재 상태)는 대화에 **자동으로 주어지므로** 여기서 되풀이하지 않는다. 겹치면 `CLAUDE.md`가 맞다.

| 문서 | 누가 읽나 |
| --- | --- |
| 이 파일 | 모두(프로젝트·역할·파일 지도·명령·PR 규칙·지난 결정) |
| [implementation.md](implementation.md) | 구현 담당(코드·화면·API·배포) |
| [marketing.md](marketing.md) | 마케팅 담당(SNS·캐러셀) |
| [audit.md](audit.md) | 감사 담당(접근성·보안·콘텐츠 정합성·성능 점검) |
| [team-member.md](../../.claude/agents/team-member.md) | 팀원(기본 작업자, PR 하나 단위) 에이전트 정의 |
| [team-lead.md](../../.claude/agents/team-lead.md) | 팀장(큰 묶음 때만, 직접 작업 없이 팀원 2~3명에게 나눠 맡김) 에이전트 정의 |

평소 2단계(커맨드센터 → 팀원), 팀장은 PR이 여러 개 나오는 큰 묶음 때만, 인턴(하위 에이전트)은 최소로.

## 프로젝트 한 단락
'갈림길'(부제 "같은 질문, 다른 철학자")은 2030이 일상 질문 하나("야근을 거절해도 될까?")를 두고 철학자들이 **어디서 갈리는지** 나란히 보는 정적 웹사이트다. 질문마다 관점 2~3갈래와 그 편 철학자 카드(굵은 한 줄 → 인용 수준 라벨 → 해설 → 원문 발췌·위치 → '이 요약이 놓친 것')가 있고, 29문항 성향 테스트(문항 수는 `content/test.json` 기준)로 '나와 가장 닮은 철학자'와 그 근거(점수를 준 내 답)를 보여 준다. 차별점은 **설명 가능성**: 모든 결론 옆에 "왜?"가 있다. 혼자 하는 비영리 개인 프로젝트, 2027-02-15 공개 목표. 사이트 https://gallimgil.com(옛 주소 https://philosophy-project.pages.dev는 301)

## 팀 역할
| 역할 | 하는 일 | 하지 말 것 |
| --- | --- | --- |
| 사용자(운영자) | 방향 결정, 콘텐츠 검수(카드 승인) | — |
| 메인 담당(코디네이터) | 작업 배분, PR 검토·병합, 배포·원격 D1·외부 계정 실행 | — |
| 구현 담당 | 코드·화면·API·테스트, PR(사용자 검수가 필요하면 Draft) | 배포·원격 D1 마이그레이션·외부 계정 생성, 콘텐츠 문장 새로 지어내기 |
| 마케팅 담당 | SNS 계획·캡션·캐러셀 이미지 | 카드에 없는 철학 문장 만들기, 출처·라벨 빼기, 공감 수·개인 결과 노출 |
| 감사 담당 | 점검·지적 목록(재현 방법·근거 포함) | 직접 고쳐서 병합하기(지적만, 고치는 건 구현 담당) |

모두 공통으로 하지 말 것:
- **도메인·GA4는 꺼내지 않는다**(사용자가 먼저 말할 때까지, 남은 일 목록에도 넣지 않음).
- 사용자 몫 결정(이름·디자인 방향·콘텐츠 승인)은 확정하지 말고 후보만 낸다.
- 사용자 개인정보(이메일 등)를 외부 요청에 넣지 않는다. 비밀값(Cloudflare 토큰, 어드민 비밀번호)은 저장소에 두지 않는다.
- 사용자에게 보이는 글은 한국어로만.

## 핵심 파일 지도
```
content/                    콘텐츠(JSON, Git이 곧 DB)
  topics.json               대주제 → 질문(id·title·divide=어디서 갈리나·axes=갈래와 철학자)
  cards/<질문id>-<철학자id>.json   철학자 카드(hook·quoteType·excerpt·source·limits·status·reviewedAt)
  philosophers.json         철학자 24명(성향 profile 7계열 100점, intro, ideas 3개)
  thinkers/<id>.json        철학자 페이지 심화(주장·근거·반론·개념·생애)
  schools.json              생각의 결 7개(화면 라벨 = persona 별명(12/16), name = 성향 이름, roots = 학파 뿌리, persona·생각 방식·강점·조심할 점)
  test.json                 테스트 29문항 × 선택지 4개(점수·echo=이어진 카드·reason=검수용 메모, 2026-12-03 v3, 12/4 t29 추가)
  portraits.json            초상 출처      _excluded/  명단에서 뺀 철학자·카드(카뮈 등)
src/app/                    화면(Next.js App Router, 정적 내보내기)
  page.tsx                  홈(히어로 + 카테고리 팝업(고르기·전체 목록) + 카드 넘기기 + 문장 추천)
  q/[question]/             쟁점 페이지      topics/[topic]/  대주제
  test/  result/[person]/   테스트·결과      philosophers/  철학자
  about/ privacy/ feedback/ 소개·방침·의견   admin/  어드민(page.admin.tsx, ADMIN_SITE=1 빌드만 라우트)
  data/q/[file]/route.ts    홈 팝업용 질문 JSON(/data/q/<id>.json)
  empathy-cards.json/       공감 받을 카드 목록
src/components/             화면 조각(card/ question/ home/ test/ explain/ feedback/ admin/)
src/lib/
  content/                  load·schema(zod)·validate(콘텐츠 검사)·data(publishedCards·visibleTopics)
  scoring/                  테스트 점수(score)·닮은 사람(people)·생각 스타일(style)·짧은 링크(answers)
  empathy/ feedback/        공감·의견 API 로직(테스트 포함)
  admin/                    기본 인증·대시보드 API     share/  공유 이미지·공유 창
functions/                  Cloudflare Pages Functions(api/empathy, api/feedback, api/count=하루 합계·질문 열람, api/verify=지인 검증 설문(/verify/), api/chat=AI 채팅 껍데기(본 사이트 꺼짐), admin/…)
migrations/                 D1 스키마(병합 시 CI가 원격에 적용)
scripts/                    check-content·simulate·og·carousel·deploy-admin·portraits/
public/                     초상·OG 이미지·_headers(보안 헤더)
smoke/                      staging 핵심 흐름 브라우저 스모크(playwright.smoke.config.ts)
scripts/ci/                 site-changed.sh(문서만 바뀌었나)·promote.sh(develop → main 승격)
docs/                       blueprint(기획)·dev-plan(마일스톤)·design(시각 방향)·launch-checklist·marketing/
.github/workflows/check.yml PR 검사·빌드·E2E → develop 자동 병합 → staging 배포·확인 → main 승격(개발 단계 한정) → 본 D1 마이그레이션·배포·verify:deploy
.github/workflows/daily-order.yml 매일 00:05(KST) 예약 배포(홈 질문 순서 = 최근 14일 열람 수, 오늘의 한 문장을 그날 HTML에 미리 그림)
```

## 자주 쓰는 명령
전역 node가 깨져 있다. **항상 `fnm exec --using=22` 를 앞에 붙인다.**

| 명령 | 하는 일 |
| --- | --- |
| `fnm exec --using=22 npm ci` | 의존성 설치(새 워크트리에서 먼저) |
| `fnm exec --using=22 npm run dev` | 개발 서버(초안 카드 포함) |
| `fnm exec --using=22 npm run check` | 타입·린트·단위 테스트·콘텐츠 검사. PR 전 필수 |
| `fnm exec --using=22 npm run build` | `out/`(공개 카드만). 공감·의견까지 보려면 `NEXT_PUBLIC_EMPATHY=1 NEXT_PUBLIC_FEEDBACK=1` |
| `SHOW_DRAFTS=1 … npm run build` | 초안 포함 미리보기 빌드 |
| `fnm exec --using=22 npm run build:e2e && fnm exec --using=22 npm run e2e` | 브라우저 E2E(`e2e/`, 모바일·데스크톱). 다른 팀과 동시에 돌리면 `E2E_PORT=4174 …`처럼 포트를 바꾼다. 떠 있는 서버는 다시 쓰지 않음(직접 띄운 것을 쓰려면 `E2E_REUSE=1`) |
| `fnm exec --using=22 npm run simulate` | 무작위 답 2만 개로 결과 분포(테스트 문항·성향 바꾼 뒤) |
| `fnm exec --using=22 npm run og` | 링크 미리보기 이미지(`public/og/`, 이 컴퓨터 Chrome, 복제 끔). 장부 `public/og/manifest.json`에 HTML 해시를 적음 → 철학자·질문·갈래·카드(얼굴)·초상이 바뀌면 콘텐츠 검사가 '이미지 낡음: og/…'으로 실패 |
| `fnm exec --using=22 npm run card-images` | 공개 카드 '원문 한 장' 이미지(`public/card/`). 카드 승인·수정 뒤 필수. 장부 `public/card/manifest.json`에 해시를 적고, 카드 내용·초상이 바뀌었는데 다시 안 그리면 콘텐츠 검사가 '이미지 낡음: <id>'으로 실패 |
| `fnm exec --using=22 npm run approve -- <카드id…> [thinker:<id>] [practices:<철학자>[/<항목>]] [ask:<철학자>[/<항목>]] [opposite:<철학자>] [crisis:<철학자>] [--all-drafts] [--dry-run]` | 사용자 검수 통과 반영: status·reviewedAt(KST) → `content/pending-on-approve.json`의 echo 변경 적용 → 새 공개 질문 OG → 승인 카드 이미지 → (echo 바뀌면) simulate → check·배포 빌드·check:built. 먼저 `--dry-run`으로 표 확인, 커밋·PR은 직접. `public/og`·`public/card`에 커밋 안 된 변경이 있으면 시작하자마자 멈추고 목록을 찍음(`--force`로만 진행, 되돌리기는 이번 실행이 바꾼 파일만) |
| `fnm exec --using=22 npm run ai:export` | AI 서버용 학습·검색 자료(`out-ai/`, approved만). 명세 `docs/ai/integration.md` |
| `fnm exec --using=22 npm run carousel -- p1` | SNS 캐러셀 이미지(`out-marketing/`) |
| `fnm exec --using=22 npm run deploy:admin` | 어드민 배포(메인 담당만) |
| `fnm exec --using=22 npm run deploy:drafts` | 검토용 미리보기(초안 포함, 검색 제외) → https://drafts.philosophy-project.pages.dev (메인 담당만, 최신 develop에서). D1은 staging, drafts 주소의 쓰기 API는 쓰지 않는다(`src/lib/deploy-host.ts`) |
| `fnm exec --using=22 npm run smoke:staging` | staging 핵심 흐름 스모크(E2E와 같은 headless shell, `SMOKE_URL`로 다른 주소). staging D1에 카운터가 쌓인다. CI의 develop 배포가 자동 실행 |
| `fnm exec --using=22 npm run verify:deploy` | 배포 뒤 확인: 방금 빌드한 `.next/BUILD_ID`가 실사이트 주요 주소 5개 HTML에 있는지(최대 12번 다시 봄, 다르면 실패). CI 배포·예약 배포·`npm run deploy` 끝에 자동 실행 |
| `fnm exec --using=22 npm run views:fetch` | 원격 D1에서 최근 14일 질문별 열람 합계 → `.question-views.json`(배포 빌드 직전, 토큰 필요. 실패하면 경고만, 고정 무작위 순서로 빌드) |
| `fnm exec --using=22 npm run seed-order` | 홈 질문 고정 무작위 순서 파일(`src/lib/content/seed-order.json`, 새 질문만 뒤에 붙임) |
| `npx --no-install wrangler@4 pages dev out` | 함수·로컬 D1까지 띄워 확인(`d1 migrations apply philosophy-empathy --local` 먼저) |

## 브라우저를 띄울 때(디스크에 Chrome 복제본이 쌓이지 않게)
macOS의 설치된 Chrome은 실행할 때마다 앱 복제본(`$(dirname "$(getconf DARWIN_USER_TEMP_DIR)")/X/com.google.Chrome.code_sign_clone`)을 만들고, **정상 종료 때만** 지운다. Lighthouse는 Chrome을 강제로 끝내 한 번에 1개씩 남긴다(2026-12-04 실험, 이날 라이트하우스 실행 수와 복제본 수가 거의 같았음).
- Lighthouse: 항상 `--chrome-flags="--headless=new --disable-features=MacAppCodeSignClone"`.
- 직접 쓰는 Playwright 스크립트: `chromium.launch()`(headless shell)를 쓴다. 설치된 Chrome이 필요하면 `scripts/launch-chrome.ts`의 `withChrome(async (browser) => …)`을 쓴다(복제 끔 인자 + 오류가 나도 `browser.close()`). `og`·`card-images`·`carousel`·`logo`가 모두 이것을 쓴다(12/7).
- E2E는 headless shell이 기본이라 따로 할 일이 없다.
- 확인: 실행 전후 그 폴더의 `ls | wc -l`. `du` 합계(개당 약 2.3GB)는 복제 블록을 중복해 센 값이라 실제 점유가 아니다.

## PR 규칙
- 브랜치: `git fetch && git switch -c feat/<작업명> origin/develop`. 커밋 메시지는 한국어. main·develop에 직접 push하지 않는다.
- **PR은 `--base develop` 일반 PR** → CI(`check`) 통과 시 develop에 자동 병합 → staging 배포·확인 → 통과하면 main 승격 → 본 D1 마이그레이션·배포·`verify:deploy`까지 간다. **사용자 검수가 필요하면 Draft**(`gh pr create --draft --base develop …`, 예: 콘텐츠 문장·테스트 문항·방침·사용자 몫 결정). Draft는 develop에도 들어가지 않는다. 자동 병합을 막는 다른 방법은 `hold` 라벨.
- **자동 승격은 개발 단계 한정**(사용자 12/4): 저장소 변수 `AUTO_PROMOTE`가 `on`일 때만. 정식 공개 전에 끈다(`gh variable set AUTO_PROMOTE --body off`). `develop → main` PR의 `hold` 라벨로도 멈춘다. 에이전트는 사용자 지시 없이 이 변수·라벨을 바꾸지 않고, main 대상 PR을 직접 병합하지 않는다.
- 급한 수정: `origin/main`에서 브랜치 → PR → main(사용자가 병합) → `gh pr create --base develop --head main`으로 develop에 반영.
- **Actions 분 절약(12/7, 비공개 저장소 무료 월 2,000분이 거의 소진)**: CI 한 번은 약 4~6분이고 작업마다 분 단위로 올려 센다. 그래서
  - PR을 올리기 전에 **로컬에서 `npm run check`와 바꾼 spec만**(`E2E_PORT=… npx playwright test e2e/<바꾼>.spec.ts --project=mobile`) 돌린다. 로컬 전체 E2E는 8GB 맥에서도 금지(분이 아니라 메모리 때문).
  - **CI는 PR당 한 번이 목표**: 같은 브랜치의 푸시는 모아서 한 번에(커밋을 여러 번 만든 뒤 마지막에 push). 새 푸시가 오면 이전 실행은 자동 취소되지만, 취소돼도 이미 쓴 분은 돌아오지 않는다.
  - **작은 PR 여러 개보다 묶는다**: PR 하나마다 검사+E2E, 병합마다 staging 배포·확인·전체 E2E가 한 번씩 돈다. 같은 파일·같은 목적이면 한 PR로.
  - `gh pr create` 직후 라벨·제목·본문을 고치며 이벤트를 늘리지 않는다(라벨은 `--label`로 만들 때 함께. `hold` 말고는 CI가 라벨 이벤트를 무시함).
  - 문서만 바뀐 PR은 가볍게(검사만, 약 2분) 돈다. 문서와 코드를 한 PR에 섞으면 전체가 돈다.
  - PR → develop의 E2E는 mobile 프로젝트만이고, desktop까지의 전체는 승격 직전(deploy-staging)에서 한 번 돈다. desktop 전용 깨짐은 그때 발견되니 데스크톱 레이아웃을 건드렸다면 로컬에서 그 spec을 `--project=desktop`으로 한 번 확인.
- 커밋 끝 트레일러(코디네이터가 준 값 그대로):
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_…
  ```
  PR 본문 끝: `🤖 Generated with [Claude Code](https://claude.com/claude-code)` + 빈 줄 + 세션 주소.
- 작업을 끝내면 `CLAUDE.md`의 "현재 상태"를 같은 PR에서 갱신한다.
- 보고: 바꾼 파일, 무엇을 어떻게 확인했는지(못 한 것 포함), 메인 담당이 실행할 명령, PR 번호, 남은 위험.
- 워크트리(격리) 세션은 메인 체크아웃에서 git을 쓰지 않는다. `git stash` 대신 임시 커밋.

## 지난 주요 결정(요약, 자세한 건 CLAUDE.md·어드민 '결정 기록')
- 11/30 호스팅 Cloudflare Pages + 공감 수 D1, 공감 문구 '나랑 비슷해 / 나랑 달라'. 테마는 기기 설정 + 선택. 테스트 10 → 25문항.
- 12/2 이름 '갈림길' 확정. 철학자 20명(유명도 순). 결과는 계열이 아니라 '가장 닮은 철학자' 한 사람, 선택지 5개, 성향 100점. 홈은 카테고리 팝업 + 카드 넘기기, 질문 상세는 팝업(주소 /q/<id>/). 초상은 저작권 끝난 그림을 연필 소묘로. 카뮈는 저작권 확인 전 제외. 시각 방향은 Claude 위임(무채색 + 파랑 하나).
- 12/3 외부 감사 반영: 테스트 필수 동의 제거, 인용 라벨 정합성(`isDirectQuote`), 닮음은 '아주 가까움 · 82점'(%) 아님, 어드민 루트 미들웨어(인코딩 경로 우회 수정), 의견 보내기 + 어드민 대시보드, 테스트 선택지 어감 다듬기, 홈 팝업 지연 로딩·보안 헤더·공유 취소 버그.
- 홈에 공감 수를 노출하거나 공감 수로 정렬하지 않는다(한쪽 관점만 눈에 띄지 않게).
