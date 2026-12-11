import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import { barWidths } from "@/components/quick/QuickSchoolBars";
import { quickResult, totalSteps, type Swipe } from "./flow";
import { loadQuickTest } from "./load";

const content = loadContent();
const quick = loadQuickTest();
const n = totalSteps(quick);

describe("결말 '생각의 결' 막대", () => {
  it("결말 판정 값 그대로: 1위 막대 = 결말의 1위 결, 가장 김, 높은 순", () => {
    for (let m = 0; m < 2 ** n; m += 97) {
      const sw = Array.from({ length: n }, (_, i): Swipe => ((m >> i) & 1 ? "yes" : "no"));
      const r = quickResult(quick, content.schools, content.philosophers, sw);
      expect(r.ranked).toHaveLength(content.schools.length);
      expect(r.ranked[0]).toBe(r.schools[0]);
      expect(r.lifts[r.ranked[0]]).toBe(r.lift);
      const w = barWidths(r.lifts, r.ranked);
      const ws = r.ranked.map((id) => w[id]);
      expect(ws[0]).toBe(100);
      for (let i = 1; i < ws.length; i++) expect(ws[i]).toBeLessThanOrEqual(ws[i - 1]);
    }
  }, 30_000);
  it("모두 같으면 모두 꽉 참, 가장 낮은 결은 6%", () => {
    expect(barWidths({ a: 1, b: 1 }, ["a", "b"])).toEqual({ a: 100, b: 100 });
    expect(barWidths({ a: 3, b: -1 }, ["a", "b"])).toEqual({ a: 100, b: 6 });
  });
});
