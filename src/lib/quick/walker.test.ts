import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import { allCards, totalSteps, walkerState, type Swipe } from "./flow";
import { loadQuickTest } from "./load";
import { cleanQuickNickname, withName } from "./name";
import { ageForm } from "./age";
import { POSES } from "./poses";
import { SLOTS, buildLook, changedSlots, lookKey, walkerLook } from "./look";

const content = loadContent();
const quick = loadQuickTest();
const all = (sw: Swipe, n = totalSteps(quick)) =>
  Array.from({ length: n }, () => sw);

describe("길 위 캐릭터", () => {
  const order = content.schools.map((s) => s.id);
  const lookAt = (sw: Swipe[]) => {
    const st = walkerState(quick, content.schools, sw);
    return { st, look: walkerLook(st, order) };
  };

  it("처음엔 아무것도 지니지 않은 아이", () => {
    const { st, look } = lookAt([]);
    expect(st.age).toBe(0);
    expect(SLOTS.filter((s) => s !== "hair" && look[s])).toEqual([]);
  });

  it("답의 흔적이 그대로 남는다: q1 왼쪽(운다) → 사탕과 친구, q2 왼쪽(개미) → 돋보기(가장 최근이 오른손, 사탕은 다음 카드까지)", () => {
    expect(lookAt(["no"]).look).toMatchObject({
      handR: "candy",
      companion: "friend",
    });
    expect(lookAt(["no", "no"]).look).toMatchObject({
      handR: "magnifier",
      handL: "",
      companion: "friend",
    });
  });

  it("유효 기간: 수면 모자는 다음 카드까지, 아이 물건은 일할 나이엔 없다", () => {
    const cap = (n: number) =>
      lookAt(["yes", "yes", "no", ...all("yes", n)]).look.head; // q3 왼쪽 = 그냥 잔다
    expect(cap(0)).toBe("sleepcap");
    expect(cap(1)).toBe("");
    const work = lookAt(all("no", 6)).look; // 첫 일 단계
    for (const kid of [
      "candy",
      "magnifier",
      "sleepcap",
      "tie",
      "ribbon",
      "bandage",
    ])
      expect(Object.values(work)).not.toContain(kid);
  });

  it("짝이 있으면 왼손은 짝의 손, 혼자가 되면 동행이 사라지고 바람", () => {
    const partner = lookAt(all("yes")).look; // q9 오른쪽 = 붙잡기
    expect(partner.companion.startsWith("partner")).toBe(true);
    expect(partner.handL).toBe("hold");
    const alone = lookAt(all("no", 9)).look;
    expect(alone).toMatchObject({ companion: "", fx: "wind" });
  });

  it("결말에서 지닌 것마다 어느 답에서 왔는지 안다", () => {
    const st = walkerState(quick, content.schools, all("yes"));
    const { origins } = buildLook(st, order);
    expect(origins.length).toBeGreaterThan(2);
    for (const o of origins) expect(st.marks[o.mark].look).toBeTruthy();
  });

  it("카드마다 흔적이 있고, 넘길 때마다 모습이 바뀐다(길 1/64 표본에서 99% 이상, 끝 모습이 여러 가지)", () => {
    for (const c of allCards(quick))
      for (const sw of ["yes", "no"] as const)
        expect(Object.keys(c[sw].look).length).toBeGreaterThan(0);
    const n = totalSteps(quick);
    const ends = new Set<string>();
    let swipes = 0;
    let changed = 0;
    for (let m = 0; m < 1 << n; m += 64) {
      const sw: Swipe[] = Array.from({ length: n }, (_, i) =>
        (m >> i) & 1 ? "yes" : "no",
      );
      let prev = lookAt([]);
      for (let k = 1; k <= n; k++) {
        const cur = lookAt(sw.slice(0, k));
        swipes++;
        if (
          changedSlots(prev.look, cur.look).length ||
          prev.st.age !== cur.st.age
        )
          changed++;
        prev = cur;
      }
      ends.add(lookKey(prev.look, prev.st.age));
    }
    expect(changed / swipes).toBeGreaterThan(0.99);
    // 유효 기간(12/8) 뒤 끝 모습: 32,768개 길 전수 102가지, 이 1/64 표본 42가지
    expect(ends.size).toBeGreaterThan(30);
  }, 20_000);
});

describe("나이 먹기 · 몸짓", () => {
  const q = loadQuickTest();
  const schools = loadContent().schools;
  it("카드마다 한 단계씩 나이를 먹고(아이 → 80대), 뒤로 가면 그대로 돌아온다", () => {
    const sw: Swipe[] = [];
    const years = [walkerState(q, schools, sw).years];
    while (years.length <= totalSteps(q)) {
      sw.push(years.length % 2 ? "yes" : "no");
      years.push(walkerState(q, schools, sw).years);
    }
    expect(years[0]).toBeLessThan(10);
    expect(years.at(-1)).toBeGreaterThanOrEqual(80);
    for (let i = 1; i < years.length; i++)
      expect(years[i]).toBeGreaterThan(years[i - 1]);
    expect(walkerState(q, schools, sw.slice(0, 3)).years).toBe(years[3]);
    // 아이는 작고 머리가 크며, 노년은 굽고 백발
    expect(ageForm(years[0]).h).toBeLessThan(0.7);
    expect(ageForm(years[0]).head).toBeGreaterThan(1.2);
    expect(ageForm(years.at(-1)!).hunch).toBe(1);
    expect(ageForm(years.at(-1)!).ink).toBe(0);
  });
  it("카드 한쪽마다 몸짓이 있고, 같은 카드의 오른쪽·왼쪽 몸짓은 다르다", () => {
    for (const c of allCards(q)) {
      expect(POSES[c.yes.pose]).toBeDefined();
      expect(POSES[c.no.pose]).toBeDefined();
      expect(c.yes.pose).not.toBe(c.no.pose);
    }
  });
});

describe("닉네임", () => {
  it("10자까지, 비면 null", () => {
    expect(cleanQuickNickname("  ")).toBeNull();
    expect(cleanQuickNickname("가나다라마바사아자차카타")).toBe(
      "가나다라마바사아자차",
    );
  });

  it("결말 문장의 '당신'을 조사에 맞게 바꾼다", () => {
    expect(
      withName(
        "당신은 걸었다. 당신이었다. 당신을 불렀다. 당신의 길, 당신들은 몰랐다.",
        "민지",
      ),
    ).toBe(
      "민지는 걸었다. 민지였다. 민지를 불렀다. 민지의 길, 당신들은 몰랐다.",
    );
    expect(withName("당신은 걸었다. 당신이었다. 당신이 왔다.", "하준")).toBe(
      "하준은 걸었다. 하준이었다. 하준이 왔다.",
    );
    expect(withName("당신은 걸었다.", null)).toBe("당신은 걸었다.");
  });
});
