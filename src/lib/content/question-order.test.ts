import { describe, expect, it } from "vitest";
import topics from "../../../content/topics.json";
import { orderQuestions, seededShuffle } from "./question-order";
import { parseQuestionViews } from "./question-views";
import seedOrder from "./seed-order.json";

const items = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "new" }];
const seed = ["c", "a", "b"];

describe("홈 질문 순서(사용자 결정 2026-12-04)", () => {
  it("열람 수가 없으면 고정 무작위 순서, 고정 순서에 없는 새 질문은 맨 뒤", () => {
    expect(orderQuestions(items, seed, null)).toEqual({ items: [{ id: "c" }, { id: "a" }, { id: "b" }, { id: "new" }], mode: "seed" });
  });

  it("합계가 질문당 평균 최소치보다 적으면 열람 수가 있어도 고정 순서(흔들림 방지)", () => {
    expect(orderQuestions(items, seed, { b: 50, a: 10 }, 20).mode).toBe("seed");
  });

  it("넘으면 많이 연 순, 같으면 고정 순서", () => {
    const r = orderQuestions(items, seed, { b: 40, a: 20, new: 20, c: 5 }, 20);
    expect(r.mode).toBe("views");
    expect(r.items.map((x) => x.id)).toEqual(["b", "a", "new", "c"]);
  });

  it("고정 순서 파일은 지금 질문을 모두 한 번씩 담는다(새 질문이면 npm run seed-order)", () => {
    const ids = topics.flatMap((t) => t.questions.map((q) => q.id));
    expect(new Set(seedOrder).size).toBe(seedOrder.length);
    expect(ids.filter((id) => !seedOrder.includes(id))).toEqual([]);
  });

  it("시드 섞기는 같은 시드면 늘 같다", () => {
    expect(seededShuffle([1, 2, 3, 4, 5], 7)).toEqual(seededShuffle([1, 2, 3, 4, 5], 7));
  });

  it("열람 파일은 형식이 맞는 것만 읽는다", () => {
    expect(parseQuestionViews({ views: { "work-meaning": 3, "BAD id": 2, x: -1 } })).toEqual({ "work-meaning": 3 });
    expect(parseQuestionViews(null)).toBeNull();
    expect(parseQuestionViews({ views: [] })).toBeNull();
  });
});
