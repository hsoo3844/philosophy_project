# 이용 통계 이벤트 (GA4) · 시간 기록

이벤트 이름과 파라미터는 `src/lib/analytics/events.ts`의 `AnalyticsEvent` 타입으로만 정한다. **이벤트마다 답하려는 질문이 있어야 하고, 없으면 만들지 않는다**(사용자 원칙: 설명 가능성 = 왜 만들었는지 뚜렷하게).

공통 규칙
- 개인 식별 정보·답 내용 원문 금지. 테스트에서 고른 선지, 닉네임, 결과 주소의 `#` 뒤는 어떤 이벤트에도 넣지 않는다. 시간 이벤트는 **문항 id·순번·시간·횟수**만.
- 랜덤 결과 화면에서는 아무 이벤트도 보내지 않는다(`track()`의 `onRandomResult`, 결과 화면 page_time은 `disabled`로 한 번 더).
- GA 측정 ID(`NEXT_PUBLIC_GA_ID`)가 빌드에 없으면 gtag가 없어 아무것도 안 보낸다(로컬·staging·미리보기는 원래 없음).

## 지금 상태 (2026-12-09)
- **본 사이트에 GA 측정 ID가 없다.** CI 배포 빌드(`check.yml` deploy·`daily-order.yml`) 환경에 `NEXT_PUBLIC_GA_ID`가 없고, 저장소 변수·비밀값에도 없으며, 실사이트 HTML에 `googletagmanager`가 없다. 그래서 아래 이벤트는 코드에만 있고 실제로는 어디에도 쌓이지 않는다.
- GA를 켜려면 ID만으로는 부족하다: CSP가 막는다. `scripts/csp-lib.ts`의 `script-src`에 `https://www.googletagmanager.com`, `public/_headers`의 `connect-src`에 `https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com`를 더해야 gtag가 뜨고 보낸다. (GA4 켜기는 사용자 결정 '나중에', 12/2 → 결정 필요 항목으로 올림)

## 이벤트 표

| 이벤트 | 언제 | 파라미터 | 왜(답하려는 질문) |
|---|---|---|---|
| `question_view` | 쟁점 화면·팝업을 열 때 | `question`(쟁점 id) | 어떤 질문이 사람을 끄는가 → 홈 질문·새 쟁점 우선순위 |
| `card_open` | 카드 상세를 펼칠 때 | `card` | 어떤 관점 카드가 읽히는가 → 카드 보강·교체 |
| `explain_open` | "왜?" 설명을 열 때 | `kind`, `card?` | 설명 가능성 장치가 실제로 쓰이는가, 어떤 '왜'가 궁금한가 |
| `test_start` | 테스트 '시작하기' | 없음 | 시작 대비 완주율(이탈) |
| `test_complete` | '결과 보기' | `top`(가장 큰 생각의 결), **`duration_ms`**(12/9) | 완주 수·결과 분포, **29문항이 실제로 몇 분 걸리나**(시작 화면의 '약 N분' 안내가 맞나, 문항 수가 부담인가) |
| **`question_time`**(12/9) | 테스트 문항에서 '다음'·'결과 보기'를 누를 때 | `test`(`full`/`quick`), `test_question`(문항 id), `position`(1~29), `answer_ms`, `changes`, `revisit` | **어느 문항이 오래 걸리거나 헷갈리나**(답 바꿈이 많은 문항 = 선지가 비슷하거나 문장이 어려움 → 선지 검수 대상), **어디서 그만두나**(마지막으로 보낸 `position`) |
| **`page_time`**(12/9) | 화면을 떠날 때(다른 화면으로 이동·탭 닫기·pagehide) 한 번 | `page`(아래), `active_ms`, `scroll_pct`(결과 화면만: 0/25/50/75/100) | **결과 화면을 실제로 읽나**(몇 초 머물고, '생각의 결 비율'·'다른 철학자와 비교'가 있는 아래까지 내려가나 → 결과 화면 길이·순서 판단), 주요 탭 화면이 읽히는가(질문·철학자·개념 사전·명언 출처) |
| `share` | 결과·테스트 공유, 이미지 저장 | `method`, `target`, `school` | 결과가 공유할 만한가 → 공유 카드·이미지 개선 |
| `empathy` | 공감 버튼 | `card`, `kind` | 카드가 와닿는가(나랑 비슷/다름) |

`page` 값: `home`(/) · `question`(/q/…) · `test`(/test/, 시작 화면과 문항 전체) · `result`(/result/…, 답으로 계산한 결과일 때만) · `myths` · `philosophers`(목록) · `philosopher`(/philosophers/<id>/) · `concepts`. 어드민·지인 검증·방침·소개 같은 부수 화면은 재지 않는다(답할 질문이 없음).

참고: GA4도 화면별 참여 시간(`user_engagement`)을 자동으로 잰다. 그래도 `page_time`을 따로 두는 이유는 ① 결과 화면 스크롤 구간(GA 기본 스크롤은 90% 하나뿐) ② 결과 화면을 '답으로 계산한 결과'만 골라 랜덤 결과·답 없는 링크를 빼야 해서 ③ 아래 D1 원본 기록을 붙일 때 같은 값을 쓰기 위해서다.

## 재는 방법
- 활성 시간 = 탭이 보이는 동안만(`document.visibilityState`, `visibilitychange`에서 멈춤·다시 시작). 다른 탭·앱에 가 있던 시간은 빠진다. 공통 도구 `src/lib/analytics/timing.ts`의 `ActiveTimer`.
- 상한 30분(`MAX_ACTIVE_MS`): 넘으면 1,800,000으로 보낸다(켜 두고 잊은 탭). 분석 때 이 값은 '30분 이상'으로 읽는다.
- `page_time` 보내는 때: 같은 문서 안 이동(탭·링크)이면 그 화면 컴포넌트가 사라질 때, 탭 닫기·새로고침·문서 이동이면 `pagehide`. 뒤로 가기 캐시로 돌아오면(`pageshow` persisted) 새로 잰다. 떠날 때 보내는 이벤트는 gtag `transport_type: beacon`.
- 한계: 모바일 브라우저를 백그라운드에서 강제 종료하면 `pagehide`가 오지 않아 그 화면 기록이 빠질 수 있다(숨을 때 매번 보내면 한 화면이 여러 번 세져 택하지 않음). 팝업(질문·철학자 팝업)은 주소가 바뀌므로 그 동안은 팝업 화면 종류로 따로 잰다. 결과 화면 위 팝업 시간은 결과 화면 시간에도 들어간다(결과 화면은 그대로 떠 있음).
- `question_time`: 문항이 보이기 시작할 때부터 '다음'을 누를 때까지. `changes` = 이미 고른 답을 다른 선지로 바꾼 횟수(처음 고른 것은 0). `revisit` = '이전'으로 돌아와 다시 지나간 문항(그 방문을 따로 한 번 보냄). '이전'을 누른 방문은 보내지 않는다.
- `test_complete.duration_ms`: '시작하기'부터 '결과 보기'까지 활성 시간. 도중 새로고침하면 이 탭 sessionStorage의 진행 기록(`test-progress:v3`의 `t`)에서 이어 센다(답을 고를 때마다 저장).
- 성능: 스크롤 측정은 결과 화면에서만, `passive` 리스너 + 프레임당 한 번 계산. 그 밖에는 화면당 리스너 3개(visibilitychange·pagehide·pageshow)뿐이다.

## GA4에 등록할 것 (ID를 넣을 때 함께)
GA4는 이벤트 파라미터를 **맞춤 측정기준(dimension)·측정항목(metric)으로 등록해야** 보고서·탐색에서 보인다(등록 전 데이터는 소급 안 됨). 관리 → 맞춤 정의, 범위는 모두 '이벤트'.

| 파라미터 | 종류 | 단위 | 쓰는 이벤트 |
|---|---|---|---|
| `page` | 측정기준 | | page_time |
| `scroll_pct` | 측정기준 | | page_time(결과) |
| `test` | 측정기준 | | question_time |
| `test_question` | 측정기준 | | question_time |
| `position` | 측정기준 | | question_time (순서대로 묶어 이탈 곡선) |
| `revisit` | 측정기준 | | question_time |
| `active_ms` | 측정항목 | 밀리초 | page_time |
| `answer_ms` | 측정항목 | 밀리초 | question_time |
| `duration_ms` | 측정항목 | 밀리초 | test_complete |
| `changes` | 측정항목 | 표준 | question_time |
| 기존: `question`, `card`, `kind`, `top`, `method`, `target`, `school` | 측정기준 | | 기존 7개(아직 등록된 적 없음) |

합계 측정기준 13개·측정항목 4개로 GA4 무료 한도(이벤트 범위 측정기준 50·측정항목 50) 안. 데이터 보존은 방침 2번에 맞춰 2개월. GA4는 평균만 쉽게 보여 주고 중앙값·분포는 탐색 보고서에서도 어렵다 → 아래 D1 안이 필요한 이유.

## 1단계 테스트(/test/quick)에 붙일 곳 (`feat/quick-test` 합칠 때)
이번 브랜치에는 붙이지 않았다. 합칠 때 이 표대로 더한다(타입 `AnalyticsEvent`에 `quick_test_start`·`quick_test_complete` 추가).

| 이벤트 | 붙일 곳(`feat/quick-test` 기준) | 파라미터 | 왜 |
|---|---|---|---|
| `quick_test_start` | `src/components/quick/QuickFlow.tsx`의 `start()` | 없음 | 1단계 시작 대비 완주율 |
| `question_time` (`test: "quick"`) | 같은 파일 `commit()`(카드 한 장에 맞다/아니다를 확정할 때) | `test_question`=카드 id, `position`=자리 번호(1부터), `answer_ms`, `changes`=0(넘기기는 바꿀 수 없음), `revisit`=`back()`으로 돌아온 카드 | 어느 카드에서 오래 망설이나·되돌리나(장면 그림·문장 검수) |
| `quick_test_complete` | 결말이 정해질 때(`done`이 true가 되는 `commit()`), 문서 이동 없음 | `duration_ms` | 1단계가 실제로 '짧은 테스트'인가 |
| `page_time` (`page: "quick_result"`) | `QuickEnding.tsx`의 결말 화면에 `<TrackPageTime page="quick_result" scroll />` | `active_ms`, `scroll_pct` | 결말 화면을 읽나 |

주의: `quick_test_complete`는 일부러 `test_complete`와 이름을 나눈다. `test_complete`는 D1 하루 합계(`dailyCountName`)에서 '테스트 완주'로 세므로, 1단계 완주가 섞이면 지표가 바뀐다. `pageKind`는 `/test/quick/`을 `null`로 돌려 지금은 `test` 화면 시간에 섞이지 않는다(합칠 때 `quick` 종류 추가 여부 결정).

## D1 원본 기록 안 (설계만, 구현 안 함 · 사용자 결정 필요)
'로그로 따로 쌓기'를 GA 밖에서 하려면 공감·하루 합계와 같은 D1에 원본 행을 쌓는다. GA만으로 부족한 점: 보존 2개월, 문항별 중앙값·분포를 못 봄, 광고·추적 차단기를 쓰는 이용자는 빠짐, GA를 아직 안 켬.

**표 구조** (`migrations/0007_timing_log.sql` 예정)
```sql
CREATE TABLE timing_log (
  day      TEXT    NOT NULL,  -- YYYY-MM-DD(한국 시간). 시각은 남기지 않음
  kind     TEXT    NOT NULL,  -- 'page' | 'question' | 'test'
  page     TEXT,              -- page_time의 page
  test     TEXT,              -- 'full' | 'quick'
  item     TEXT,              -- 문항(카드) id
  position INTEGER,
  ms       INTEGER NOT NULL,  -- 0 ~ 1,800,000
  changes  INTEGER,
  revisit  INTEGER,           -- 0/1
  scroll   INTEGER,           -- 0/25/50/75/100
  run      TEXT               -- (결정) 테스트 한 번마다 새로 만드는 무작위 값. 같은 회차 문항끼리 묶어 이탈 지점을 정확히 셈
);
CREATE INDEX timing_log_day ON timing_log(day);
```
- 보내는 법: `POST /api/timing`(Pages Function). 문항 시간은 테스트를 끝내거나 떠날 때 한 번에 묶어(최대 40건) `navigator.sendBeacon`. 화면 시간은 page_time과 같은 때.
- 보관: 원본 90일(공개 2/15 → 3/15 4주 점검 + 여유) 뒤 자동 삭제(의견·설문과 같은 방식: 날이 바뀐 뒤 첫 요청 때 지움). 길게 볼 것은 어드민에서 날짜·문항별 합계(개수·중앙값·90번째 값)로만 남긴다.
- 비용: 완주 1회 ≈ 35행(문항 29 + 테스트 1 + 화면 3~5). D1 무료 한도는 하루 쓰기 10만 행(인덱스 갱신 포함 계산) → 하루 약 1,400~2,800회 완주까지 무료. 넘으면 그날은 쓰기 실패(사이트는 영향 없음). 저장은 행당 약 100바이트 → 90일 100만 행이어도 약 100MB(DB 한도 500MB, 지금 공감·의견과 같은 DB). 넘을 기미가 보이면 표본 추출(예: 4회 중 1회만 보냄).
- 남용 제한: Origin 검사 + 기존 남용 제한(`src/lib/ratelimit/`, IP는 그날 솔트 HMAC만)으로 회선당 하루 60건 묶음까지 · 요청 크기 4KB · zod로 값 검사(문항 id는 실제 문항 목록에 있는 것만, page는 정한 값만, ms는 상한으로 자름) · 미리보기 주소는 검사만 하고 안 씀(`isReadOnlyDeployment`) · 랜덤 결과는 보내지 않음.
- 개인정보 영향: IP·쿠키·브라우저 정보·고른 답·닉네임은 없음. 행만으로는 누구인지 알 수 없다. `run`을 넣으면 한 사람의 테스트 한 번이 묶이지만 다른 회차·다른 기록과 이어지지 않는 무작위 값이라 식별성은 낮다(그래도 방침에 '테스트 회차마다 만드는 무작위 번호'로 적어야 함). 방침 1번(새 항목)·2번(90일)·4번 Cloudflare 행·5번(파기)에 추가 필요.

**결정 필요 항목**
1. D1 원본 기록을 만들지: (가) GA4만 — 코드 끝, GA 켜기만 남음 (나) D1도 — 위 설계로 구현(마이그레이션·API·어드민 보기·방침) (다) D1만 — GA는 계속 안 켬. 추천: (다) 또는 (나). GA를 아직 안 켰고 차단기로 빠지는 몫이 있어, 4주 점검에 쓸 숫자는 D1 쪽이 믿을 만함.
2. `run`(테스트 회차 무작위 값) 넣을지: 넣으면 이탈 지점·문항 간 흐름을 정확히 보고, 빼면 문항별 시간만(이탈은 `position`별 개수 차이로 추정). 추천: 넣음(회차마다 새로, 저장 안 함).
3. 보관 기간: 90일(추천) / 1년(의견·설문과 같게).
4. 무료 한도를 넘을 때: 표본 추출(추천) / 유료 플랜(Workers Paid 월 5달러).
5. GA4 켜기(측정 ID 발급·CSP 허용·맞춤 정의 등록): 12/2 '나중에' 결정을 바꿀지.
