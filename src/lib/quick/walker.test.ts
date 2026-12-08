import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import { totalSteps, walkerState, type Swipe } from "./flow";
import { loadQuickTest } from "./load";
import { cleanQuickNickname, withName } from "./name";

const content = loadContent();
const quick = loadQuickTest();
const all = (sw: Swipe, n = totalSteps(quick)) => Array.from({ length: n }, () => sw);

describe("길 위 캐릭터", () => {
  it("처음엔 아무것도 없는 아이, 끝에선 노인", () => {
    expect(walkerState(quick, content.schools, [])).toEqual({ age: 0, schools: [], items: [], companion: null });
    expect(walkerState(quick, content.schools, all("yes")).age).toBe(3);
  });

  it("나이는 단계를 따라 아이 → 학생 → 어른 → 노인", () => {
    const ages = Array.from({ length: totalSteps(quick) + 1 }, (_, n) => walkerState(quick, content.schools, all("yes", n)).age);
    expect(ages).toEqual([...ages].sort());
    expect(new Set(ages)).toEqual(new Set([0, 1, 2, 3]));
  });

  it("소지품은 많아야 2개, 플래그 partner면 짝, alone이면 동행 없음", () => {
    for (const sw of [all("yes"), all("no")]) {
      const s = walkerState(quick, content.schools, sw);
      expect(s.schools.length).toBeLessThanOrEqual(2);
      expect(s.items.length).toBeLessThanOrEqual(2);
    }
    // q9 '아니다' → partner, '나다' → alone
    expect(walkerState(quick, content.schools, all("no")).companion).toBe("partner");
    expect(walkerState(quick, content.schools, all("yes")).companion).toBeNull();
  });

  it("한쪽으로 기울면 그 결의 소지품이 생긴다", () => {
    const s = walkerState(quick, content.schools, all("yes"));
    expect(s.items.length + (s.schools.includes("community") ? 1 : 0)).toBeGreaterThan(0);
  });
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
