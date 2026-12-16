# 이용 통계 이벤트 · 시간 기록(D1)

**이벤트마다 답하려는 질문이 있어야 하고, 없으면 만들지 않는다**(사용자 원칙: 설명 가능성 = 왜 만들었는지 뚜렷하게).

- 기존 이벤트 7개는 GA4 래퍼 `track()`(`src/lib/analytics/events.ts`)로. GA 측정 ID가 없어 지금은 어디에도 안 쌓인다(아래 '지금 상태').
- **시간 기록 3가지(page_time·question_time·test_complete)는 우리 D1에 쌓는다**(12/16부터 이지선다 테스트 `/test/quick/`도 같은 3가지로, 아래 '이지선다 테스트에 붙인 것')(사용자 승인 2026-12-09: 회차마다 새로 만드는 무작위 번호, IP·답·닉네임 없음, 90일 뒤 삭제). GA4로는 보내지 않는다. 클라이언트 `src/lib/timing/client.ts` → `POST /api/timing`(`functions/api/timing.ts`, `src/lib/timing/handler.ts`) → 표 `timing_log`(`migrations/0007_timing_log.sql`).

공통 규칙
- 개인 식별 정보·답 내용 원문 금지. 테스트에서 고른 선지, 닉네임, 결과 주소의 `#` 뒤는 어디에도 보내지 않는다. 시간 기록은 **이벤트·대상 id·시간·순번·횟수**만(형식은 `src/lib/timing/schema.ts`의 zod가 칸 하나까지 막음).
- 랜덤 결과 화면에서는 아무것도 보내지 않는다(`onRandomResult`, 결과 화면 page_time은 `disabled`로 한 번 더).

## 지금 상태 (2026-12-09)
- **본 사이트에 GA 측정 ID가 없다**(CI 배포 빌드 환경·저장소 변수·비밀값·실사이트 HTML 모두 없음). 켜려면 CSP도 바꿔야 한다(`scripts/csp-lib.ts` script-src에 `https://www.googletagmanager.com`, `public/_headers` connect-src에 `https://*.google-analytics.com https://*.analytics.google.com`). GA4 켜기는 계속 '나중에'(12/2).
- 시간 기록 D1: 코드·마이그레이션은 `feat/timing-logs`에 있고 **원격 D1(staging·본)에는 아직 적용 안 함**. 실서비스 반영은 사용자에게 다시 묻는다(develop에 병합되면 CI가 staging·본 D1 마이그레이션을 자동 적용함).

## 이벤트 표

| 이벤트 | 보내는 곳 | 언제 | 값 | 왜(답하려는 질문) |
|---|---|---|---|---|
| `question_view` | GA4 | 쟁점 화면·팝업을 열 때 | `question`(쟁점 id) | 어떤 질문이 사람을 끄는가 → 홈 질문·새 쟁점 우선순위 |
| `card_open` | GA4 | 카드 상세를 펼칠 때 | `card` | 어떤 관점 카드가 읽히는가 → 카드 보강·교체 |
| `explain_open` | GA4 | "왜?" 설명을 열 때 | `kind`, `card?` | 설명 가능성 장치가 실제로 쓰이는가, 어떤 '왜'가 궁금한가 |
| `test_start` | GA4 | 테스트 '시작하기' | 없음 | 시작 대비 완주율(이탈) |
| `test_complete` | GA4 | '결과 보기' | `top`(가장 큰 생각의 결) | 완주 수·결과 분포 |
| `test_complete` | **D1** | '결과 보기' | `t`=`full`, `ms`, `run` | **29문항이 실제로 몇 분 걸리나**(시작 화면 '약 N분' 안내가 맞나, 문항 수가 부담인가) |
| `question_time` | **D1** | 문항에서 '다음'·'결과 보기' | `t`(문항 id), `ms`, `pos`(1~29), `changes`(답 바꾼 횟수), `revisit`, `run` | **어느 문항이 오래 걸리거나 헷갈리나**(답 바꿈이 많은 문항 = 선지가 비슷하거나 문장이 어려움 → 선지 검수 대상), **어디서 그만두나**(회차별 마지막 `pos`) |
| `question_time` | **D1** | 이지선다 카드를 넘길 때(버튼·끌기·←/→) | `t`(카드 id, 갈래 카드 포함 19장), `ms`(카드가 보인 때부터 고를 때까지), `pos`(1~15), `changes`=0, `revisit`, `run` | **어느 카드에서 오래 망설이나**(장면 그림·문장 검수), **어디서 그만두나**(회차별 마지막 `pos` + 1) |
| `test_complete` | **D1** | 이지선다 마지막 카드를 넘길 때 | `t`=`quick`(결말 id를 켜면 `quick:<결말 id>`), `ms`, `run` | 이지선다가 실제로 '약 2분'인가, **어느 결말에 닿나**(무작위 기준 닿는 비율과 비교) |
| `page_time` | **D1** | 화면을 떠날 때 한 번 | `t`(화면 종류), `ms`, `scroll`(결과 화면만 0/25/50/75/100) | **결과 화면을 실제로 읽나**(몇 초 머물고 '생각의 결 비율'·'다른 철학자와 비교'가 있는 아래까지 내려가나 → 결과 화면 길이·순서 판단), 주요 탭 화면이 읽히는가 |
| `share` | GA4 | 결과·테스트 공유, 이미지 저장 | `method`, `target`, `school` | 결과가 공유할 만한가 |
| `empathy` | GA4 | 공감 버튼 | `card`, `kind` | 카드가 와닿는가 |

`page_time`의 화면 종류: `home`(/) · `question`(/q/…) · `test`(/test/, 시작 화면과 문항 전체) · `result`(/result/…, 답으로 계산한 결과일 때만) · `quick_result`(이지선다 결말 화면, 스크롤 구간 포함, 주소가 `/test/quick/` 그대로라 QuickFlow가 결말을 보일 때만) · `myths` · `philosophers`(목록) · `philosopher`(/philosophers/<id>/) · `concepts`. 어드민·지인 검증·방침·소개 같은 부수 화면은 재지 않는다(답할 질문이 없음).

`run`: 테스트 '시작하기'(이지선다는 '출발하기')에서 새로 만드는 16자리 무작위 값(`newRun`). 같은 회차의 문항·전체 시간 행에만 붙고 화면 시간 행에는 붙지 않는다. 도중 새로고침하면 이 탭 진행 기록(sessionStorage `test-progress:v3`의 `r`)에서 이어 쓰고, 테스트가 끝나면 진행 기록과 함께 사라진다. 기기·결과·다른 회차와 잇지 않는다. 이지선다는 진행 기록을 두지 않아 도중 새로고침하면 새 회차(앞 회차는 그만둔 것으로 셈), 결말에 닿거나 '다시 하기'를 누르면 다음 '출발하기'가 새 회차, 1번 카드에서 준비 화면으로 돌아갔다 다시 출발하면 같은 회차.

## 재는 방법
- 활성 시간 = 탭이 보이는 동안만(`visibilitychange`에서 멈춤·다시 시작). 공통 도구 `src/lib/analytics/timing.ts`의 `ActiveTimer`.
- 상한 30분(`MAX_ACTIVE_MS`): 넘으면 1,800,000으로 보낸다(켜 두고 잊은 탭). 분석 때 이 값은 '30분 이상'으로 읽는다. 서버도 이 범위 밖은 400.
- `page_time`: 같은 문서 안 이동(탭·링크)이면 그 화면 컴포넌트가 사라질 때, 탭 닫기·새로고침·문서 이동이면 `pagehide`. 뒤로 가기 캐시로 돌아오면(`pageshow` persisted) 새로 잰다.
- `question_time`: 문항이 보이기 시작할 때부터 '다음'까지. `changes` = 이미 고른 답을 다른 선지로 바꾼 횟수(처음 고른 것은 0). `revisit` = '이전'으로 돌아와 다시 지나간 문항(그 방문을 따로 한 번). '이전'을 누른 방문은 보내지 않는다.
- `test_complete`: '시작하기'부터 '결과 보기'까지. 도중 새로고침하면 진행 기록의 `t`에서 이어 센다.
- 한계: 모바일 브라우저를 백그라운드에서 강제 종료하면 `pagehide`가 오지 않아 그 화면 시간이 빠질 수 있다(숨을 때 매번 보내면 한 화면이 여러 번 세져 택하지 않음, 문항 시간은 숨을 때도 보냄). 팝업(질문·철학자)은 주소가 바뀌어 그동안 팝업 화면 종류로 잰다. 결과 화면 위 팝업 시간은 결과 화면 시간에도 들어간다.
- 성능: 스크롤 측정은 결과 화면에서만 `passive` 리스너 + 프레임당 한 번. 그 밖에는 화면당 리스너 3개(visibilitychange·pagehide·pageshow)와 전송용 2개(전역 한 번)뿐. 전송은 `sendBeacon`이라 화면을 막지 않는다.

## 보내는 방법 (클라이언트 `src/lib/timing/client.ts`)
- 문항 시간은 모아 두었다가 테스트가 끝날 때·탭이 숨을 때(`visibilitychange` hidden)·화면을 떠날 때(`pagehide`) 한 번에. 화면 시간·테스트 전체 시간은 떠나는 순간에 생기므로 바로(모아 둔 문항 시간과 함께).
- `navigator.sendBeacon('/api/timing', 문자열)`: text/plain이라 사전 확인(preflight) 없이 나가고 문서가 이동해도 끊기지 않는다. 없거나 거절되면 `fetch(keepalive)`. 실패해도 화면 영향 없음.
- 묶음 하나 최대 40개·4KB(`timingBodies`가 나눔). 29문항 + 전체 1개 ≈ 2.5KB라 테스트 한 번이 묶음 하나.
- D1이 붙은 빌드(공감과 같은 `NEXT_PUBLIC_EMPATHY=1`)에서만 보낸다.
- 표본 비율 `TIMING_SAMPLE_RATE`(기본 1.0 = 모두). 문서를 열 때 한 번 정한다. 아래 비용 계산에서 무료 한도에 가까워지면 낮춘다.

## API·저장 (`/api/timing`)
- 기존 하루 합계 카운터(`/api/count`)와 같은 방식: Origin 검사(403) · 본문 4KB(content-length와 실제 길이 둘 다, 413) · zod 값 검사(이벤트 이름 3개만, 화면 종류는 정한 값만, 문항 id는 `content/test.json`에 있는 것만, ms 0~1,800,000, 모르는 칸이 있으면 400) · 회선당 하루 60묶음(IPv6 /48은 600, `src/lib/ratelimit/limit.ts`, IP는 그날 솔트 HMAC만·저장 안 함, 넘으면 저장하지 않고 204) · 미리보기 주소(drafts·`timing-logs-draft`·<해시>)는 검사만 하고 쓰지 않음(`isReadOnlyDeployment`, staging만 staging D1에 씀).
- 표 `timing_log`: `day`(한국 날짜, 시각 없음) · `event` · `target` · `ms` · `run` · `pos` · `changes` · `revisit` · `scroll`. IP·UA·기기 정보 칸은 없다. 묶음 하나 = INSERT 한 문장.

### 90일 삭제: '그날 첫 요청 때 정리'를 고른 이유
- Pages Functions에는 크론(Cron Triggers)이 없다. 크론은 Workers 전용이라 쓰려면 별도 Worker를 만들어 같은 D1에 바인딩하고 따로 배포해야 한다(배포 대상·비밀값·감시가 하나 더 늘어남).
- 이미 있는 정리를 그대로 쓴다: `limit.ts`의 `daySalt`가 각 서버 인스턴스의 그날 첫 쓰기 요청(공감·의견·하루 합계·설문·시간 기록 어느 것이든)에서 지난 솔트·14일 지난 집계·1년 지난 의견을 지우는데, 여기에 `DELETE FROM timing_log WHERE day < 오늘-90일`을 더했다. `day` 인덱스로 지우므로 비용은 지울 행 수만큼(하루 몇 번).
- '쓰기 요청의 일부 확률로 지우기'보다 나은 점: 날마다 확실히 한 번 돈다(확률은 한가한 날 빠짐). 요청이 아예 없는 날은 다음 요청 때 지운다 — 쓰는 사람이 없으면 새 행도 없어 문제없다.

### 비용 (D1 무료 플랜)
- 완주 1회 ≈ 35행(문항 29 + 전체 1 + 화면 3~5). 쓰기 한도 하루 10만 행(인덱스 갱신 포함) → 하루 약 1,400~2,800회 완주까지 무료. 다른 표(공감·카운터·남용 제한)도 같은 한도를 쓰므로 실제로는 그보다 낮게 잡는다.
- 저장: 행당 약 100바이트 → 90일 100만 행이어도 약 100MB(DB 한도 500MB).
- 한도에 가까워지면(어드민·Cloudflare 대시보드 D1 지표에서 하루 쓰기 5만 행 넘는 날이 이어지면) `TIMING_SAMPLE_RATE`를 0.5 → 0.25로 낮춘다. 분석은 비율로 보므로 표본이어도 같다.

## 확인 쿼리 (어드민 화면은 만들지 않음)
목적이 뚜렷한 표 하나가 정해질 때까지 쿼리로 본다: `npx wrangler d1 execute philosophy-empathy --remote --command "<SQL>"`(staging은 `philosophy-empathy-staging --env preview`).

```sql
-- 문항별 응답 시간 중앙값·답 바꿈(최근 14일): 오래 걸리거나 헷갈리는 문항
WITH r AS (
  SELECT target, ms, changes,
         ROW_NUMBER() OVER (PARTITION BY target ORDER BY ms) AS i, COUNT(*) OVER (PARTITION BY target) AS n
  FROM timing_log WHERE event = 'question_time' AND target GLOB 't[0-9]*' AND revisit = 0 AND day >= date('now', '+9 hours', '-14 days')
)
SELECT target, n, MAX(CASE WHEN i = (n + 1) / 2 THEN ms END) AS median_ms, ROUND(AVG(changes), 2) AS avg_changes
FROM r GROUP BY target ORDER BY median_ms DESC;

-- 어디서 그만두나: 회차별 마지막 순번(완주 회차 제외)
SELECT last_pos, COUNT(*) AS runs FROM (
  SELECT run, MAX(pos) AS last_pos FROM timing_log WHERE event = 'question_time' AND target GLOB 't[0-9]*' GROUP BY run
  HAVING run NOT IN (SELECT run FROM timing_log WHERE event = 'test_complete' AND target = 'full')
) GROUP BY last_pos ORDER BY last_pos;

-- 테스트 전체 시간 중앙값(날짜별)
WITH r AS (SELECT day, ms, ROW_NUMBER() OVER (PARTITION BY day ORDER BY ms) AS i, COUNT(*) OVER (PARTITION BY day) AS n
           FROM timing_log WHERE event = 'test_complete' AND target = 'full')
SELECT day, n, ms AS median_ms FROM r WHERE i = (n + 1) / 2 ORDER BY day;

-- 결과 화면: 머문 시간 중앙값과 스크롤 구간 분포
SELECT scroll, COUNT(*) AS n FROM timing_log WHERE event = 'page_time' AND target = 'result' GROUP BY scroll ORDER BY scroll;
```

자세한 테스트 문항 id는 `t1`~`t29`, 이지선다 카드 id는 `q1`~`q15b`라 `target GLOB 't[0-9]*'`·`'q[0-9]*'`로 가른다(겹치지 않는지 `src/lib/timing/schema.test.ts`가 검사).

## 이지선다 테스트(/test/quick/)에 붙인 것 (12/16, 브랜치 `feat/quick-metrics`)
화면은 그대로다(보이는 요소·문구 추가 없음, `TrackPageTime`처럼 보이지 않는 것만). GA4 이벤트는 없다 — 하루 합계 '테스트 완주'(`dailyCountName`)에 이지선다를 섞지 않는다.

| 기록 | 붙인 곳(`src/components/quick/QuickFlow.tsx`) | 값 | 왜 |
|---|---|---|---|
| `run` 만들기 | `start()`('출발하기')에서 `run ??= newRun()`, 회차 타이머도 함께 | | 이지선다 회차 묶기 |
| `question_time` | 카드가 보이기 시작할 때(컷·걷기가 끝나 카드가 들어올 때) 타이머, `fly()`(고른 순간)에서 멈추고 `commit()`에서 `logTiming(…, { run })` | `t`=카드 id, `pos`=자리 번호(1~15), `ms`, `changes`=0(넘기면 끝), `revisit`=이 회차에 이미 넘긴 카드('이전 카드'로 돌아와 다시 넘김) | 어느 카드에서 오래 망설이나·되돌리나, 그만둔 지점 |
| `test_complete` | 마지막 카드의 `commit()`에서 `logTiming(…, { run, now: true })` | `t`=`quick`(결말 id 켜면 `quick:<결말 id>`), `ms`='출발하기'부터 | 이지선다가 실제로 '약 2분'인가, 결말 분포 |
| `page_time` | 결말 화면에 `<TrackPageTime page="quick_result" scroll />`(개발용 결말 바로가기로 연 것은 `disabled`) | `t`=`quick_result`, `ms`, `scroll` | 결말 화면을 읽나 |

- 보내지 않는 것: 고른 쪽(오른쪽/왼쪽)·행동 문장·닉네임·IP. 서버(zod)가 카드 id는 `content/quick-test.json`의 19장, 결말 id는 62개 목록에 있는 것만 받고 모르는 칸은 400(`src/lib/timing/schema.ts`). 표·마이그레이션은 그대로(`target` 최대 32자 < 40, 이벤트 이름 3개 그대로).
- **결말 id는 지금 꺼 둠**(`QuickFlow.tsx`의 `QUICK_ENDING_TIMING = false` → `test_complete.t`는 `quick`만). 개인정보 처리방침 '머문 시간 기록'이 "고른 답·닉네임·결과…는 보내지도 저장하지도 않습니다"라 결말(= 이지선다 결과)을 남기려면 방침 문구를 먼저 고쳐야 한다. 방침을 고치면 이 상수만 `true`로(서버는 이미 받음).
- 갈래 카드(`q4a`/`q4b` 등)는 앞 카드에서 고른 쪽에 따라 나온다 — 카드 id에서 앞 답 일부를 거꾸로 짐작할 수 있다는 점도 방침 문구를 고칠 때 함께 적는다.
- 한계: 1번 카드에서 하나도 넘기지 않고 떠난 회차는 행이 없어 '그만둔 지점'에 안 잡힌다(시작 수 자체를 세지 않음). 그만둔 카드는 '마지막으로 넘긴 순번 + 1'번 자리이고, 갈래 자리에선 어느 갈래 카드였는지 모른다.

### 확인 쿼리(이지선다)
```sh
# 1) 카드별 고민 시간 중앙값·평균(최근 14일, 처음 본 카드만). 평균은 30분 상한(1,800,000) 행에 끌려가므로 중앙값을 먼저 본다
npx wrangler d1 execute philosophy-empathy --remote --command "WITH r AS (SELECT target, ms, ROW_NUMBER() OVER (PARTITION BY target ORDER BY ms) AS i, COUNT(*) OVER (PARTITION BY target) AS n FROM timing_log WHERE event = 'question_time' AND target GLOB 'q[0-9]*' AND revisit = 0 AND day >= date('now', '+9 hours', '-14 days')) SELECT target, n, MAX(CASE WHEN i = (n + 1) / 2 THEN ms END) AS median_ms, CAST(AVG(ms) AS INTEGER) AS avg_ms FROM r GROUP BY target ORDER BY median_ms DESC;"

# 2) 그만둔 지점: 회차별 '마지막으로 넘긴 순번 + 1'(= 마지막으로 본 카드 자리) 분포, 끝까지 간 회차는 done
npx wrangler d1 execute philosophy-empathy --remote --command "SELECT CASE WHEN c.run IS NULL THEN printf('%02d', q.last_pos + 1) ELSE 'done' END AS stop_at, COUNT(*) AS runs FROM (SELECT run, MAX(pos) AS last_pos FROM timing_log WHERE event = 'question_time' AND target GLOB 'q[0-9]*' AND day >= date('now', '+9 hours', '-14 days') GROUP BY run) q LEFT JOIN (SELECT DISTINCT run FROM timing_log WHERE event = 'test_complete' AND target GLOB 'quick*') c ON c.run = q.run GROUP BY stop_at ORDER BY stop_at;"

# 3) 결말 분포(결말 id를 켠 뒤부터 쌓임). 무작위 기준 닿는 비율(결말 화면 '이 결말에 닿는 비율 약 n%', lib/quick/flow.ts endingOdds)과 견준다
npx wrangler d1 execute philosophy-empathy --remote --command "SELECT substr(target, 7) AS ending, COUNT(*) AS n, ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 1) AS pct FROM timing_log WHERE event = 'test_complete' AND target GLOB 'quick:*' AND day >= date('now', '+9 hours', '-14 days') GROUP BY ending ORDER BY n DESC;"
```
staging은 `philosophy-empathy-staging --env preview`. 이지선다 전체 시간은 위 '테스트 전체 시간' 쿼리의 `target = 'full'`을 `target GLOB 'quick*'`로.
