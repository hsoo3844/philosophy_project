import { describe, expect, it } from "vitest";
import { loadContent } from "../content/load";
import portraits from "../../../content/portraits.json";
import { ACTIVE_PEOPLE, activeContent, activePortraits } from "./active";

const full = loadContent();

describe("activeContent(숨긴 철학자)", () => {
  it("null이면 원래 콘텐츠 그대로(질문 28개 모두)", () => {
    const c = activeContent(full, null);
    expect(c).toBe(full);
    expect(c.topics.flatMap((t) => t.questions)).toHaveLength(full.topics.flatMap((t) => t.questions).length);
  });

  it("남은 질문은 모두 카드가 있는 관점(갈래) 2개 이상, 숨긴 질문의 카드도 빠진다", () => {
    if (ACTIVE_PEOPLE === null) return;
    const c = activeContent(full);
    const questions = c.topics.flatMap((t) => t.questions);
    for (const q of questions) expect(new Set(c.cards.filter((k) => k.question === q.id).map((k) => k.axis)).size, q.id).toBeGreaterThanOrEqual(2);
    const ids = new Set(questions.map((q) => q.id));
    expect(c.cards.every((k) => ids.has(k.question))).toBe(true);
  });

  it("명단 밖 철학자를 가리키는 것이 남지 않는다", () => {
    if (ACTIVE_PEOPLE === null) return;
    const c = activeContent(full);
    const on = new Set(c.philosophers.map((p) => p.id));
    const cards = new Set(c.cards.map((k) => k.id));
    expect([...on].sort()).toEqual([...ACTIVE_PEOPLE].sort());
    expect(c.cards.every((k) => on.has(k.philosopher))).toBe(true);
    expect(c.schools.flatMap((s) => s.philosophers).every((id) => on.has(id))).toBe(true);
    const axes = c.topics.flatMap((t) => t.questions.flatMap((q) => q.axes));
    expect(axes.every((a) => a.philosophers.length > 0 && a.philosophers.every((id) => on.has(id)))).toBe(true);
    const options = c.test.questions.flatMap((q) => q.options);
    expect(options.every((o) => o.echo === null || cards.has(o.echo))).toBe(true);
    const asked = new Set(c.cards.map((k) => k.question));
    expect(c.test.questions.every((q) => q.relatedQuestion === "" || asked.has(q.relatedQuestion))).toBe(true);
    // 결정 B(12/9): 생각의 결 7개마다 대표 결(school)인 사람이 1명 이상
    for (const s of c.schools) expect(c.philosophers.some((p) => p.school === s.id), `결 ${s.id}에 사람이 없음`).toBe(true);
    expect((c.concepts ?? []).every((x) => x.cards.length > 0 && [...x.cards, ...x.related].every((id) => cards.has(id)))).toBe(true);
    for (const list of [c.thinkers.map((t) => t.id), c.practices.map((p) => p.thinker), c.asks.map((a) => a.thinker), c.crises.map((x) => x.thinker), (c.cheers ?? []).map((x) => x.thinker), (c.concepts ?? []).map((x) => x.philosopher)])
      expect(list.every((id) => on.has(id))).toBe(true);
  });
});

describe("activePortraits(소개 '이미지 출처')", () => {
  it("공개 철학자 초상 출처만, 공개 철학자 것은 하나도 빠지지 않음", () => {
    const ids = activePortraits(portraits).map(([id]) => id);
    if (ACTIVE_PEOPLE === null) return;
    expect([...ids].sort()).toEqual(ACTIVE_PEOPLE.filter((id) => id in portraits).sort());
  });

  it("null이면 전부", () => {
    expect(activePortraits(portraits, null)).toHaveLength(Object.keys(portraits).length);
  });
});
