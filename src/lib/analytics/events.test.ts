import { describe, expect, it } from "vitest";
import { dailyCountName } from "./events";

describe("하루 합계 카운터에 셀 이벤트(결정 9-c)", () => {
  it("테스트 완주·결과 공유·이미지 저장만", () => {
    expect(dailyCountName("test_complete", { top: "stoic" })).toBe("test_complete");
    expect(dailyCountName("share", { method: "link_copy", target: "result", school: "stoic" })).toBe("result_share");
    expect(dailyCountName("share", { method: "web_share", target: "result", school: "stoic" })).toBe("result_share");
    expect(dailyCountName("share", { method: "image", target: "result", school: "stoic" })).toBe("image_save");
    expect(dailyCountName("share", { method: "link_copy", target: "test", school: "stoic" })).toBeNull();
    expect(dailyCountName("card_open", { card: "x" })).toBeNull();
  });
});
