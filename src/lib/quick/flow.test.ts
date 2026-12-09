import { describe, expect, it } from "vitest";
import { resultCandidates } from "@/lib/content/data";
import { loadContent } from "@/lib/content/load";
import { endingOdds, quickResult, totalSteps, walk, type Swipe } from "./flow";
import { loadQuickTest } from "./load";
import { validateQuickTest } from "./validate";

const content = loadContent();
const quick = loadQuickTest();
const people = resultCandidates(content, false);
const ids = (swipes: Swipe[]) =>
  walk(quick, swipes).steps.map((s) => s.card.id);
const all = (sw: Swipe) => Array.from({ length: totalSteps(quick) }, () => sw);

describe("1단계 테스트 갈래", () => {
  it("앞 선택의 플래그에 따라 다음 단계 카드가 바뀐다", () => {
    // q2 오른쪽(아이들을 불러 술래잡기) → together → 학교 둘째 카드는 반장 선거(q4a)
    expect(walk(quick, ["yes", "yes", "yes"]).next?.card.id).toBe("q4a");
    expect(walk(quick, ["yes", "no", "yes"]).next?.card.id).toBe("q4b");
    // q5 오른쪽(끌리는 과를 적음) → ownway → 첫 일은 q6a
    expect(ids(all("yes"))).toContain("q6a");
    expect(ids(all("no"))).toContain("q6b");
    // q9 오른쪽(밤새 이야기) → partner → 갈림길 q12a, 왼쪽(놓아줌) → alone → 노년 q15a
    expect(ids(all("yes"))).toContain("q12a");
    expect(ids(all("no"))).toEqual(expect.arrayContaining(["q12b", "q15a"]));
  });

  it("어떤 길이든 길이는 같다(15장)", () => {
    for (const sw of [
      all("yes"),
      all("no"),
      all("yes").map((s, i): Swipe => (i % 2 ? "no" : s)),
    ]) {
      expect(walk(quick, sw).steps).toHaveLength(totalSteps(quick));
      expect(walk(quick, sw).next).toBeNull();
    }
  });

  it("콘텐츠 검사 통과", () => {
    expect(validateQuickTest(quick, content.schools)).toEqual([]);
  });
});

describe("1단계 결말", () => {
  it("같은 답이면 같은 결말·철학자(순수 함수), 히든 조건이 먼저", () => {
    const a = quickResult(quick, content.schools, people, all("yes"));
    expect(a.ending.id).toBe("h-all-yes");
    expect(
      quickResult(quick, content.schools, people, all("no")).ending.id,
    ).toBe("h-all-no");
    expect(quickResult(quick, content.schools, people, all("yes")).top).toEqual(
      a.top,
    );
  });

  const odds = endingOdds(quick, content.schools, people);

  it("모든 결말이 닿을 수 있고 비율 합은 1", () => {
    for (const e of quick.endings)
      expect(odds.endings[e.id], e.id).toBeGreaterThan(0);
    expect(Object.values(odds.endings).reduce((a, b) => a + b, 0)).toBeCloseTo(
      1,
      10,
    );
  });

  it("히든은 결말마다 무작위 기준 0.1~1%", () => {
    for (const h of quick.hidden) {
      expect(odds.endings[h.id], h.id).toBeGreaterThanOrEqual(0.001);
      expect(odds.endings[h.id], h.id).toBeLessThanOrEqual(0.01);
    }
  });

  it("흔한 것(섞인 삶)이 많고 가장자리(짙은 삶·히든)로 갈수록 드물다", () => {
    const sum = (p: string) =>
      Object.entries(odds.endings)
        .filter(([id]) => id.startsWith(p))
        .reduce((a, [, v]) => a + v, 0);
    const avg = (p: string, n: number) => sum(p) / n;
    expect(avg("mix-", 7)).toBeGreaterThan(avg("lean-", 42));
    expect(avg("lean-", 42)).toBeGreaterThan(avg("deep-", 7));
    expect(sum("mix-")).toBeGreaterThan(0.3);
    expect(sum("deep-") + sum("h-")).toBeLessThan(0.1);
  });

  it("예시 길(개발용 바로가기)은 정말 그 결말에 닿는다", () => {
    for (const e of quick.endings)
      expect(
        quickResult(quick, content.schools, people, odds.samples[e.id]).ending
          .id,
      ).toBe(e.id);
  });
});
