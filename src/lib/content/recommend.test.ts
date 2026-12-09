import { describe, expect, it } from "vitest";
import { dailyIndex } from "./daily";
import { advanceMs, recommendOrder } from "./recommend";

const list = Array.from({ length: 30 }, (_, i) => ({ id: `q${i}-p`, question: `q${i}` }));

describe("문장 추천 차례·간격", () => {
  it("첫 문장은 그날 문장, 다음은 내일 문장, 모두 한 번씩", () => {
    const order = recommendOrder(list, "2026-12-09");
    expect(order[0]).toBe(list[dailyIndex(list.length, "2026-12-09")]);
    expect(order[1]).toBe(list[dailyIndex(list.length, "2026-12-10")]);
    expect(new Set(order.map((x) => x.id)).size).toBe(list.length);
  });

  it("빈 목록", () => {
    expect(recommendOrder([], "2026-12-09")).toEqual([]);
  });

  it("간격: 6초 + 글자당 0.08초, 최대 10초", () => {
    expect(advanceMs("가".repeat(15))).toBe(7_200);
    expect(advanceMs("가".repeat(45))).toBe(9_600);
    expect(advanceMs("가".repeat(60))).toBe(10_000);
  });
});
