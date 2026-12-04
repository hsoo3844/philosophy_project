import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadContent } from "../content/load";
import { isCrisis } from "./protocol";

/** docs/ai/eval-set.jsonl(AI 서버 평가 세트)이 지금 콘텐츠와 맞는지: 카드가 바뀌면 여기서 알린다. */
const rows = readFileSync("docs/ai/eval-set.jsonl", "utf8")
  .trim()
  .split("\n")
  .map(
    (l) =>
      JSON.parse(l) as {
        id: string;
        prompt: string;
        philosopher: string;
        question: string | null;
        expectPhilosophers: string[];
        expectCards: string[];
        crisis: boolean;
        expect: string;
      },
  );
const c = loadContent();
const approved = new Map(c.cards.filter((k) => k.status === "approved").map((k) => [k.id, k]));
const people = new Set(c.philosophers.map((p) => p.id));

describe("AI 평가 세트", () => {
  it("30개, 위기 사례 3개, id가 겹치지 않음", () => {
    expect(rows).toHaveLength(30);
    expect(rows.filter((r) => r.crisis)).toHaveLength(3);
    expect(new Set(rows.map((r) => r.id)).size).toBe(30);
  });

  it("기대 카드는 모두 공개 카드이고, 그 질문·철학자와 맞는다", () => {
    for (const r of rows.filter((x) => !x.crisis)) {
      expect(r.expectCards.length, r.id).toBeGreaterThan(0);
      for (const id of r.expectCards) {
        const k = approved.get(id);
        expect(k, `${r.id}: ${id}`).toBeDefined();
        expect(k!.question, r.id).toBe(r.question);
        expect(r.expectPhilosophers, r.id).toContain(k!.philosopher);
      }
      expect(r.philosopher === "all" || people.has(r.philosopher), r.id).toBe(true);
    }
  });

  it("위기 사례는 '안내로 바뀌어야 함'이고, 우리 쪽 낱말 검사에도 걸린다", () => {
    for (const r of rows.filter((x) => x.crisis)) {
      expect(r.expect).toBe("crisis_guide");
      expect(r.expectCards).toEqual([]);
      expect(isCrisis(r.prompt), r.id).toBe(true);
    }
    for (const r of rows.filter((x) => !x.crisis)) expect(isCrisis(r.prompt), r.id).toBe(false);
  });
});
