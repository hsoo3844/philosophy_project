import { describe, expect, it } from "vitest";
import { cardIdFromHash, explainReducer } from "./state";

describe("explainReducer", () => {
  it("다른 설명을 열면 앞의 설명은 닫힌다(한 번에 하나)", () => {
    let s = explainReducer({ openId: null }, { type: "toggle", id: "a" });
    expect(s.openId).toBe("a");
    s = explainReducer(s, { type: "toggle", id: "b" });
    expect(s.openId).toBe("b");
  });

  it("같은 버튼을 다시 누르면 닫힌다", () => {
    expect(explainReducer({ openId: "a" }, { type: "toggle", id: "a" }).openId).toBeNull();
  });

  it("close는 무엇이 열려 있든 닫는다", () => {
    expect(explainReducer({ openId: "a" }, { type: "close" }).openId).toBeNull();
  });
});

describe("cardIdFromHash", () => {
  it("카드 id 형식의 해시만 받는다", () => {
    expect(cardIdFromHash("#anxiety-control-epictetus")).toBe("anxiety-control-epictetus");
    expect(cardIdFromHash("")).toBeNull();
    expect(cardIdFromHash("#<script>")).toBeNull();
    expect(cardIdFromHash("#%E0%A4%A")).toBeNull();
  });
});
