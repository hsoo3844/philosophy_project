import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import { scoreTest, toPercents } from "./score";

const content = loadContent();
const run = (answers: Record<string, string>) =>
  scoreTest(content.test, content.schools, answers);

describe("scoreTest", () => {
  // t1a(공동체1·실존1) + t2a(스토아2) + t3d(실존1·스토아1) → 스토아 3, 실존 2, 공동체 1
  const result = run({ t1: "t1a", t2: "t2a", t3: "t3d" });

  it("백분율 합계는 100", () => {
    expect(Object.values(result.percents).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it("기여 답변 점수의 합 = 계열 점수", () => {
    for (const [school, list] of Object.entries(result.contributions)) {
      expect(list.reduce((a, c) => a + c.points, 0)).toBe(result.totals[school]);
    }
  });

  it("동점은 계열 순서(A→G)로 정한다", () => {
    expect(result.ranking.slice(0, 3)).toEqual(["stoic", "existential", "community"]);
    expect(result.top).toBe("stoic");
    // 0점 계열 중 순서상 마지막
    expect(result.low).toBe("buddhist");
  });



  it("같은 답이면 같은 결과(결과 링크 재현)", () => {
    expect(run({ t3: "t3d", t1: "t1a", t2: "t2a" })).toEqual(result);
  });

  it("모르는 선택지는 거부한다", () => {
    expect(() => run({ t1: "zzz" })).toThrow();
    expect(() => run({ nope: "t1a" })).toThrow();
  });

  it("답이 없으면 거부한다", () => {
    expect(() => run({})).toThrow();
  });
});

describe("toPercents", () => {
  it("나눠떨어지지 않아도 합계 100, 0점은 0%", () => {
    const p = toPercents({ a: 1, b: 1, c: 1, d: 0 }, ["a", "b", "c", "d"]);
    expect(p).toEqual({ a: 34, b: 33, c: 33, d: 0 });
  });
});
