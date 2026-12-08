import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import { totalSteps, walkerState, type Swipe } from "./flow";
import { loadQuickTest } from "./load";
import { cleanQuickNickname, withName } from "./name";
import { GRANTS, HAIR, changedSlots, lookKey, walkerLook } from "./look";

const content = loadContent();
const quick = loadQuickTest();
const all = (sw: Swipe, n = totalSteps(quick)) => Array.from({ length: n }, () => sw);

describe("길 위 캐릭터", () => {
  const order = content.schools.map((s) => s.id);
  const lookAt = (sw: Swipe[]) => {
    const st = walkerState(quick, content.schools, sw);
    return { st, look: walkerLook(st, order) };
  };

  it("처음엔 아무것도 없는 아이, 끝에선 노인(지팡이 또는 등산 지팡이)", () => {
    const { st, look } = lookAt([]);
    expect(st.age).toBe(0);
    expect(look).toMatchObject({ hair: "plain", head: "", neck: "", top: "plain", back: "", handR: "", handL: "", companion: "" });
    const end = lookAt(all("yes"));
    expect(end.st.age).toBe(3);
  });

  it("partner면 짝(왼손을 잡음), alone이면 관계 3단계가 아닐 때 혼자", () => {
    const no = lookAt(all("no")).look;
    expect(no.companion.startsWith("partner")).toBe(true);
    expect(no.handL).toBe("hold");
    expect(lookAt(all("yes")).look.companion).not.toMatch(/partner/);
  });

  it("결마다 3단계가 모두 그려지는 부위를 가진다(같은 계열이 진화)", () => {
    for (const id of order) expect(GRANTS[id]).toHaveLength(3);
    expect(Object.keys(HAIR).sort()).toEqual([...order].sort());
  });

  it("모습이 자주 바뀌고(스와이프당 80% 이상) 끝 모습이 수백 가지(길 1/64 표본)", () => {
    const n = totalSteps(quick);
    const ends = new Set<string>();
    let swipes = 0;
    let changed = 0;
    for (let m = 0; m < 1 << n; m += 64) {
      const sw: Swipe[] = Array.from({ length: n }, (_, i) => ((m >> i) & 1 ? "yes" : "no"));
      let prev = lookAt([]);
      for (let k = 1; k <= n; k++) {
        const cur = lookAt(sw.slice(0, k));
        swipes++;
        if (changedSlots(prev.look, cur.look).length || prev.st.age !== cur.st.age) changed++;
        prev = cur;
      }
      ends.add(lookKey(prev.look, prev.st.age));
    }
    expect(changed / swipes).toBeGreaterThan(0.8);
    expect(ends.size).toBeGreaterThan(150);
  }, 20_000);
});

describe("닉네임", () => {
  it("10자까지, 비면 null", () => {
    expect(cleanQuickNickname("  ")).toBeNull();
    expect(cleanQuickNickname("가나다라마바사아자차카타")).toBe("가나다라마바사아자차");
  });

  it("결말 문장의 '당신'을 조사에 맞게 바꾼다", () => {
    expect(withName("당신은 걸었다. 당신이었다. 당신을 불렀다. 당신의 길, 당신들은 몰랐다.", "민지")).toBe(
      "민지는 걸었다. 민지였다. 민지를 불렀다. 민지의 길, 당신들은 몰랐다.",
    );
    expect(withName("당신은 걸었다. 당신이었다. 당신이 왔다.", "하준")).toBe("하준은 걸었다. 하준이었다. 하준이 왔다.");
    expect(withName("당신은 걸었다.", null)).toBe("당신은 걸었다.");
  });
});
