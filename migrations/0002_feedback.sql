-- 의견 보내기(/feedback/). 의견 본문, 어느 화면에 대한 의견인지, 받은 시각만 저장한다.
-- IP·쿠키·브라우저 정보 등 누군지 알 수 있는 정보는 저장하지 않는다.
-- 1년이 지난 의견은 새 의견을 받을 때 함께 지운다(src/lib/feedback/handler.ts).
CREATE TABLE IF NOT EXISTS feedback (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT    NOT NULL,
  page       TEXT    NOT NULL DEFAULT '',
  body       TEXT    NOT NULL CHECK (length(body) <= 1000)
);
CREATE INDEX IF NOT EXISTS feedback_created_at ON feedback (created_at);
