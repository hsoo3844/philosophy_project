import type { Philosopher, School } from "@/lib/content/schema";
import type { ScoreResult } from "./score";

/** 공유 이미지(9:16)에 들어갈 내용. 화면의 결과와 같은 계산에서 뽑는다. */
export type ShareSummary = {
  topName: string;
  topPercent: number;
  topSummary: string;
  /** 상위 3개 계열. */
  bars: { name: string; percent: number }[];
  /** "주로 이 답 때문": 1위 계열 점수에 가장 크게 기여한 내 답(동점이면 앞 문항). */
  reason: { prompt: string; optionText: string; points: number } | null;
  matchName: string;
};

export function shareSummary(result: ScoreResult, schools: School[], philosophers: Philosopher[]): ShareSummary {
  const school = new Map(schools.map((s) => [s.id, s]));
  const top = school.get(result.top)!;
  // contributions는 문항 순서로 정렬돼 있으므로, 점수가 같으면 앞 문항이 남는다.
  const reason = result.contributions[result.top].reduce<ShareSummary["reason"]>(
    (best, c) => (!best || c.points > best.points ? { prompt: c.prompt, optionText: c.optionText, points: c.points } : best),
    null,
  );
  return {
    topName: top.name,
    topPercent: result.percents[top.id],
    topSummary: top.summary,
    bars: result.ranking.slice(0, 3).map((id) => ({ name: school.get(id)!.name, percent: result.percents[id] })),
    reason,
    matchName: philosophers.find((p) => p.id === result.match.philosopherId)?.name ?? "",
  };
}
