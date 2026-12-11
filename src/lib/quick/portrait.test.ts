import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import { quickResult, totalSteps, walkerState, type Swipe } from "./flow";
import { loadQuickTest } from "./load";
import { buildLook, SLOTS } from "./look";
import {
  CUE,
  HIDDEN,
  lookFromNames,
  portraitAlt,
  portraitKey,
  portraitPlan,
} from "./portrait";

const content = loadContent();
const quick = loadQuickTest();
const order = content.schools.map((s) => s.id);
const n = totalSteps(quick);
const path = (mask: number): Swipe[] =>
  Array.from({ length: n }, (_, i) => ((mask >> i) & 1 ? "yes" : "no"));

describe("결말 그림(LifePortrait) 규칙", () => {
  it("결말마다 근거 구절이 있고, 그 결말 이야기 안에 그대로 있다", () => {
    for (const e of quick.endings) {
      expect(CUE[e.id], e.id).toBeTruthy();
      expect(e.story, e.id).toContain(CUE[e.id]);
    }
    expect(Object.keys(CUE).sort()).toEqual(quick.endings.map((e) => e.id).sort());
  });

  it("히든 결말은 모두 전용 장면이 있다", () => {
    for (const h of quick.hidden) expect(HIDDEN[h.id], h.id).toBeTruthy();
  });

  it("모든 길에서: 지닌 것 이름으로 다시 만든 모습 = 길 위 캐릭터의 여든 살 모습, 대체 글에 결말 이름", () => {
    const seen = new Set<string>();
    for (let m = 0; m < 2 ** n; m += 13) {
      const sw = path(m);
      const st = walkerState(quick, content.schools, sw);
      const { look, origins } = buildLook(st, order);
      const again = lookFromNames(origins.map((o) => o.name));
      for (const s of SLOTS.filter((s) => s !== "hair" && s !== "pattern"))
        expect(again[s], `${m} ${s}`).toBe(look[s]);
      const r = quickResult(quick, content.schools, content.philosophers, sw);
      const p = portraitPlan(r);
      expect(p.setting).toBeTruthy();
      expect(portraitAlt(r, again, null)).toContain(r.ending.title);
      seen.add(r.ending.id);
    }
    expect(seen.size).toBeGreaterThan(30);
  }, 30_000);

  it("같은 답 → 같은 그림 값", () => {
    const sw = path(12345);
    const make = () => {
      const st = walkerState(quick, content.schools, sw);
      const { origins } = buildLook(st, order);
      const r = quickResult(quick, content.schools, content.philosophers, sw);
      return portraitKey(r, lookFromNames(origins.map((o) => o.name)));
    };
    expect(make()).toBe(make());
  });
});
