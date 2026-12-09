-- 시간 기록 원본(사용자 결정 2026-12-09: GA4 대신 D1에). src/lib/timing/handler.ts.
-- 날짜(한국 시간)·이벤트·대상 id·활성 시간만 저장한다. IP·브라우저·기기 정보, 고른 답·닉네임·결과 주소는 받지도 저장하지도 않는다.
-- run: 테스트 한 번마다 새로 만드는 무작위 값(같은 회차 문항끼리 묶어 이탈 지점을 셈). 다른 기록·기기·결과와 잇지 않는다.
-- 90일이 지난 행은 지운다(src/lib/ratelimit/limit.ts daySalt: 그날 첫 쓰기 요청의 정리).
CREATE TABLE IF NOT EXISTS timing_log (
  day     TEXT    NOT NULL,                       -- YYYY-MM-DD(한국 시간). 시각은 남기지 않음
  event   TEXT    NOT NULL CHECK (event IN ('page_time', 'question_time', 'test_complete')),
  target  TEXT    NOT NULL CHECK (length(target) <= 40), -- 화면 종류 / 문항 id / 테스트 종류
  ms      INTEGER NOT NULL CHECK (ms BETWEEN 0 AND 1800000),
  run     TEXT             CHECK (run IS NULL OR length(run) = 16),
  pos     INTEGER,                                -- 문항 순번(question_time)
  changes INTEGER,                                -- 답을 바꾼 횟수(question_time)
  revisit INTEGER,                                -- 0/1 '이전'으로 돌아온 문항(question_time)
  scroll  INTEGER                                 -- 0/25/50/75/100 결과 화면 스크롤 구간(page_time)
);
CREATE INDEX IF NOT EXISTS timing_log_day ON timing_log (day);
