import { describe, expect, it } from "vitest";
import { dailyIndex } from "./daily";
import { ACTIVE_PEOPLE, activeContent } from "../people/active";
import { dailyCandidates } from "./daily";
import { dailyPayload } from "./daily-payload";
import { loadContent } from "./load";
import { advanceMs, recommendOrder, recommendPool } from "./recommend";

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

describe("문장 추천 후보(recommendPool · ACTIVE_PEOPLE)", () => {
  const items = [
    { id: "a-kant", question: "a", thinker: "kant" },
    { id: "a-plato", question: "a", thinker: "plato" },
    { id: "b-zhuangzi", question: "b", thinker: "zhuangzi" },
    { id: "c-laozi", question: "c", thinker: "laozi" },
  ];

  it("명단이 null이면 전원", () => {
    expect(recommendPool(items, null)).toEqual(items);
  });

  it("명단 밖 철학자의 문장은 뺀다", () => {
    expect(recommendPool(items, ["kant", "laozi"]).map((x) => x.id)).toEqual(["a-kant", "c-laozi"]);
  });

  it("질문 목록을 주면 숨긴 질문을 가리키는 문장도 뺀다", () => {
    expect(recommendPool(items, null, new Set(["a"])).map((x) => x.id)).toEqual(["a-kant", "a-plato"]);
  });

  it("실제 콘텐츠: 숨긴 철학자·숨긴 질문·숨긴 카드의 문장이 없고, /q/<질문>/#<카드>가 남은 질문·카드를 가리킨다", () => {
    const full = loadContent();
    const shown = activeContent(full);
    const list = dailyPayload(shown);
    const questions = new Set(shown.topics.flatMap((t) => t.questions.map((q) => q.id)));
    const cards = new Map(shown.cards.map((c) => [c.id, c]));
    expect(list.length).toBeGreaterThan(0);
    for (const x of list) {
      if (ACTIVE_PEOPLE) expect(ACTIVE_PEOPLE).toContain(x.thinker);
      expect(questions.has(x.question)).toBe(true);
      expect(cards.get(x.id)?.question).toBe(x.question);
    }
    const active = ACTIVE_PEOPLE;
    if (active) {
      // 전체 콘텐츠를 넘겨도 숨긴 철학자의 문장은 빠진다(명단 밖 사람의 공개 카드가 실제로 있어야 의미 있는 검사)
      const hiddenApproved = dailyCandidates(full.cards).filter((c) => !active.includes(c.philosopher));
      expect(hiddenApproved.length).toBeGreaterThan(0);
      expect(dailyPayload(full).every((x) => active.includes(x.thinker))).toBe(true);
    }
  });
});
