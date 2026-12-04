-- 공개 뒤 측정(사용자 결정 2026-12-04, 결정 9-c): 하루 합계 카운터. src/lib/counter/handler.ts.
-- 날짜·이름별 숫자만 저장한다(누가·어느 결과인지와 무관, 식별자 없음). name: test_complete, result_share, image_save.
CREATE TABLE IF NOT EXISTS daily_count (
  day  TEXT    NOT NULL,           -- YYYY-MM-DD(한국 시간)
  name TEXT    NOT NULL,
  n    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, name)
);
