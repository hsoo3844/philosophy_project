import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import { scoreTest, toPercents } from "./score";

const content = loadContent();
const run = (answers: Record<string, string>) =>
  scoreTest(content.test, content.schools, answers);

describe("scoreTest", () => {
  // 문항마다 점수가 2점 하나인 선택지 셋(계열이 서로 다름) → 세 계열이 2점씩 동점
  const answers: Record<string, string> = {};
  const used = new Set<string>();
  for (const q of content.test.questions.slice(0, 3)) {
    const o = q.options.find((x) => Object.keys(x.scores).length === 1 && !used.has(Object.keys(x.scores)[0]))!;
    used.add(Object.keys(o.scores)[0]);
    answers[q.id] = o.id;
  }
  const order = content.schools.map((s) => s.id);
  const tied = [...used].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const result = run(answers);

  it("백분율 합계는 100", () => {
    expect(Object.values(result.percents).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it("기여 답변 점수의 합 = 계열 점수", () => {
    for (const [school, list] of Object.entries(result.contributions)) {
      expect(list.reduce((a, c) => a + c.points, 0)).toBe(result.totals[school]);
    }
  });

  it("동점은 계열 순서(A→G)로 정한다", () => {
    expect(result.ranking.slice(0, 3)).toEqual(tied);
    expect(result.top).toBe(tied[0]);
    // 0점 계열 중 순서상 마지막
    expect(result.low).toBe(order.filter((id) => !used.has(id)).at(-1));
  });



  it("같은 답이면 같은 결과(결과 링크 재현)", () => {
    expect(run(Object.fromEntries(Object.entries(answers).reverse()))).toEqual(result);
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
