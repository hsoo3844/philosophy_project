-- 공감·의견 API 남용 제한(src/lib/ratelimit/limit.ts, 외부 감사 2026-12-03).
-- IP 주소는 저장하지 않는다. key = HMAC(그날의 무작위 솔트, 제한 범위 + 회선) 앞 16바이트(hex).
-- 솔트와 해시는 한국 시간 하루 단위로, 날이 바뀐 뒤 첫 요청 때 함께 지운다(솔트가 지워지면 IP를 되찾을 수 없다).
CREATE TABLE IF NOT EXISTS rate_salt (
  day  TEXT PRIMARY KEY,           -- YYYY-MM-DD(한국 시간)
  salt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rate_limit (
  key TEXT    PRIMARY KEY,
  day TEXT    NOT NULL,
  n   INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS rate_limit_day ON rate_limit (day);
