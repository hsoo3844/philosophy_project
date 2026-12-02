import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import { scoreTest } from "./score";
import { shareSummary } from "./share";

const c = loadContent();

describe("공유 이미지 내용", () => {
  // t1a(공동체1·실존1) + t2a(스토아2) + t3d(실존1·스토아1) → 스토아 3, 실존 2, 공동체 1
  const result = scoreTest(c.test, c.schools, c.cards, { t1: "t1a", t2: "t2a", t3: "t3d" });
  const s = shareSummary(result, c.schools, c.philosophers);

  it("1위 계열과 비율은 결과 화면과 같다", () => {
    expect(s.topName).toBe("스토아");
    expect(s.topPercent).toBe(result.percents.stoic);
  });

  it("상위 3개 계열을 점수 순으로", () => {
    expect(s.bars.map((b) => b.name)).toEqual(["스토아", "실존", "공동체"]);
  });

  it("'주로 이 답 때문'은 1위 계열에 가장 큰 점수를 준 답", () => {
    // 스토아에 +2를 준 t2a가 +1을 준 t3d보다 앞선다.
    expect(s.reason).toEqual({
      prompt: "중요한 결과를 기다리는 동안, 나에게 가장 가까운 생각은?",
      optionText: "결과는 내 몫이 아니다. 할 만큼 했다",
      points: 2,
    });
  });

  it("닮은 철학자 이름", () => {
    expect(s.matchName).toBe("에픽테토스");
  });
});
