import type { School, Test } from "@/lib/content/schema";
import { expectedPercents } from "./people";
import type { Contribution, ScoreResult } from "./score";

/**
 * 결과 맨 위 '생각 스타일'(재미 요소, 사용자 요청 2026-12-02).
 * 평균적인 답보다 가장 두드러진 계열 = 주 스타일, 두 번째가 충분히 두드러지면 '한 스푼'으로 덧붙인다.
 */
export type ThinkingStyle = {
  main: string;
  /** 두 번째로 두드러진 계열(주 스타일의 40% 이상 두드러질 때만). */
  extra: string | null;
  /** 계열별 '내 % − 평균적인 답 %'(%p). */
  gap: Record<string, number>;
  baseline: Record<string, number>;
  /** 주 스타일에 가장 크게 기여한 내 답(최대 2개, 점수 큰 순 → 문항 순). */
  because: Contribution[];
};

export function thinkingStyle(result: ScoreResult, test: Test, schools: School[]): ThinkingStyle {
  const baseline = expectedPercents(test, schools, result);
  const gap = Object.fromEntries(schools.map((s) => [s.id, (result.percents[s.id] ?? 0) - baseline[s.id]]));
  // 동점이면 계열 순서(A→G)로 정해 결과가 늘 같게 한다.
  const order = [...schools].sort((a, b) => gap[b.id] - gap[a.id] || schools.indexOf(a) - schools.indexOf(b));
  const main = order[0].id;
  const second = order[1].id;
  const extra = gap[second] > 0 && gap[second] >= gap[main] * 0.4 ? second : null;
  const because = [...result.contributions[main]].sort((a, b) => b.points - a.points).slice(0, 2);
  return { main, extra, gap, baseline, because };
}
