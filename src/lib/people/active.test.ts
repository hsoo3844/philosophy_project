import { describe, expect, it } from "vitest";
import { loadContent } from "../content/load";
import { ACTIVE_PEOPLE, activeContent } from "./active";

const full = loadContent();

describe("activeContent(숨긴 철학자)", () => {
  it("null이면 원래 콘텐츠 그대로", () => {
    expect(activeContent(full, null)).toBe(full);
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
    for (const list of [c.thinkers.map((t) => t.id), c.practices.map((p) => p.thinker), c.asks.map((a) => a.thinker), c.crises.map((x) => x.thinker), (c.cheers ?? []).map((x) => x.thinker), (c.concepts ?? []).map((x) => x.philosopher)])
      expect(list.every((id) => on.has(id))).toBe(true);
  });
});
