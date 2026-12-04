import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import type { Contribution, ScoreResult } from "./score";
import { scoreTest } from "./score";
import { thinkingStyle, type ThinkingStyle } from "./style";
import { MIND, TENSION_MIN_GAP, TENSION_PAIRS, findTension, tensionSentence } from "./tension";

const c = loadContent();
const best = (school: string) => (q: (typeof c.test.questions)[number]) =>
  [...q.options].sort((a, b) => (b.scores[school] ?? 0) - (a.scores[school] ?? 0))[0].id;
/** 문항을 번갈아 a 쪽 / b 쪽 답으로. */
const mix = (a: string, b: string) => Object.fromEntries(c.test.questions.map((q, i) => [q.id, best(i % 2 ? b : a)(q)]));
const run = (answers: Record<string, string>) => {
  const r = scoreTest(c.test, c.schools, answers);
  return { r, t: findTension(r, thinkingStyle(r, c.test, c.schools), c.schools) };
};

const contrib = (questionId: string, points: number): Contribution => ({ questionId, prompt: "", optionText: questionId, points });
function fake(gap: Record<string, number>, contributions: Record<string, Contribution[]>) {
  const ids = c.schools.map((s) => s.id);
  const zero = Object.fromEntries(ids.map((id) => [id, 0]));
  const result = { contributions: { ...Object.fromEntries(ids.map((id) => [id, []])), ...contributions } } as unknown as ScoreResult;
  const style = { gap: { ...zero, ...gap } } as unknown as ThinkingStyle;
  return { result, style };
}

describe("흔들리는 지점(C1)", () => {
  it("짝마다 문구가 있고, 짝은 모두 지금 생각의 결 id", () => {
    const ids = new Set(c.schools.map((s) => s.id));
    for (const id of ids) expect(MIND[id]).toBeTruthy();
    for (const [a, b] of TENSION_PAIRS) {
      expect(ids.has(a) && ids.has(b)).toBe(true);
      expect(a).not.toBe(b);
    }
  });

  it.each(TENSION_PAIRS)("%s 쪽과 %s 쪽 답을 번갈아 고르면 그 짝이 나오고, 근거는 서로 다른 문항의 두 답", (a, b) => {
    const { r, t } = run(mix(a, b));
    expect(t?.pair).toEqual([a, b]);
    const [x, y] = t!.because;
    expect(x.questionId).not.toBe(y.questionId);
    expect(r.contributions[a]).toContainEqual(x);
    expect(r.contributions[b]).toContainEqual(y);
    expect(t!.gaps.every((g) => g >= TENSION_MIN_GAP)).toBe(true);
  });

  it("한 결 쪽 답만 고르면 부딪히는 곳이 없음(안 보임)", () => {
    for (const s of c.schools) {
      const answers = Object.fromEntries(c.test.questions.map((q) => [q.id, best(s.id)(q)]));
      expect(run(answers).t, s.id).toBeNull();
    }
  });

  it("같은 답이면 같은 결과", () => {
    expect(run(mix("stoic", "epicurean")).t).toEqual(run({ ...mix("stoic", "epicurean") }).t);
  });

  it("규칙: 두 결 모두 기준 이상일 때만, 여럿이면 낮은 쪽 %p가 큰 짝, 같은 문항 하나로 두 결을 다 받은 건 부딪힘이 아님", () => {
    // stoic·epicurean 둘 다 +3 → 해당, stoic·taoist는 taoist +2라 안 됨
    let { result, style } = fake({ stoic: 6, epicurean: 3, taoist: 2 }, { stoic: [contrib("q1", 2)], epicurean: [contrib("q2", 2)], taoist: [contrib("q3", 2)] });
    expect(findTension(result, style, c.schools)?.pair).toEqual(["stoic", "epicurean"]);
    // 낮은 쪽이 더 큰 짝(taoist·community 5)이 이김
    ({ result, style } = fake(
      { stoic: 9, epicurean: 3, taoist: 5, community: 6 },
      { stoic: [contrib("q1", 2)], epicurean: [contrib("q2", 2)], taoist: [contrib("q3", 2)], community: [contrib("q4", 2)] },
    ));
    expect(findTension(result, style, c.schools)?.pair).toEqual(["taoist", "community"]);
    // 같은 문항 한 답에서만 두 결 점수 → 근거 없음 → null
    ({ result, style } = fake({ stoic: 5, epicurean: 5 }, { stoic: [contrib("q1", 1)], epicurean: [contrib("q1", 1)] }));
    expect(findTension(result, style, c.schools)).toBeNull();
  });

  it("문장: 조사까지 맞게", () => {
    const { t } = run(mix("stoic", "taoist"));
    expect(tensionSentence(t!)).toBe("다스리려는 마음과 흘러가게 두려는 마음이 함께 있어요");
  });
});
