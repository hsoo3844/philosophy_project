import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import { CONCEPT_LIMITS, type Concept } from "@/lib/content/schema";
import { validateContent } from "@/lib/content/validate";
import { cardConcepts, shownConcepts } from "./concepts";
import { findMark, splitMarked } from "./marks";

const content = loadContent();
const concepts = content.concepts ?? [];
const base = concepts.find((c) => c.id === "amor-fati")!;

describe("표시 위치", () => {
  const card = { background: "가나다", explanation: "운명애, 곧 아모르 파티. 아모르 파티!", limits: "아모르 파티" };

  it("읽는 순서(배경 → 해설 → 놓친 것)에서 처음 나온 곳 한 군데, 같은 자리면 긴 쪽", () => {
    expect(findMark(card, ["아모르 파티"])).toEqual({ field: "explanation", start: 7, end: 13 });
    expect(findMark(card, ["아모르", "아모르 파티"])).toEqual({ field: "explanation", start: 7, end: 13 });
    expect(findMark(card, ["가나"])).toEqual({ field: "background", start: 0, end: 2 });
    expect(findMark(card, ["없는 말"])).toBeNull();
  });

  it("글을 표시 앞뒤로 자르고 이어 붙이면 원래 글", () => {
    const parts = splitMarked(card.explanation, [{ start: 7, end: 13, key: "amor-fati" }]);
    expect(parts.map((p) => p.text).join("")).toBe(card.explanation);
    expect(parts.filter((p) => p.key)).toEqual([{ text: "아모르 파티", key: "amor-fati" }]);
  });
});

describe("content/concepts.json", () => {
  it("15~20개, approved는 검수일이 있다(사용자 12/7 20개 승인)", () => {
    expect(concepts.length).toBeGreaterThanOrEqual(15);
    expect(concepts.length).toBeLessThanOrEqual(20);
    for (const c of concepts) if (c.status === "approved") expect(c.reviewedAt, c.id).toBeTruthy();
  });

  it("배포 빌드는 approved만(초안 숨김), 미리보기에서는 cards마다 표시가 있다", () => {
    expect(shownConcepts(content, false).filter((c) => c.status !== "approved")).toEqual([]);
    const pub = cardConcepts(content, content.cards, false);
    for (const views of Object.values(pub)) for (const v of views) expect(concepts.find((c) => c.id === v.id)?.status, v.id).toBe("approved");
    const all = cardConcepts(content, content.cards, true);
    for (const c of concepts) for (const id of c.cards) expect(all[id]?.some((v) => v.id === c.id), `${c.id} → ${id}`).toBe(true);
    for (const views of Object.values(all)) expect(views.length).toBeLessThanOrEqual(CONCEPT_LIMITS.perCard);
  });

  it("관련 카드에는 지금 카드가 없고 카드 주소로 이어진다", () => {
    const all = cardConcepts(content, content.cards, true);
    const v = all["life-freedom-rousseau"].find((x) => x.id === "state-of-nature")!;
    expect(v.related.map((r) => r.id)).toEqual(["life-human-rousseau", "relation-gaze-rousseau"]);
    expect(v.related[0].href).toBe("/q/life-human/#life-human-rousseau");
  });
});

describe("개념 풀이 검사", () => {
  const check = (list: Concept[]) => validateContent({ ...content, concepts: list }).errors;

  it("본문에 없는 말, 없는 카드·철학자, 글자 수 초과를 잡는다", () => {
    const errors = check([
      { ...base, match: ["없는 말"] },
      { ...base, id: "x2", cards: ["no-such-card"], philosopher: "nobody", definition: "가".repeat(CONCEPT_LIMITS.definition + 1) },
    ]);
    expect(errors.some((e) => e.includes("'없는 말'이 없음"))).toBe(true);
    expect(errors.some((e) => e.includes("없는 카드 no-such-card"))).toBe(true);
    expect(errors.some((e) => e.includes("없는 철학자 nobody"))).toBe(true);
    expect(errors.some((e) => e.includes("definition 81자"))).toBe(true);
  });

  it("한 카드에 3개 이상, 표시 글자 겹침을 잡는다", () => {
    const errors = check([
      base,
      { ...base, id: "x2", match: ["운명애"] },
      { ...base, id: "x3", match: ["아모르"] },
    ]);
    expect(errors.some((e) => e.includes("개념 풀이 3개"))).toBe(true);
    expect(errors.some((e) => e.includes("amor-fati와 x3의 표시 글자가 겹침"))).toBe(true);
  });
});
