# 비교 철학 웹 (개인 프로젝트)

2030 청년이 일상 질문 하나에 대한 여러 철학자의 관점을 나란히 비교해 보는 웹 서비스. 서비스 이름 초안 "갈림길"(확정 아님, `src/lib/site.ts`의 `SITE_NAME`), 부제 "같은 질문, 다른 철학자". 혼자 하는 자유 개인 프로젝트이고 수익 목적이 아니다(광고로 운영비만 충당).

## 새 대화를 시작하면
1. 이 파일 → `docs/dev-plan.md`(마일스톤·완료 기준) 순서로 읽는다.
2. `git fetch && git switch -c <작업명> origin/main` 으로 최신 main에서 브랜치를 딴다.
3. 아래 "현재 상태"의 다음 작업부터 진행하고, 끝나면 이 파일의 "현재 상태"를 갱신해 같은 PR에 넣는다.

## 현재 상태 (2026-11-30)
- 완료: M0 세팅, M1 콘텐츠 파이프라인, M2 결과 계산, M3 탐색 화면(홈·대주제·쟁점·카드 표면), CI + 자동 병합, M4 카드 상세 + 설명 구성요소("왜?" 한 번에 하나, Esc·키보드, `#카드id` 딥링크), M5 테스트·결과 화면(`/test` 시작 화면 닉네임·동의 → 25문항 → `/result/[철학자]/#a=…&n=…`. 결과는 가장 닮은 철학자(사용자 결정 12/2): 내 계열 점수와 철학자 성향의 코사인 유사도, `src/lib/scoring/people.ts`. 나 vs 그 사람 비교 막대, 그다음 2명, 가장 먼 1명, 근거로 계열 비율), M7 일부(철학자 페이지 12개, 소개 페이지. 공유 이미지는 시각 방향 결정 뒤), M8 일부(개인정보처리방침 초안, 404·sitemap·robots, 접근성 1차 점검, `docs/launch-checklist.md`)
- M6 코드 완료(공감 API = Cloudflare Pages Function + D1, GA4 이벤트 7개, 공유 링크 UTM). **남은 것: Cloudflare 계정·Pages 프로젝트·D1 생성, GA4 측정 ID** → 받으면 `wrangler.toml`의 database_id, 배포 환경 변수(`NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_EMPATHY=1`) 넣고 GA4 실시간 보고서로 확인.
- 콘텐츠: 질문 19개(대주제 4개: 일·진로·관계·불안·마음·인생·죽음), 카드 69장 = 44장 공개(1~3차 검수 통과 2026-12-02) + 4차 25장 초안(새 질문 10개: 취업·돈·친구·가족·용서·분노·행복·죽음·사람·자유). 공개 카드가 없는 질문은 배포 목록에서 숨김(`visibleTopics`). 검토용 미리보기 https://drafts.philosophy-project.pages.dev (초안 포함, noindex, 수동 배포). 철학자 페이지 심화(`content/thinkers/<id>.json`: 주장 펼쳐보기 근거·원문·반론 + 핵심 개념 + 생애, approved만 공개) 8명 초안(에피쿠로스·아리스토텔레스·니체·쇼펜하우어·붓다·공자·에픽테토스·칸트), 나머지 24명은 검수 뒤. 홈 보기 방식: 카드 / 전체보기(질문·관점 목록) / 철학자(계열별 얼굴 격자). 철학자 남긴 생각은 3개 + 출처(책·장), 테스트 25문항 검수 통과(선택지 4개분). 12/2 선택지 5개로 늘리며 추가한 25개(각 문항 e)는 검수 대기. 카뮈는 국내 저작권 확인 전까지 제외(사용자 결정 12/2, `content/_excluded/`에 보관). 남은 것: 프롬 인용 쪽수. 카드 초안 작성·검수는 계획 문서 '할 일' 탭 일정대로.
- 확정(2026-11-30): 호스팅 Cloudflare Pages, 공감 수 저장 Cloudflare D1, 공감 버튼 문구 "나랑 비슷해 / 나랑 달라".
- 미정: 서비스 이름 확정(초안 갈림길). 시각 방향은 `docs/design.md`(설명 가능성 기준, 12/2 Claude에 위임해 정함: 결론→"왜?"→근거 위계, 무채색+파랑 하나, 갈림길 마크). 공유 이미지는 토큰 절약을 위해 나중에(`share-image` 브랜치에 일부). GA4는 실사용자 테스트 전까지 보류. 연락처 hsoo3844@gmail.com(사용자가 연락용으로 줌).
- 배포(2026-12-02 첫 배포): https://philosophy-project.pages.dev — Cloudflare Pages 프로젝트 `philosophy-project`, D1 `philosophy-empathy`(APAC). 배포는 자동: PR 자동 병합 직후(또는 main 직접 push 뒤) GitHub Actions `deploy` 작업이 D1 마이그레이션 → 빌드 → `wrangler pages deploy`. 필요한 것: secret `CLOUDFLARE_API_TOKEN`, 변수 `CLOUDFLARE_ACCOUNT_ID`(설정됨). 수동은 `gh workflow run check.yml` 또는 이 컴퓨터에서 `fnm exec --using=22 npm run deploy`.
- 아직 안 만든 외부 계정: GA4. GA4 측정 ID를 받으면 `NEXT_PUBLIC_GA_ID=G-… npm run deploy`. 필요해지는 마일스톤(M6, M8)에서 사용자에게 요청한다.

## 문서
- 원 기획안: `docs/blueprint.md`
- 개발 계획: `docs/dev-plan.md`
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
- 명령: `npm run dev`(초안 카드 포함) · `npm run check`(타입 검사·린트·단위 테스트·콘텐츠 검사) · `npm run build` → `out/`(approved 카드만) · `SHOW_DRAFTS=1 npm run build`(초안 포함 미리보기)
- Git: GitHub `hsoo3844/philosophy_project`(비공개). 기능 브랜치 → push → `gh pr create` → GitHub Actions `check`(검사·빌드) 통과 시 `automerge` 작업이 자동 병합하고 브랜치를 지운다. 자동 병합을 막으려면 Draft PR 또는 `hold` 라벨. 커밋 메시지는 한국어.
- 백그라운드(job) 세션은 작업 공간 격리 규칙 때문에 메인 체크아웃에서 git을 못 쓰고 main에 직접 병합·push하지 않는다. 일반 대화 세션에서는 제한 없음.

## 코드 규칙
- 카드는 `status: "approved"`일 때만 배포 빌드에 나온다(`publishedCards`). approved에는 `reviewedAt` 필수.
- 카드 id = `<쟁점id>-<철학자id>`. 글자 수: 후킹 25 · 배경 200 · 해설 400 · 발췌(한국어) 60.
- 테스트 선택지 점수 합은 2점(+2 하나 또는 +1·+1). 계열별 최대 점수가 평균의 ±15% 안(문항 25개 완성 시 검사, `validate.ts`의 `testBalance`).
- `scoreTest`는 순수 함수다. 결과 화면과 공유 링크(`#a=`, 해시라 GA로 안 나감)가 같은 기여 답변(contributions)으로 "왜?"를 보여준다.
- 색은 `globals.css`의 토큰(bg, surface, ink, muted, line, accent, draft)만 쓴다. 테마는 기본이 기기 설정, 머리글에서 시스템/밝게/어둡게 선택(사용자 결정 2026-11-30, `src/lib/theme.ts`). 밝은·어두운 두 벌 모두 대비 확인.

## 원칙
- **UI/UX는 explainability(설명 가능성) 중심.** 결과 비율, 철학자 추천, 관점 대립 배치, 요약 문장, 정렬 순서마다 "왜?"를 한 번에 볼 수 있게 한다. 근거 = 점수를 준 내 답, 인용 수준(직접 인용/의역/해석), 원문·위치, '이 요약이 놓친 것'. 설명은 기본 접힘·한 번에 하나만 펼침, 단 관점 축 문장과 인용 수준 라벨은 항상 보임.
- 번역본 문장을 그대로 쓰지 않는다. 저작권 만료 원서는 원어에서 직접 번역하고, 보호 중인 저작물(프롬, 사르트르 등)은 한 문장 이내 인용 + 출처. 카뮈는 국내 보호기간 확인 필요.
- 시장 조사는 최근 3개년 자료를 최대한 많이, 원문 페이지를 직접 열어 확인한 수치만 쓴다.

## 확정 사항
- 일정: 2026-11-30 주부터 조금씩. 12/28 팀 발표 전에는 사용자 부담 주 1~2시간(카드 3~4장 검수). 2027-02-15 공개, 3/15 4주 지표 점검.
- MVP: 대주제 일·진로 / 관계 / 불안·마음, 쟁점 9개, 카드 27장, 철학자 32명(2026-12-02 "최대한 많이 수집"으로 11 → 61, 같은 날 "유명세+다양성"으로 32명. 빠진 29명은 `content/_excluded/philosophers.json`, 그 링크는 예전 주소로 남김. 카드는 21명; 카뮈는 저작권 확인 전까지 제외). 철학자마다 성향 프로필(계열 7개에 100점, 12/2 10점 → 100점) + 이유 한 줄, 성향 테스트 25문항(변별력 때문에 10 → 25, 사용자 결정 2026-11-30), 문항마다 선택지 5개(4 → 5, 사용자 결정 2026-12-02. 짧은 링크 2판 = 6진수, 1판 링크도 읽음)·사상 계열 7개.
