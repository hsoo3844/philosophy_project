import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import type { Philosopher } from "@/lib/content/schema";
import { contrastFor, echoesFor, farthestPerson, rankPeople, sharedHigh } from "./people";
import { scoreTest } from "./score";

const c = loadContent();
const person = (id: string, profile: Record<string, number>): Philosopher => ({
  id, name: id, years: "", school: Object.keys(profile)[0], copyright: "expired", intro: "", profile, profileNote: "",
});

describe("결과를 사람으로", () => {
  // t1a(공동체1·실존1) + t2a(스토아2) + t3d(실존1·스토아1) → 스토아 3, 실존 2, 공동체 1
  const answers = { t1: "t1a", t2: "t2a", t3: "t3d" };
  const result = scoreTest(c.test, c.schools, answers);

  it("성향이 내 점수와 같은 방향인 사람이 100%로 맨 위", () => {
    const people = [
      person("far", { buddhist: 10 }),
      person("same", { stoic: 6, existential: 4 }), // 3:2 = 6:4
      person("near", { stoic: 10 }),
    ];
    const r = rankPeople(result, c.schools, people);
    expect(r[0].id).toBe("same");
    expect(r[0].similarity).toBeGreaterThan(r[1].similarity);
    expect(r.at(-1)).toEqual({ id: "far", similarity: 0 });
  });

  it("동점이면 명단 앞사람이 먼저(결과가 늘 같다)", () => {
    const people = [person("a", { buddhist: 10 }), person("b", { buddhist: 10 })];
    expect(rankPeople(result, c.schools, people).map((x) => x.id)).toEqual(["a", "b"]);
    const far = farthestPerson(rankPeople(result, c.schools, people), people);
    expect(far).toMatchObject({ id: "a", tied: 2 });
  });

  it("실제 명단 61명 모두 순위에 들고, 같은 답이면 같은 순위", () => {
    const r = rankPeople(result, c.schools, c.philosophers);
    expect(r).toHaveLength(c.philosophers.length);
    expect(rankPeople(scoreTest(c.test, c.schools, { t3: "t3d", t1: "t1a", t2: "t2a" }), c.schools, c.philosophers)).toEqual(r);
  });

  it("둘 다 높은 계열을 근거로 든다", () => {
    expect(sharedHigh(result, person("x", { stoic: 6, existential: 4 }), c.schools)).toEqual(["stoic", "existential"]);
    expect(sharedHigh(result, person("y", { buddhist: 10 }), c.schools)).toEqual([]);
  });

  it("이 사람 카드와 이어진 내 답", () => {
    expect(echoesFor("epictetus", c.test, c.cards, answers)).toEqual([
      { questionId: "t2", optionText: "결과는 내 몫이 아니다. 할 만큼 했다", cardId: "anxiety-control-epictetus" },
    ]);
    expect(echoesFor("buddha", c.test, c.cards, answers)).toEqual([]);
  });

  it("먼 사람과의 대비: 고르지 않은 답 중 그 사람에게 가장 맞는 것", () => {
    const buddha = c.philosophers.find((p) => p.id === "buddha")!;
    const contrast = contrastFor(buddha, c.test, answers);
    expect(contrast?.altText).toBe("불안한 마음 자체를 가만히 지켜본다");
    expect(contrast?.chosenText).toBe("결과는 내 몫이 아니다. 할 만큼 했다");
  });
});
