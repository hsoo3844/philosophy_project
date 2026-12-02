import type { School, Test } from "@/lib/content/schema";

/** 문항 id → 고른 선택지 id */
export type Answers = Record<string, string>;

/** 결과 막대의 "왜?"에 그대로 보여줄 한 줄: 이 문항에서 이 문장을 골라 이 계열에 몇 점. */
export type Contribution = {
  questionId: string;
  prompt: string;
  optionText: string;
  points: number;
};

export type ScoreResult = {
  totals: Record<string, number>;
  /** 정수 %, 합계 100. */
  percents: Record<string, number>;
  contributions: Record<string, Contribution[]>;
  /** 점수 높은 순. 동점은 계열 순서(A→G). */
  ranking: string[];
  top: string;
  low: string;
};

/**
 * 테스트 답으로 계열별 점수·비율·기여 답변을 계산한다(결과의 근거). 어떤 철학자와 닮았는지는 people.ts.
 * 순수 함수라 같은 답이면 항상 같은 결과가 나온다(결과 링크 재현).
 * 모르는 문항·선택지가 들어오면 던진다. 답하지 않은 문항은 건너뛴다.
 */
export function scoreTest(
  test: Test,
  schools: School[],
  answers: Answers,
): ScoreResult {
  const order = schools.map((s) => s.id);
  const totals: Record<string, number> = Object.fromEntries(order.map((id) => [id, 0]));
  const contributions: Record<string, Contribution[]> = Object.fromEntries(order.map((id) => [id, []]));

  for (const [questionId, optionId] of Object.entries(answers)) {
    const q = test.questions.find((x) => x.id === questionId);
    if (!q) throw new Error(`모르는 문항: ${questionId}`);
    const option = q.options.find((o) => o.id === optionId);
    if (!option) throw new Error(`문항 ${questionId}에 없는 선택지: ${optionId}`);
    for (const [schoolId, points] of Object.entries(option.scores)) {
      if (!(schoolId in totals)) throw new Error(`모르는 계열: ${schoolId}`);
      totals[schoolId] += points;
      contributions[schoolId].push({ questionId, prompt: q.prompt, optionText: option.text, points });
    }
  }
  // 문항 순서대로 정렬해 설명이 매번 같은 순서로 나오게 한다.
  const qIndex = (id: string) => test.questions.findIndex((q) => q.id === id);
  for (const list of Object.values(contributions)) list.sort((a, b) => qIndex(a.questionId) - qIndex(b.questionId));

  const sum = Object.values(totals).reduce((a, b) => a + b, 0);
  if (sum === 0) throw new Error("답한 문항이 없다");

  const ranking = [...order].sort((a, b) => totals[b] - totals[a] || order.indexOf(a) - order.indexOf(b));
  const top = ranking[0];
  const low = ranking[ranking.length - 1];

  return {
    totals,
    percents: toPercents(totals, order),
    contributions,
    ranking,
    top,
    low,
  };
}

/** 최대 나머지 방식: 내림한 뒤 나머지가 큰 순으로 1%씩 더해 합계를 100으로 맞춘다. */
export function toPercents(totals: Record<string, number>, order: string[]): Record<string, number> {
  const sum = order.reduce((a, id) => a + totals[id], 0);
  const raw = order.map((id) => ({ id, exact: (totals[id] / sum) * 100 }));
  const result: Record<string, number> = Object.fromEntries(raw.map((r) => [r.id, Math.floor(r.exact)]));
  let left = 100 - Object.values(result).reduce((a, b) => a + b, 0);
  const byRemainder = [...raw].sort(
    (a, b) => b.exact - Math.floor(b.exact) - (a.exact - Math.floor(a.exact)) || order.indexOf(a.id) - order.indexOf(b.id),
  );
  for (const r of byRemainder) {
    if (left <= 0) break;
    if (totals[r.id] > 0) {
      result[r.id] += 1;
      left -= 1;
    }
  }
  return result;
}
