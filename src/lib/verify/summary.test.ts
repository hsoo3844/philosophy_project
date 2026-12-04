import { describe, expect, it } from "vitest";
import { inPeriod, summarize, type ResponseRow } from "./summary";

const row = (o: Partial<ResponseRow>): ResponseRow => ({
  created_at: "2026-12-15T00:00:00.000Z",
  why: "x",
  alike: 4,
  quote: "yes",
  state: "",
  share: 4,
  again: 4,
  stuck: "",
  stuck_note: "",
  note: "",
  ...o,
});

describe("지인 검증 요약(통과 기준은 사용자 확정 값)", () => {
  it("평균 3.5 이상·절반 이상은 통과, 아래면 미달", () => {
    const pass = summarize([row({ alike: 3, share: 3, quote: "no" }), row({ alike: 4, share: 4 })]);
    expect(pass).toMatchObject({ n: 2, half: 1, quoteYes: 1, quotePass: true, alike: 3.5, alikePass: true, sharePass: true });
    const fail = summarize([row({ alike: 3, quote: "no" }), row({ alike: 3, quote: "no" }), row({ alike: 4 })]);
    expect(fail).toMatchObject({ half: 2, quotePass: false, alikePass: false });
    expect(summarize([])).toMatchObject({ n: 0, alike: null, alikePass: false, quotePass: false, stuckOver: [] });
  });

  it("막힘: 같은 곳 3명부터 표시, '그 밖'은 같은 곳으로 치지 않음", () => {
    const s = summarize(["card,other", "card,other", "card,other", "test"].map((stuck) => row({ stuck })));
    expect(s.stuck.map((x) => [x.key, x.n])).toEqual([["card", 3], ["other", 3], ["test", 1]]);
    expect(s.stuckOver.map((x) => x.key)).toEqual(["card"]);
  });

  it("기간은 한국 날짜로 양끝 포함", () => {
    const rows = ["2026-12-13T14:59:59.000Z", "2026-12-13T15:00:00.000Z", "2026-12-27T14:59:59.000Z", "2026-12-27T15:00:00.000Z"].map((created_at) =>
      row({ created_at }),
    );
    expect(inPeriod(rows, { from: "2026-12-14", to: "2026-12-27" })).toHaveLength(2);
    expect(inPeriod(rows, null)).toHaveLength(4);
  });
});
