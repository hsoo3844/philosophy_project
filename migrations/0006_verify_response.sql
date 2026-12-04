-- 지인 검증 설문(/verify/survey/, 사용자 요청 2026-12-04). 설문 답과 받은 시각만 저장한다.
-- 이름·이메일·IP, 테스트에서 고른 답·닉네임·결과 주소는 받지도 저장하지도 않는다.
-- 1년이 지난 응답은 지운다(src/lib/verify/handler.ts, src/lib/ratelimit/limit.ts daySalt).
CREATE TABLE IF NOT EXISTS verify_response (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT    NOT NULL,
  why        TEXT    NOT NULL CHECK (length(why) <= 500),
  alike      INTEGER NOT NULL CHECK (alike BETWEEN 1 AND 5),
  quote      TEXT    NOT NULL CHECK (quote IN ('yes', 'no')),
  state      TEXT    NOT NULL DEFAULT '' CHECK (state IN ('', 'yes', 'part', 'no')),
  share      INTEGER NOT NULL CHECK (share BETWEEN 1 AND 5),
  again      INTEGER NOT NULL CHECK (again BETWEEN 1 AND 5),
  stuck      TEXT    NOT NULL DEFAULT '',
  stuck_note TEXT    NOT NULL DEFAULT '' CHECK (length(stuck_note) <= 500),
  note       TEXT    NOT NULL DEFAULT '' CHECK (length(note) <= 500)
);
CREATE INDEX IF NOT EXISTS verify_response_created_at ON verify_response (created_at);
