# 이용 통계 이벤트 · 시간 기록(D1)

**이벤트마다 답하려는 질문이 있어야 하고, 없으면 만들지 않는다**(사용자 원칙: 설명 가능성 = 왜 만들었는지 뚜렷하게).

- 기존 이벤트 7개는 GA4 래퍼 `track()`(`src/lib/analytics/events.ts`)로. GA 측정 ID가 없어 지금은 어디에도 안 쌓인다(아래 '지금 상태').
- **시간 기록 3가지(page_time·question_time·test_complete)는 우리 D1에 쌓는다**(사용자 승인 2026-12-09: 회차마다 새로 만드는 무작위 번호, IP·답·닉네임 없음, 90일 뒤 삭제). GA4로는 보내지 않는다. 클라이언트 `src/lib/timing/client.ts` → `POST /api/timing`(`functions/api/timing.ts`, `src/lib/timing/handler.ts`) → 표 `timing_log`(`migrations/0007_timing_log.sql`).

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
| `page_time` | **D1** | 화면을 떠날 때 한 번 | `t`(화면 종류), `ms`, `scroll`(결과 화면만 0/25/50/75/100) | **결과 화면을 실제로 읽나**(몇 초 머물고 '생각의 결 비율'·'다른 철학자와 비교'가 있는 아래까지 내려가나 → 결과 화면 길이·순서 판단), 주요 탭 화면이 읽히는가 |
| `share` | GA4 | 결과·테스트 공유, 이미지 저장 | `method`, `target`, `school` | 결과가 공유할 만한가 |
| `empathy` | GA4 | 공감 버튼 | `card`, `kind` | 카드가 와닿는가 |

`page_time`의 화면 종류: `home`(/) · `question`(/q/…) · `test`(/test/, 시작 화면과 문항 전체) · `result`(/result/…, 답으로 계산한 결과일 때만) · `myths` · `philosophers`(목록) · `philosopher`(/philosophers/<id>/) · `concepts`. 어드민·지인 검증·방침·소개 같은 부수 화면은 재지 않는다(답할 질문이 없음).

`run`: 테스트 '시작하기'에서 새로 만드는 16자리 무작위 값(`newRun`). 같은 회차의 문항·전체 시간 행에만 붙고 화면 시간 행에는 붙지 않는다. 도중 새로고침하면 이 탭 진행 기록(sessionStorage `test-progress:v3`의 `r`)에서 이어 쓰고, 테스트가 끝나면 진행 기록과 함께 사라진다. 기기·결과·다른 회차와 잇지 않는다.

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
  FROM timing_log WHERE event = 'question_time' AND revisit = 0 AND day >= date('now', '+9 hours', '-14 days')
)
SELECT target, n, MAX(CASE WHEN i = (n + 1) / 2 THEN ms END) AS median_ms, ROUND(AVG(changes), 2) AS avg_changes
FROM r GROUP BY target ORDER BY median_ms DESC;

-- 어디서 그만두나: 회차별 마지막 순번(완주 회차 제외)
SELECT last_pos, COUNT(*) AS runs FROM (
  SELECT run, MAX(pos) AS last_pos FROM timing_log WHERE event = 'question_time' GROUP BY run
  HAVING run NOT IN (SELECT run FROM timing_log WHERE event = 'test_complete')
) GROUP BY last_pos ORDER BY last_pos;

-- 테스트 전체 시간 중앙값(날짜별)
WITH r AS (SELECT day, ms, ROW_NUMBER() OVER (PARTITION BY day ORDER BY ms) AS i, COUNT(*) OVER (PARTITION BY day) AS n
           FROM timing_log WHERE event = 'test_complete')
SELECT day, n, ms AS median_ms FROM r WHERE i = (n + 1) / 2 ORDER BY day;

-- 결과 화면: 머문 시간 중앙값과 스크롤 구간 분포
SELECT scroll, COUNT(*) AS n FROM timing_log WHERE event = 'page_time' AND target = 'result' GROUP BY scroll ORDER BY scroll;
```

## 1단계 테스트(/test/quick)에 붙일 곳 (`feat/quick-test` 합칠 때)
이번 브랜치에는 붙이지 않았다. 합칠 때 이 표대로 더한다.

| 기록 | 붙일 곳(`feat/quick-test` 기준) | 값 | 왜 |
|---|---|---|---|
| `run` 만들기 | `src/components/quick/QuickFlow.tsx`의 `start()`에서 `newRun()` | | 1단계 회차 묶기 |
| `question_time` | 같은 파일 `commit()`(카드 한 장에 맞다/아니다를 확정할 때) `logTiming(…, { run })` | `t`=카드 id, `pos`=자리 번호(1부터), `ms`, `changes`=0(넘기기는 바꿀 수 없음), `revisit`=`back()`으로 돌아온 카드 | 어느 카드에서 오래 망설이나·되돌리나(장면 그림·문장 검수) |
| `test_complete` | 결말이 정해질 때(`done`이 true가 되는 `commit()`) `logTiming(…, { run, now: true })` | `t`=`quick`, `ms` | 1단계가 실제로 '짧은 테스트'인가 |
| `page_time` | `QuickEnding.tsx` 결말 화면에 `<TrackPageTime page="quick_result" scroll />` | `t`=`quick_result`, `ms`, `scroll` | 결말 화면을 읽나 |

합칠 때 함께 고칠 것: `schema.ts`의 `question_time.t` 검사에 1단계 카드 id 목록 추가, `test_complete.t`에 `"quick"` 추가, `PAGE_KINDS`에 `quick_result` 추가(+ 마이그레이션은 `target` 길이 40자 안이면 그대로). GA4 `test_complete`(하루 합계 '테스트 완주')에는 1단계를 섞지 않는다(`dailyCountName`). `pageKind`는 `/test/quick/`을 `null`로 돌려 지금은 `test` 화면 시간에 섞이지 않는다.
