-- 남용 제한 집계(src/lib/ratelimit/limit.ts, 외부 감사 3차 2026-12-03). 어드민 '의견·공감'에서 막힘 비율을 본다.
-- 날짜·이름별 숫자만 저장한다(누구인지와 무관). name 예: empathy:ok, empathy:card, feedback:network, surge:<카드 id>.
-- 14일이 지난 행은 그날 첫 요청 때 지운다.
CREATE TABLE IF NOT EXISTS rate_stats (
  day  TEXT    NOT NULL,           -- YYYY-MM-DD(한국 시간)
  name TEXT    NOT NULL,
  n    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, name)
);
