import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import { scoreTest } from "./score";
import { thinkingStyle } from "./style";

const c = loadContent();
const pick = (school: string) =>
  Object.fromEntries(c.test.questions.map((q) => [q.id, [...q.options].sort((a, b) => (b.scores[school] ?? 0) - (a.scores[school] ?? 0))[0].id]));

describe("생각 스타일", () => {
  it("스토아 쪽 답만 고르면 주 스타일은 스토아, 근거는 +2 답부터", () => {
    const style = thinkingStyle(scoreTest(c.test, c.schools, pick("stoic")), c.test, c.schools);
    expect(style.main).toBe("stoic");
    expect(style.gap.stoic).toBeGreaterThan(0);
    expect(style.because).toHaveLength(2);
    expect(style.because[0].points).toBe(2);
  });

  it("두 번째 계열은 충분히 두드러질 때만 '한 스푼'", () => {
    const style = thinkingStyle(scoreTest(c.test, c.schools, pick("taoist")), c.test, c.schools);
    expect(style.main).toBe("taoist");
    if (style.extra) expect(style.gap[style.extra]).toBeGreaterThanOrEqual(style.gap.taoist * 0.4);
  });

  it("같은 답이면 같은 스타일", () => {
    const a = thinkingStyle(scoreTest(c.test, c.schools, pick("community")), c.test, c.schools);
    const b = thinkingStyle(scoreTest(c.test, c.schools, { ...pick("community") }), c.test, c.schools);
    expect(a).toEqual(b);
  });
});
