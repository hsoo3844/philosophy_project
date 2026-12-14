import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import { quickResult, totalSteps, type Swipe } from "./flow";
import { loadQuickTest } from "./load";
import { portraitPlan } from "./portrait";
import { endingShape, quickEndingPath, quickShareText } from "./share";

const content = loadContent();
const quick = loadQuickTest();
const n = totalSteps(quick);

describe("결말 공유", () => {
  it("결말 id만으로 되짚은 그림 계획 = 실제 답으로 낸 결말의 그림 계획", () => {
    const seen = new Set<string>();
    for (let m = 0; m < 2 ** n; m += 7) {
      const sw = Array.from({ length: n }, (_, i): Swipe => ((m >> i) & 1 ? "yes" : "no"));
      const r = quickResult(quick, content.schools, content.philosophers, sw);
      expect(portraitPlan(endingShape(quick, r.ending.id)), r.ending.id).toEqual(portraitPlan(r));
      seen.add(r.ending.id);
    }
    expect(seen.size).toBeGreaterThan(30);
  }, 30_000);

  it("결말 62개 모두 되짚을 수 있고, 주소에는 결말 id만", () => {
    for (const e of quick.endings) {
      expect(endingShape(quick, e.id).ending.id).toBe(e.id);
      expect(quickEndingPath(e.id)).toBe(`/test/quick/ending/${e.id}/`);
    }
    expect(() => endingShape(quick, "nope")).toThrow();
  });

  it("공유 문장은 담백하게(감탄·이모지·권유 없음)", () => {
    const t = quickShareText(quick.endings[0].title);
    expect(t).not.toMatch(/[!?~]|해 보세요|\p{Extended_Pictographic}/u);
  });
});
