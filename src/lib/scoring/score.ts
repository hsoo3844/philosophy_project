import type { Card, School, Test } from "@/lib/content/schema";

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
  match: {
    philosopherId: string;
    /** 닮은 이유: 내가 고른 선택지와 가까운 이 철학자의 카드. 비어 있으면 1위 계열 기여 답변으로 설명한다. */
    echoes: { questionId: string; optionText: string; cardId: string }[];
  };
  opposite: {
    philosopherId: string;
    /** "당신은 A를 골랐고, 이 철학자라면 B를 골랐을 것" */
    contrast: { questionId: string; prompt: string; chosenText: string; altText: string } | null;
  };
};

/**
 * 테스트 결과를 계산한다. 순수 함수라 같은 답이면 항상 같은 결과가 나온다(결과 링크 재현).
 * 모르는 문항·선택지가 들어오면 던진다. 답하지 않은 문항은 건너뛴다.
 */
export function scoreTest(
  test: Test,
  schools: School[],
  cards: Pick<Card, "id" | "philosopher">[],
  answers: Answers,
): ScoreResult {
  const order = schools.map((s) => s.id);
  const totals: Record<string, number> = Object.fromEntries(order.map((id) => [id, 0]));
  const contributions: Record<string, Contribution[]> = Object.fromEntries(order.map((id) => [id, []]));
  const chosen: { questionId: string; option: Test["questions"][number]["options"][number] }[] = [];

  for (const [questionId, optionId] of Object.entries(answers)) {
    const q = test.questions.find((x) => x.id === questionId);
    if (!q) throw new Error(`모르는 문항: ${questionId}`);
    const option = q.options.find((o) => o.id === optionId);
    if (!option) throw new Error(`문항 ${questionId}에 없는 선택지: ${optionId}`);
    chosen.push({ questionId, option });
    for (const [schoolId, points] of Object.entries(option.scores)) {
      if (!(schoolId in totals)) throw new Error(`모르는 계열: ${schoolId}`);
      totals[schoolId] += points;
      contributions[schoolId].push({ questionId, prompt: q.prompt, optionText: option.text, points });
    }
  }
  // 문항 순서대로 정렬해 설명이 매번 같은 순서로 나오게 한다.
  const qIndex = (id: string) => test.questions.findIndex((q) => q.id === id);
  for (const list of Object.values(contributions)) list.sort((a, b) => qIndex(a.questionId) - qIndex(b.questionId));
  chosen.sort((a, b) => qIndex(a.questionId) - qIndex(b.questionId));

  const sum = Object.values(totals).reduce((a, b) => a + b, 0);
  if (sum === 0) throw new Error("답한 문항이 없다");

  const ranking = [...order].sort((a, b) => totals[b] - totals[a] || order.indexOf(a) - order.indexOf(b));
  const top = ranking[0];
  const low = ranking[ranking.length - 1];

  // match: 1위 계열 철학자 중, 내가 고른 선택지의 echo 카드가 가장 많이 가리키는 사람.
  const topSchool = schools.find((s) => s.id === top)!;
  const echoes = chosen.flatMap(({ questionId, option }) => {
    if (!option.echo) return [];
    const card = cards.find((c) => c.id === option.echo);
    return card ? [{ questionId, optionText: option.text, cardId: card.id, philosopherId: card.philosopher }] : [];
  });
  const counts = topSchool.philosophers.map((pid) => echoes.filter((e) => e.philosopherId === pid).length);
  const best = counts.indexOf(Math.max(...counts));
  const matchId = topSchool.philosophers[best];

  // opposite: 최저 계열 대표 철학자 + 내가 고르지 않은 선택지 중 그 계열 점수가 가장 큰 것.
  const lowSchool = schools.find((s) => s.id === low)!;
  let contrast: ScoreResult["opposite"]["contrast"] = null;
  let bestPoints = 0;
  for (const { questionId, option } of chosen) {
    const q = test.questions.find((x) => x.id === questionId)!;
    for (const alt of q.options) {
      const p = alt.scores[low] ?? 0;
      if (alt.id !== option.id && p > bestPoints) {
        bestPoints = p;
        contrast = { questionId, prompt: q.prompt, chosenText: option.text, altText: alt.text };
      }
    }
  }

  return {
    totals,
    percents: toPercents(totals, order),
    contributions,
    ranking,
    top,
    low,
    match: {
      philosopherId: matchId,
      echoes: echoes
        .filter((e) => e.philosopherId === matchId)
        .map(({ questionId, optionText, cardId }) => ({ questionId, optionText, cardId })),
    },
    opposite: { philosopherId: lowSchool.philosophers[0], contrast },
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
