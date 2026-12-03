# 비교 철학 웹 (개인 프로젝트)

2030 청년이 일상 질문 하나에 대한 여러 철학자의 관점을 나란히 비교해 보는 웹 서비스. 서비스 이름 "갈림길"(2026-12-02 확정, `src/lib/site.ts`의 `SITE_NAME`), 부제 "같은 질문, 다른 철학자". 혼자 하는 자유 개인 프로젝트이고 수익 목적이 아니다(광고로 운영비만 충당).

## 새 대화를 시작하면
1. 이 파일 → `docs/dev-plan.md`(마일스톤·완료 기준) 순서로 읽는다.
2. `git fetch && git switch -c <작업명> origin/main` 으로 최신 main에서 브랜치를 딴다.
3. 아래 "현재 상태"의 다음 작업부터 진행하고, 끝나면 이 파일의 "현재 상태"를 갱신해 같은 PR에 넣는다.

## 현재 상태 (2026-12-03)
- **서비스 최종 목적**(사용자 2026-12-03): 혼란스러운 청년이 들어와 내 상태가 어떤지, 어떤 철학자가 와닿는지, 내 성향과 맞는지를 깨닫고, 그걸 통해 삶을 어떻게 이끌어 나갈지 생각할 기반과 힘을 얻는 것.
- 성장 콘텐츠 화면·스키마(2026-12-03, PR `growth-content`): `content/practices|ask|crisis/<철학자id>.json`(스키마 `docs/content/growth-schema.md`) → 결과 '{이름}이라면 오늘 이렇게'·'지금 당신에게 묻는 질문'·가장 먼 사람의 '건네는 한마디', 철학자 페이지 '이 사람도 흔들렸다'(소개 다음)·'오늘 해 볼 것', 홈 카테고리 팝업 '요즘 무슨 고민이 있어요?' + 질문 키워드(`topics.json`의 `keyword`). approved만 배포, 예시는 `content/_examples/`(GROWTH_EXAMPLES=1, build:e2e만).
- 완료: M0 세팅, M1 콘텐츠 파이프라인, M2 결과 계산, M3 탐색 화면(홈·대주제·쟁점·카드 표면), CI + 자동 병합(+ 브라우저 E2E 테스트 2026-12-03, `e2e/`), M4 카드 상세 + 설명 구성요소("왜?" 한 번에 하나, Esc·키보드, `#카드id` 딥링크), M5 테스트·결과 화면(`/test` 시작 화면 닉네임 + 안내 한 줄(필수 동의는 12/3 감사 반영으로 없앰) → 25문항 → `/result/[철학자]/#a=…&n=…`. 결과는 가장 닮은 철학자(사용자 결정 12/2): 내 계열 점수와 철학자 성향의 코사인 유사도, `src/lib/scoring/people.ts`. 나 vs 그 사람 비교 막대, 그다음 2명, 가장 먼 1명, 근거로 계열 비율), M7 일부(철학자 페이지 12개, 소개 페이지. 공유 이미지는 시각 방향 결정 뒤), M8 일부(개인정보처리방침 초안, 404·sitemap·robots, 접근성 1차 점검, `docs/launch-checklist.md`)
- 홈 콘텐츠 보강(2026-12-03, PR `home-content`, 사용자 결정): 배치 히어로(부제만, 테스트 버튼은 12/3 사용자 결정으로 뺌: 홈은 테스트를 이미 한 사람이 들어오는 곳, 테스트 진입은 아래쪽 섹션) → **오늘의 한 문장**(`DailySentence`: 한국 날짜로 공개 카드 원문 발췌 하나, 모두에게 같게. 모바일(640px 미만)은 접힘(문장 2줄 + 이름 + 더 보기)이라 375×812에서 첫 카드 위끝 448px(히어로 버튼을 뺀 뒤 더 위로). 순수 함수 `src/lib/content/daily.ts`, 후보 `/data/daily.json`, 높이 고정으로 흔들림 없음) → 카드 넘기기(갈래마다 **대표 카드 한 줄** + 인용 수준, `QuestionCardFace`) → **생각 스타일 7가지**(`StyleGallery`, 누르면 팝업) → 테스트(홈의 유일한 테스트 진입점, 시작 버튼 + 계산 방식 "왜?") → 읽는 법 한 줄. 공감 수는 홈에 안 보임. 홈 DOM 1,128개·HTML 144KB.
- 12/3 자율 진행 결정(전체·이유는 어드민 '결정 기록', `src/app/admin/page.admin.tsx`의 `DECISIONS`): 연결 안 된 질문 5개를 위해 테스트 문항을 더하지 않음 · 카드 1장뿐인 철학자 보강(원효는 원문 미확인으로 보류) · 원효 초상도 실루엣 · 초안 카드 철학자 얼굴이 OG에 나오는 것은 유지 · 디자인 리뷰의 '보기 전환 하나로'·'메뉴에서 질문 카드 빼기'는 12/2 사용자 결정과 충돌해 안 함 · 시장 조사 P1(새 질문 이별·퇴사·비교, 카드 이미지 저장, 새 질문 제안, 캐러셀 정리, 사용자 지시) · 맞대결·인기 투표·이메일 뉴스레터는 안 함(비교 원칙·개인정보 최소) · SNS 계정 @gallimgil·소개글 2안 추천(사용자 확인 대기).
- 감사 2차 결과 화면(2026-12-03, PR `audit2-result`): 결과 후보 = 공개 카드 1장 이상인 철학자(`resultCandidates`, 메인 결정: 근거 카드 없는 결과 금지, 승인되면 자동 복귀. 무작위 2만 명 20/20명·최다 9.7%), 풀 수 없는 결과 링크는 '다시 계산할 수 없어요' 안내, 조사(나와·나는·…것이었어요), 나 vs 그 사람 막대도 평균 대비 순, '이 스타일 자세히'도 설명 한 번에 하나, 본 빌드에 /admin 없음(`page.admin.tsx` + `pageExtensions`, check:built 검사).
- 홈 질문 순서(2026-12-03, PR `question-priority`, 마케팅 질문 점검 #121 ④): `topics.json` 질문마다 `priority`(10 단위, 작을수록 앞)·`priorityReason`(근거 한 줄). 홈 '전체'·대주제별 카드 넘기기와 전체보기는 이 순서(`src/lib/content/priority.ts`), priority 없는 새 질문은 맨 뒤. '2030이 실제로 많이 꺼내는 고민 순서예요 · 왜?'(조사 출처, 공감 수 아님), 전체보기 '전체'는 한 목록 + 질문마다 '왜 이 순서?'. 카드의 '질문 n' 번호는 뺌.
- 지인 테스트 피드백 반영 1차(2026-12-03, PR `friend-feedback-1`): 테스트 시작 화면에 얻는 것·이유·문항 수/시간(자동) 3줄, 첫 문항에도 '이전'(시작 화면으로, 닉네임·답 유지), 문항 화면 상단 '나와 닮은 철학자 찾기 + n/N'. 결과 첫 화면은 결론만(닮은 철학자·생각 스타일·실천 1개(+더 보기)·홈 버튼), 나머지(얼마나 닮았나 근거 막대·어떤 사람·묻는 질문·다음 2명·가장 먼 사람)는 제목·한 줄 요약이 보이는 접힘 섹션. 문항 재설계(선지 수·조응·고민 현실성)는 사용자 결정 대기.
- 결과 화면 다음 행동·막대 합치기(2026-12-03, PR `result-home-cta`, 사용자 요청): 핵심 다음에 '다른 철학자들의 생각도 궁금하다면 · 질문 카드 둘러보기 →'(주요 버튼 하나, `/#me=<철학자>`) + 결론 아래 작은 링크, 공유는 보조(회색 테두리), 작은 '홈으로' 삭제. 아래 '계열별 비율' 목록을 없애고 '나 vs 닮은 철학자' 막대(`CompareBars`)가 평균 대비 %p 순·결론 계열 파란 막대·줄별 '왜?'(점수 준 내 답)를 맡음.
- 결과 화면 위계(2026-12-03, PR `result-hierarchy`, 외부 디자인 리뷰): 맨 위 h1 = '{닉네임}과 가장 닮은 철학자: 이름 · 등급 · 점수' + 초상, 그 아래 생각 스타일 요약(흰 면, '이 스타일 자세히'·'왜 이 스타일?'). 계열별 비율은 결론과 같은 기준(평균 대비 %p 순, 파란 막대는 결론 계열 하나, 줄마다 +n%p와 평균 세로선), 줄 전체가 '왜?' 버튼. 공유 버튼은 채움 1 + 회색 테두리 2.
- UX·성능(2026-12-03, PR `ux-perf`, 외부 감사 남은 지적): 운영 용어('공개된 카드 n/m장' → '철학자 n명'), 홈 제목 위 이름 중복 제거, 공유 창 취소(AbortError) 시 몰래 복사하던 버그·복사 실패 알림(`src/lib/share/web-share.ts`), 꼬리말 링크 24px, 보안 헤더(`public/_headers`: X-Frame-Options·frame-ancestors·Referrer-Policy·nosniff), 홈 팝업 지연 로딩. 팀 브리핑 `docs/agents/`(README·implementation·marketing·audit): 새 에이전트는 이것부터.
- 색·공용 컴포넌트 정리(2026-12-03, PR `color-consistency`): 파랑은 '왜?'·링크·고른 답·활성 주요 버튼·근거에만(장식 파랑 제거, 표는 `docs/design.md` '파랑 사용 규칙'), 공용 버튼 `btn-primary`·`btn-secondary`(비활성 = line 바탕 + muted), 메뉴 뒤 배경 `overlay` 토큰·항목 48px, 모바일 테마 버튼 ◐ 44px·'기기 설정', 어두운 테마 초상 `.portrait`, 테스트 문항 제목 줄바꿈.
- 테스트 v3(2026-12-03, PR `test-v3`, **초안 PR — 사용자 문항 검수 후 병합**): 지인 피드백으로 선지 4개 × 28문항 일상 언어 전면 재작성(작가 4명 영역별 7문항 → 통합: 겹친 장면 3개 새로 씀, 어미 '이럴 때 나는…' 통일, 선지 7개 점수 조정). 자기 일치 19/21(소크라테스·플라톤 → 칸트), 무작위 최다 8.8%, echo 89%. 짧은 링크 3판(`#r=3`, 5진수), 1·2판·문항 수 다른 `#a=`는 '다시 계산할 수 없어요'. 스키마 선지 정확히 4개·`reason`(검수용) 선택 필드, 문항 24~32개. 검수 문서 `docs/content/test-v3.md`.
- 의견 보내기 + 어드민 대시보드(2026-12-03, PR `feedback-admin`): `/feedback/`(글 1000자 + 화면 선택, 이름·이메일·IP 저장 안 함, 1년 뒤 삭제) → `functions/api/feedback.ts` + `src/lib/feedback/`, D1 `feedback` 테이블(`migrations/0002_feedback.sql`), 빌드 변수 `NEXT_PUBLIC_FEEDBACK=1`로 켬. 어드민 `/admin/` '의견·공감' 섹션이 `/admin/api/feedback`·`/admin/api/empathy`(읽기 전용)를 부르고, `scripts/deploy-admin.sh`가 어드민용 wrangler.toml(D1 바인딩 DB)을 만들어 배포.
- API 남용 제한(2026-12-03, PR `api-abuse`·`api-abuse-2`, 외부 감사 1·3차): 공감·의견 POST 모두 Origin 없거나 다르면 403. 회선당 하루 상한(넘으면 429): 공감 같은 카드 50·전체 500, 의견 10. 회선 = IPv4 하나 / IPv6 /56, 그리고 IPv6 /48 넓은 상한(10배, 의견은 50). 의견 사이트 전체 안전판 24시간 1000. IP는 저장 안 하고 '그날 무작위 솔트'(+선택 비밀값 `RATE_SECRET`)의 HMAC 해시·횟수만 `rate_limit`(솔트 `rate_salt`)에 두며 날(KST)이 바뀐 뒤 첫 요청 때 삭제. 그날 안에는 운영자가 되돌릴 수 있는 가명값이라고 방침에 명시. 집계 `rate_stats`(통과·막힘 횟수, 10분 30회 넘는 카드 '급증', 숫자만, 14일) → 어드민 '남용 제한' 표(`/admin/api/limits`). `src/lib/ratelimit/limit.ts`, `migrations/0003·0004`. 테스트 D1 대역 `src/lib/testing/sqlite-d1.ts`(node:sqlite).
- 새 질문 제안(2026-12-03, PR `feedback-idea`, 백로그 DEV-2): 의견 보내기 항목에 `idea: "새 질문 제안"`(`src/lib/feedback/page.ts`), 고르면 글 상자 안내만 "어떤 고민을 철학자들에게 묻고 싶나요?"(`bodyPrompt`). 저장 값·D1 스키마 그대로(`page` = `area:idea`). 어드민 '의견·공감'에 항목 거르기(`/admin/api/feedback?area=<키>`, 서버에서 거름). 어드민은 수동 재배포 필요.
- 카드 이미지 저장(2026-12-03, PR `card-image`, 백로그 DEV-1): 공개 카드마다 1080×1350 JPEG `public/card/<카드id>.jpg`(52장 4.8MB), 카드 상세 맨 아래 '이미지로 저장'(download). 그리는 코드는 캐러셀과 공용 `scripts/card-sheet.tsx`. **카드를 승인·수정하면 `npm run card-images` 후 커밋**(빠지면 `check:built` 실패).
- 홈 디자인 리뷰 반영(2026-12-03, PR `home-design`): 오늘의 한 문장은 접혀도 '원문 발췌' 칩 + '철학자 · 책'이 보이고(감사 2차: '원문 그대로 옮김'·'직접 인용'이라 단정하지 않음, 펼친 제목 '이 카드 요약이 놓친 것'), 고정 높이 대신 같은 틀(문장 2줄 칸)로 CLS 0. 카드 넘기기는 고정 480px 없이 내용 높이(줄 높이 = 덱에서 가장 긴 카드), 첫 카드부터 가운데(cqw), 점 없이 'n / m', 로빙 tabindex(지금 카드만 Tab). 결과 '홈으로' = `/#me=<철학자>`(해시, 저장 안 함) → 홈에 '{철학자}가 답한 질문 n개' 띠(`MeBand`, `src/lib/home-me.ts`, 카테고리 팝업에도 같은 선택지), 카드 초상 accent 테두리. 카드 '자세히 ▼' 텍스트 링크 + 근거 끝 '접기 ▲', 공감 0은 숫자 숨김(누른 뒤 표시), 생각 스타일 줄 여백 16px·세 번째 카드 24px 보임, 쟁점 칩은 제목 앞 9자. 375×812 첫 카드 위끝 396px 유지.
- 정정 기록(2026-12-03, PR `corrections-log`, 백로그 CNT-3): `content/corrections.json`(날짜·대상 card/philosopher/question·무엇을·한 줄 요약·이유, 공개용 문장만, 스키마·검사 `src/lib/content/corrections.ts`·`corrections-data.ts`), 초기 13건 = 12/3 원문 대조의 '고침' 중 뜻 있는 것. `/corrections/`(공개 대상만 최신순, 오류 제보 안내) + 꼬리말·소개 링크 + 카드 상세 '고친 기록 n건'(접힘, 한 번에 하나) + sitemap. 콘텐츠를 고치면 여기에 한 건 추가.
- 외부 감사 3차 작은 수정(2026-12-03, PR `audit3-polish`): 홈 띠 조사 공용 josa로(정약용(다산)이), 정정 기록 머리줄 이름표('고친 것: … · 이유: …')·몽테뉴 문장, 키르케고르 '남긴 생각' 출처를 정정과 같게(『일기』 JJ:167 등), 404 메뉴 의견 링크가 실제 경로를 넘김(하이드레이션 뒤 주소창 값), 철학자 목록 첫 문장은 결과 후보 수 기준, 결과 후보가 아닌 철학자의 /result/는 결과처럼 보이지 않게(noindex).
- 검색·공유(2026-12-03, PR `seo-share`): 질문 19개 링크 미리보기 `public/og/q/<id>.jpg`(`npm run og`가 철학자 것과 함께 그림, 콘텐츠 검사가 파일 존재 확인), 페이지 metadata는 `src/lib/seo/meta.ts`의 `pageMeta`(openGraph·twitter·canonical), JSON-LD `src/lib/seo/jsonld.ts`(WebSite·질문 WebPage+Quotation·철학자 Person·대주제 CollectionPage), 사이트맵 `src/lib/seo/sitemap.ts`(lastmod = 승인일). 빌드 뒤 `npm run check:built`(CI도 실행). 설명은 `docs/growth/seo-share.md`.
- 초상 3판(2026-12-03, PR `portraits-v3`, 디자인 리뷰 반영): 21명 모두 `scripts/portraits/sketch.py` 한 기준(얼굴 높이 = 원 지름 약 58%, GrabCut으로 배경을 종이색으로 평탄화, 같은 잡티·명암·선 파라미터 `P`) → `public/portraits/<id>.webp`(평균 약 5KB). 원본은 `fetch.py`가 `content/portraits.json` 출처 그대로 다시 받음. 원효는 보살상이라 실루엣(출처 목록에서 뺌), 베유·원효 실루엣은 같은 연필 빗금 상반신 `silhouette.webp`. 초상은 `bg-line` 원형 자리표시 위에 지연 로딩(CLS 0).
- 오늘 해 볼 것(실천) 초안(2026-12-03, PR `content-practices`, 사용자 검수 전 draft): 철학자 21명 × 2~3개 = 53개 `content/practices/<id>.json`(title·how·why·source·original·ko·quoteType·limits). 원문은 공개 원전과 글자 대조(`docs/content/verification-2026-12.md` '실천 대조'). zod 스키마·화면은 구현 팀 몫.
- M6 코드 완료(공감 API = Cloudflare Pages Function + D1, GA4 이벤트 7개, 공유 링크 UTM). **남은 것: Cloudflare 계정·Pages 프로젝트·D1 생성, GA4 측정 ID** → 받으면 `wrangler.toml`의 database_id, 배포 환경 변수(`NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_EMPATHY=1`) 넣고 GA4 실시간 보고서로 확인.
- 학파 재검토(2026-12-03, 사용자 지시, 독립 검수 2명 일치분): 시몬 베유 불교→공동체, 칸트 공동체→스토아, 플라톤·키르케고르·쇼펜하우어·붓다·정약용 성향 조정, 실존 계열 요약 '남이 정한 답 대신 내가 선택하고 책임진다', 정정 기록 7건. 테스트 v3 기준 '그 사람처럼 답하면 그 사람' 19→20/21, 무작위 21/21·최다 9.7%.
- 질문 합침(2026-12-03, 사용자 결정): '남의 시선'+'비교' → `relation-gaze` "남의 시선과 비교에서 자유로울 수 있을까?"(갈래 4개·카드 6장), 비교 카드 2장 id 변경(relation-compare-laozi·nietzsche → relation-gaze-*), 루소 비교 카드는 `_excluded`, 옛 주소 `/q/relation-compare/`는 `public/q/relation-compare/index.html`(meta refresh + canonical). 질문 21개·카드 68장.
- 전체 승인(2026-12-03, 사용자 "전부 ㄱㅊ", `npm run approve -- --all-drafts`): 초안 카드 17장·시몬 베유 심화·성장 콘텐츠 158항목 승인 → 질문 22개·카드 69장 모두 공개, 철학자 심화 21명 공개, 대기 echo 3개 적용.
- 토마스 아퀴나스 추가(2026-12-03, PR `add-aquinas`, 지인 피드백 → 사용자 결정): `thomas-aquinas`, 공동체 계열(공동체 52·스토아 20·불교 10·실존 8·에피쿠로스 6·염세 4). 카드 3장 draft(행복 새 갈래 `beyond-this-world` '이 세상 무엇도 다 채우지 못한다' + divide 수정, 사랑 `love-as-art`, 분노 `right-anger`), 심화·실천 3·묻는 질문 3+toOpposite·흔들림(가족의 감금) 모두 draft, 초상 크리벨리 1476(PD-Art). 라틴어 원문 대조 `docs/content/verification/aquinas.md`(9개 모두 Corpus Thomisticum과 일치). 검수 명령: `npm run approve -- life-happiness-thomas-aquinas relation-love-thomas-aquinas anxiety-anger-thomas-aquinas thinker:thomas-aquinas practices:thomas-aquinas ask:thomas-aquinas opposite:thomas-aquinas crisis:thomas-aquinas`.
- 콘텐츠: 질문 19개(대주제 4개: 일·진로·관계·불안·마음·인생·죽음), 카드 59장 모두 공개(4차 22장 + 빈 관점 2장 검수 통과 2026-12-02, 새 질문 10개 취업·돈·친구·가족·용서·분노·행복·죽음·사람·자유). 명단 다양성(사용자 결정 2026-12-03, `docs/content/roster-balance.md`): 한 철학자당 카드 5장 상한(`validate.ts`의 `MAX_CARDS_PER_PHILOSOPHER`, 초안 포함) → 아리스토텔레스 9→5, 쇼펜하우어 7→5, 에피쿠로스 6→5로 7장을 `content/_excluded/cards/`에 보관, 시몬 베유 추가(철학자 21명, 카드 54장 = 공개 52 + 베유 초안 2, 베유 심화 초안, 초상은 사진 저작권이 불확실해 실루엣). 원문 대조(2026-12-03): `docs/content/verification-2026-12.md`. '이 사람도 흔들렸다'(2026-12-03, PR `content-crisis`): `content/crisis/<철학자id>.json` 21명 1편씩(age·title·story·heldOnto·sources·uncertain), 모두 draft, 원전 대조는 같은 문서 '흔들림 이야기 대조' 절(사르트르 회고·마르크스 독일어 원문 미확인). 화면·zod 스키마는 구현 팀 몫. 새 질문 3개 초안(2026-12-03, 시장 조사 CNT-1): 이별(`relation-breakup`)·퇴사(`work-quit`)·비교(`relation-compare`), 카드 9장 draft → 질문 22개. 공개 카드가 없는 질문은 배포 목록에서 숨김(`visibleTopics`). 검토용 미리보기 https://drafts.philosophy-project.pages.dev (초안 포함, noindex, 수동 배포). 철학자 페이지 심화(`content/thinkers/<id>.json`: 주장 펼쳐보기 근거·원문·반론 + 핵심 개념 + 생애, approved만 공개) 20명 모두 공개(검수 통과 2026-12-02). 홈 보기 방식: 카드 / 전체보기(질문·관점 목록) / 철학자(계열별 얼굴 격자). 철학자 남긴 생각은 3개 + 출처(책·장), 테스트 25문항 검수 통과(선택지 4개분). 12/2 선택지 5개로 늘리며 추가한 25개(각 문항 e)도 12/2 검토용 링크에서 함께 승인. 카뮈는 국내 저작권 확인 전까지 제외(사용자 결정 12/2, `content/_excluded/`에 보관). 남은 것: 프롬 인용 쪽수. 카드 초안 작성·검수는 계획 문서 '할 일' 탭 일정대로.
- 점검 메모(2026-12-02): ① 테스트 변별 — "그 사람처럼 답하면 그 사람이 나옴" 20명 중 16명(소크라테스·플라톤·칸트→정약용, 몽테뉴→에피쿠로스). 20명 중 8명이 공동체 계열이라 7축 성향만으로는 더 못 가름(성향 조정을 여러 번 해 봤지만 다른 사람이 끌려와 되돌림). 12/2 시험: 선택지와 이어진 카드(echo)를 가산점으로 쓰면 개수·비율 방식 모두 16 → 10~13/20으로 나빠져(이어진 선택지가 많은 사람이 이득) 넣지 않음. 대신 비어 있던 선택지 21개를 뜻이 맞는 카드와 이어 결과 설명 근거가 붙는 비율 47% → 70%. 더 가르려면 계열 축을 늘리거나 문항을 바꿔야 함. 무작위 분포는 20/20명·최대 9.7%로 정상. ② 홈 속도 — 실사이트 느린 4G·휴대폰 CPU에서 첫 화면 1.5초·막힘 76ms·전송 411KB로 기준 안. 12/3 팝업 내용을 열 때 불러오도록 바꿔(`/data/q/<id>.json`, `LazyQuestionDetail`) 홈 DOM 3,909 → 810개, HTML 758KB → 168KB.
- 확정(2026-11-30): 호스팅 Cloudflare Pages, 공감 수 저장 Cloudflare D1, 공감 버튼 문구 "나랑 비슷해 / 나랑 달라".
- 서비스 이름 '갈림길' 확정(사용자 12/2). 도메인·GA4는 나중에(사용자 12/2, 먼저 꺼내기 전까지 진행하지 않음). 시각 방향은 `docs/design.md`(설명 가능성 기준, 12/2 Claude에 위임해 정함: 결론→"왜?"→근거 위계, 무채색+파랑 하나, 갈림길 마크). 공유 이미지는 토큰 절약을 위해 나중에(`share-image` 브랜치에 일부). GA4는 실사용자 테스트 전까지 보류. 연락처 hsoo3844@naver.com(사용자가 연락용으로 줌).
- 배포(2026-12-02 첫 배포): https://philosophy-project.pages.dev — Cloudflare Pages 프로젝트 `philosophy-project`, D1 `philosophy-empathy`(APAC). 배포는 자동: PR 자동 병합 직후(또는 main 직접 push 뒤) GitHub Actions `deploy` 작업이 D1 마이그레이션 → 빌드 → `wrangler pages deploy`. 필요한 것: secret `CLOUDFLARE_API_TOKEN`, 변수 `CLOUDFLARE_ACCOUNT_ID`(설정됨). 수동은 `gh workflow run check.yml` 또는 이 컴퓨터에서 `fnm exec --using=22 npm run deploy`.
- 아직 안 만든 외부 계정: GA4(나중에, 사용자 12/2). 측정 ID를 받으면 `NEXT_PUBLIC_GA_ID=G-… npm run deploy`.
- 어드민(12/2): https://philosophy-admin.pages.dev — 별도 Cloudflare Pages 프로젝트 `philosophy-admin`, HTTP 기본 인증(`functions/admin/_middleware.ts`, 계정은 그 프로젝트 비밀값 `ADMIN_USER`·`ADMIN_PASSWORD`에만, 저장소에 두지 않음). 내용: 현황(자동 집계)·지인 검증 키트(과제·관찰·질문지·기록 양식·계속 여부 기준)·결정 기록(`src/app/admin/page.admin.tsx`, `ADMIN_SITE=1` 빌드에서만 만들어지고 본 사이트에서는 404). 배포는 수동 `npm run deploy:admin`(이 컴퓨터, `scripts/deploy-admin.sh`).

## 문서
- 에이전트 팀 브리핑: `docs/agents/README.md`(역할·파일 지도·명령·PR 규칙) + 역할별 implementation / marketing / audit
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
- 명령: `npm run dev`(초안 카드 포함) · `npm run check`(타입 검사·린트·단위 테스트·콘텐츠 검사) · `npm run build` → `out/`(approved 카드만) · `SHOW_DRAFTS=1 npm run build`(초안 포함 미리보기) · `npm run approve -- <카드id…|--all-drafts> [--dry-run]`(검수 통과 반영: status·reviewedAt·OG·카드 이미지·대기 echo `content/pending-on-approve.json`·검사까지) · 이미지 장부: `npm run og`·`card-images`가 `public/{og,card}/manifest.json`에 그림 HTML 해시를 적고, 콘텐츠가 바뀌었는데 다시 안 그리면 `npm run check`가 '이미지 낡음'으로 실패(감사 3차 N8)
- 브라우저 자동 테스트(E2E, Playwright + axe): `npm run build:e2e && npm run e2e`(`e2e/`, 모바일 390·데스크톱 1280, 핵심 화면은 밝게·어둡게). 로컬은 설치된 Chrome, CI는 Chromium. 공감·의견 API는 테스트가 가짜로 응답. 실패 리포트는 `playwright-report/`(CI는 아티팩트). 선택자는 역할·라벨 위주, 고정 대기 대신 상태 기다리기.
- Git: GitHub `hsoo3844/philosophy_project`(비공개). 기능 브랜치 → push → `gh pr create` → GitHub Actions `check`(검사·빌드·E2E) 통과 시 `automerge` 작업이 자동 병합하고 브랜치를 지운다. 자동 병합을 막으려면 Draft PR 또는 `hold` 라벨. 커밋 메시지는 한국어.
- 백그라운드(job) 세션은 작업 공간 격리 규칙 때문에 메인 체크아웃에서 git을 못 쓰고 main에 직접 병합·push하지 않는다. 일반 대화 세션에서는 제한 없음.

## 코드 규칙
- 인용 수준 라벨은 카드의 굵은 한 줄(후킹)에 대한 것. '직접 인용'은 후킹 어절이 원문 발췌 번역에 같은 순서로 모두 있을 때만(`validate.ts`의 `isDirectQuote`, 감사 12/3). 이야기를 요약한 후킹은 '해석'.
- 결과의 닮음은 '아주 가까움 · 82점'처럼 등급 먼저(`closeness`). 50점 = 닮지도 다르지도 않음이라 %로 쓰지 않는다.
- 카드는 `status: "approved"`일 때만 배포 빌드에 나온다(`publishedCards`). approved에는 `reviewedAt` 필수.
- 카드 id = `<쟁점id>-<철학자id>`. 글자 수: 후킹 25 · 배경 200 · 해설 400 · 발췌(한국어) 60.
- 테스트 선택지 점수 합은 2점(+2 하나 또는 +1·+1). 계열별 최대 점수가 평균의 ±15% 안(문항 24~32개일 때 검사, `validate.ts`의 `testBalance`). 문항마다 선택지 정확히 4개, `reason`은 검수용(화면에 안 씀).
- `scoreTest`는 순수 함수다. 결과 화면과 공유 링크(`#a=`, 해시라 GA로 안 나감)가 같은 기여 답변(contributions)으로 "왜?"를 보여준다.
- 색은 `globals.css`의 토큰(bg, surface, ink, muted, line, accent, draft)만 쓴다. 테마는 기본이 기기 설정, 머리글에서 시스템/밝게/어둡게 선택(사용자 결정 2026-11-30, `src/lib/theme.ts`). 밝은·어두운 두 벌 모두 대비 확인.

## 원칙
- **서비스 최종 목적**: 혼란스러운 청년이 내 상태·와닿는 철학자·내 성향과의 맞음을 깨닫고, 삶을 이끌어 갈 기반과 힘을 얻는 것(사용자 2026-12-03). 새 기능은 이 목적에 비춰 판단한다.
- **UI/UX는 explainability(설명 가능성) 중심.** 결과 비율, 철학자 추천, 관점 대립 배치, 요약 문장, 정렬 순서마다 "왜?"를 한 번에 볼 수 있게 한다. 근거 = 점수를 준 내 답, 인용 수준(직접 인용/의역/해석), 원문·위치, '이 요약이 놓친 것'. 설명은 기본 접힘·한 번에 하나만 펼침, 단 관점 축 문장과 인용 수준 라벨은 항상 보임.
- 번역본 문장을 그대로 쓰지 않는다. 저작권 만료 원서는 원어에서 직접 번역하고, 보호 중인 저작물(프롬, 사르트르 등)은 한 문장 이내 인용 + 출처. 카뮈는 국내 보호기간 확인 필요.
- 시장 조사는 최근 3개년 자료를 최대한 많이, 원문 페이지를 직접 열어 확인한 수치만 쓴다.

## 확정 사항
- 일정: 2026-11-30 주부터 조금씩. 사용자 부담은 주 1~2시간(검수 위주). 2027-02-15 공개, 3/15 4주 지표 점검. (12/28 팀 발표는 이 프로젝트와 무관, 사용자 12/2)
- MVP: 대주제 일·진로 / 관계 / 불안·마음, 쟁점 9개, 카드 27장, 철학자 20명(2026-12-02: 11 → 61 → 32(유명세+다양성) → 20(유명도 순, 20번째 세네카). 빠진 41명은 `content/_excluded/`(철학자·초상·카드·심화), 그 결과 링크는 예전 주소로 남겨 다시 계산. 비게 된 관점은 남은 사람으로 채움: 사랑 "받기보다 하는 것"(아리스토텔레스), 가족 "내 길은 내가"(사르트르). 카뮈는 저작권 확인 전까지 제외). 철학자마다 성향 프로필(계열 7개에 100점, 12/2 10점 → 100점) + 이유 한 줄, 성향 테스트 25문항(변별력 때문에 10 → 25, 사용자 결정 2026-11-30), 문항마다 선택지 5개(4 → 5, 사용자 결정 2026-12-02)·사상 계열 7개. → 2026-12-03 테스트 v3(사용자 결정, 지인 피드백 "선지가 너무 많음"·어미 호응): 선지 4개 × 28문항 일상 언어로 전면 재작성, 짧은 링크 3판(5진수 + 확인값). 1·2판 링크와 문항 수가 다른 `#a=` 링크는 옛 문항 세트라 '다시 계산할 수 없어요' 안내. 검수 문서 `docs/content/test-v3.md`.
