import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import type { Philosopher } from "@/lib/content/schema";
import { simulateDistribution } from "./distribution";
import { contrastFor, echoesFor, expectedTotals, farthestPerson, expectedBars, rankPeople, selfAnswers, sharedHigh, tiedWithTop } from "./people";
import { scoreTest, toPercents } from "./score";

const c = loadContent();
const person = (id: string, profile: Record<string, number>): Philosopher => ({
  id, name: id, years: "", school: Object.keys(profile)[0], copyright: "expired", intro: "", profile, bars: profile, profileNote: "", ideas: [0, 1, 2].map(() => ({ text: "", source: "" })),
});

// 스토아만 고르는 사람: 문항마다 스토아 점수가 가장 큰 선택지
const stoicAnswers = Object.fromEntries(
  c.test.questions.map((q) => [q.id, [...q.options].sort((a, b) => (b.scores.stoic ?? 0) - (a.scores.stoic ?? 0))[0].id]),
);

describe("결과를 사람으로", () => {
  const result = scoreTest(c.test, c.schools, stoicAnswers);

  it("평균보다 스토아가 두드러진 사람에게는 스토아가 두드러진 철학자가 맨 위", () => {
    const people = [person("buddhist", { buddhist: 10 }), person("stoic", { stoic: 8, community: 2 }), person("mix", { stoic: 3, taoist: 3, buddhist: 4 })];
    const r = rankPeople(result, c.test, c.schools, people);
    expect(r[0].id).toBe("stoic");
    expect(r[0].similarity).toBeGreaterThan(50);
    expect(r.at(-1)!.similarity).toBeLessThan(r[0].similarity);
  });

  it("기대 점수는 답한 문항만 센다(일부만 답한 옛 링크)", () => {
    const partial = scoreTest(c.test, c.schools, { t1: "t1a", t2: "t2a" });
    const sum = Object.values(expectedTotals(c.test, c.schools, partial)).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(4); // 2문항 × 2점
  });

  it("동점이면 명단 앞사람이 먼저(결과가 늘 같다)", () => {
    const people = [person("a", { buddhist: 10 }), person("b", { buddhist: 10 })];
    expect(rankPeople(result, c.test, c.schools, people).map((x) => x.id)).toEqual(["a", "b"]);
    expect(farthestPerson(rankPeople(result, c.test, c.schools, people), people)).toMatchObject({ id: "a", tied: 2 });
  });

  it("링크 주소의 사람은 화면상 닮음이 1위와 같을 때만 1위로(미리보기 사진과 결과 맨 위가 같게)", () => {
    const people = [person("a", { stoic: 100 }), person("b", { stoic: 100 }), person("c", { buddhist: 100 })];
    expect(rankPeople(result, c.test, c.schools, people, "b").map((x) => x.id)).toEqual(["b", "a", "c"]);
    expect(tiedWithTop(rankPeople(result, c.test, c.schools, people, "b")).map((x) => x.id)).toEqual(["a"]);
    // 닮음이 다르면 주소의 사람이라도 앞으로 오지 않는다
    expect(rankPeople(result, c.test, c.schools, people, "c")[0].id).toBe("a");
  });

  it("실제 명단 모두 순위에 들고, 같은 답이면 같은 순위", () => {
    const r = rankPeople(result, c.test, c.schools, c.philosophers);
    expect(r).toHaveLength(c.philosophers.length);
    expect(rankPeople(scoreTest(c.test, c.schools, { ...stoicAnswers }), c.test, c.schools, c.philosophers)).toEqual(r);
    // 스토아만 고르면 스토아 계열 철학자가 나온다
    expect(c.philosophers.find((p) => p.id === r[0].id)!.school).toBe("stoic");
  });

  it("둘 다 평균보다 두드러진 계열을 근거로 든다", () => {
    expect(sharedHigh(result, person("x", { stoic: 8, community: 2 }), c.test, c.schools)[0]).toBe("stoic");
    expect(sharedHigh(result, person("y", { buddhist: 10 }), c.test, c.schools)).toEqual([]);
  });

  it("이 사람 카드와 이어진 내 답", () => {
    // 첫 세 문항에서 카드와 이어진 첫 선택지를 고른다 → 그 카드 주인에게만 그 답이 근거로 붙는다
    const owner = new Map(c.cards.map((x) => [x.id, x.philosopher]));
    const qs = c.test.questions.slice(0, 3);
    const picked = qs.map((q) => q.options.find((o) => o.echo)!);
    const answers = Object.fromEntries(qs.map((q, i) => [q.id, picked[i].id]));
    const who = owner.get(picked[0].echo!)!;
    const expected = qs.flatMap((q, i) =>
      owner.get(picked[i].echo!) === who ? [{ questionId: q.id, optionText: picked[i].text, cardId: picked[i].echo! }] : [],
    );
    expect(echoesFor(who, c.test, c.cards, answers)).toEqual(expected);
    const nobody = c.philosophers.find((p) => !picked.some((o) => owner.get(o.echo!) === p.id))!;
    expect(echoesFor(nobody.id, c.test, c.cards, answers)).toEqual([]);
  });

  it("먼 사람과의 대비: 고르지 않은 답 중 그 사람에게 가장 맞는 것", () => {
    const buddha = c.philosophers.find((p) => p.id === "buddha")!;
    const noBuddhist = Object.fromEntries(
      c.test.questions.slice(0, 3).map((q) => [q.id, q.options.find((o) => !o.scores.buddhist)!.id]),
    );
    const contrast = contrastFor(buddha, c.test, noBuddhist);
    // 고르지 않은 답 가운데 불교 점수가 가장 큰(+2) 선택지가 대비로 나온다(동점이면 앞 문항)
    const alt = c.test.questions.flatMap((q) => q.options).find((o) => o.text === contrast?.altText);
    expect(alt?.scores.buddhist).toBe(2);
  });
});

describe("결과 분포(무작위 답 3천 명)", () => {
  const { rows, never } = simulateDistribution(c, 3000);
  it("한 사람이 결과를 독차지하지 않는다(10% 미만)", () => {
    expect(rows[0].share).toBeLessThan(0.1);
  });
  it("결과로 나오는 사람이 명단의 80% 이상", () => {
    expect(rows.length - never.length).toBeGreaterThanOrEqual(Math.ceil(rows.length * 0.8));
  });
});

describe("철학자 막대 = 성향대로 답했을 때의 기대 비율(12/7)", () => {
  const seneca = c.philosophers.find((p) => p.id === "seneca")!;
  const top = (r: Record<string, number>) => Object.entries(r).sort((a, b) => b[1] - a[1])[0][0];
  it("loadContent가 bars를 붙임: expectedBars(profile)와 같고 합 100, 가장 큰 결은 대표 성향의 가장 큰 결", () => {
    for (const p of c.philosophers) {
      expect(p.bars).toEqual(expectedBars(p.profile, c.test, c.schools));
      expect(Object.values(p.bars).reduce((a, b) => a + b, 0)).toBe(100);
      expect(top(p.bars)).toBe(top(p.profile));
    }
  });
  it("대표 성향보다 덜 뾰족하고, 고르기만 하는 답(selfAnswers)보다도 덜 뾰족하다", () => {
    const greedy = scoreTest(c.test, c.schools, selfAnswers(seneca, c.test)).percents;
    expect(seneca.bars.stoic).toBeLessThan(seneca.profile.stoic);
    expect(seneca.bars.stoic).toBeLessThan(greedy.stoic);
  });
  it("선지가 모두 맞음 0이면 균등하게 고른다", () => {
    const zero = Object.fromEntries(c.schools.map((s) => [s.id, 0]));
    const avg = Object.fromEntries(
      c.schools.map((s) => [s.id, c.test.questions.reduce((t, q) => t + q.options.reduce((u, o) => u + (o.scores[s.id] ?? 0), 0) / q.options.length, 0)]),
    );
    expect(expectedBars(zero, c.test, c.schools)).toEqual(toPercents(avg, c.schools.map((s) => s.id)));
  });
});
