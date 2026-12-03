import { describe, expect, it } from "vitest";
import { loadContent } from "./load";
import { byPriority } from "./priority";

describe("질문 순서(priority)", () => {
  it("작을수록 앞, priority 없는 질문은 맨 뒤, 같으면 원래 순서", () => {
    const qs = [{ id: "a" }, { id: "b", priority: 20 }, { id: "c", priority: 10 }, { id: "d" }, { id: "e", priority: 20 }];
    expect(byPriority(qs).map((q) => q.id)).toEqual(["c", "b", "e", "a", "d"]);
  });

  it("실제 콘텐츠: 공개 질문은 모두 priority와 근거가 있고, 1위는 취업(진로 불안)", () => {
    const c = loadContent();
    const approved = new Set(c.cards.filter((x) => x.status === "approved").map((x) => x.question));
    const visible = c.topics.flatMap((t) => t.questions).filter((q) => approved.has(q.id));
    for (const q of visible) {
      expect(q.priority, q.id).toBeTypeOf("number");
      expect(q.priorityReason, q.id).toBeTruthy();
    }
    expect(byPriority(visible)[0].id).toBe("work-late");
  });
});
