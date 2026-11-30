-- 카드별 공감 수. 누가 눌렀는지는 저장하지 않는다.
-- kind: near = "나랑 비슷해", far = "나랑 달라"
CREATE TABLE IF NOT EXISTS empathy (
  card  TEXT    NOT NULL,
  kind  TEXT    NOT NULL CHECK (kind IN ('near', 'far')),
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (card, kind)
);
