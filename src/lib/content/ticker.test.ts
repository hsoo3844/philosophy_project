import { describe, expect, it } from "vitest";
import { dailyIndex } from "./daily";
import { philosopherOf, tickerOrder } from "./ticker";

const people = ["seneca", "laozi", "buddha"];
const list = Array.from({ length: 30 }, (_, i) => {
  const question = `q${String(i).padStart(2, "0")}`;
  return { id: `${question}-${people[i % 3]}`, question };
});

describe("흐르는 문장 띠 차례", () => {
  it("오늘의 한 문장은 빼고 나머지를 한 번씩", () => {
    const day = "2026-12-09";
    const order = tickerOrder(list, day);
    expect(order).toHaveLength(list.length - 1);
    expect(new Set(order.map((x) => x.id)).size).toBe(list.length - 1);
    expect(order.map((x) => x.id)).not.toContain(list[dailyIndex(list.length, day)].id);
  });

  it("첫 문장은 내일의 '오늘의 한 문장'", () => {
    expect(tickerOrder(list, "2026-12-09")[0]).toBe(list[dailyIndex(list.length, "2026-12-10")]);
  });

  it("활성 철학자만", () => {
    const order = tickerOrder(list, "2026-12-09", new Set(["laozi"]));
    expect(order.length).toBeGreaterThan(0);
    expect(order.every((x) => philosopherOf(x) === "laozi")).toBe(true);
  });

  it("철학자 id에 '-'가 있어도 질문 id를 떼어 구한다", () => {
    expect(philosopherOf({ id: "anxiety-anger-marcus-aurelius", question: "anxiety-anger" })).toBe("marcus-aurelius");
  });

  it("빈 목록", () => {
    expect(tickerOrder([], "2026-12-09")).toEqual([]);
  });
});
