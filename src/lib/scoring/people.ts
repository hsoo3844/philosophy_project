import type { Card, Philosopher, School, Test } from "@/lib/content/schema";
import type { Answers, ScoreResult } from "./score";

/**
 * 테스트 결과를 '사람'으로(사용자 결정 2026-12-02).
 *
 * 비교 방법: 평균적인 답과 비교해 '내가 두드러진 계열'과, 그 철학자가 자기 평균보다 '두드러진 계열'이
 * 얼마나 같은 모양인지(상관계수)를 모든 철학자와 견준다.
 * 평균을 빼지 않고 비교하면 25문항 답은 누구나 7개 계열에 고루 퍼지기 때문에, 성향이 고르게 퍼진
 * 철학자만 결과를 독차지한다(무작위 2만 명 시뮬레이션: 44/61명만 나오고 1명이 11%). 평균을 빼면 54/61명 이상, 최대 4%.
 * 순수 함수라 같은 답이면 같은 사람이 나온다(결과 링크 재현).
 */
export type PersonMatch = {
  id: string;
  /** 닮음 0~100(%). 50 = 상관없음, 100 = 두드러진 모양이 똑같음. */
  similarity: number;
};

/** 이 결과에서 답한 문항 id(선택지마다 점수 합이 2라 답한 문항은 모두 기여 목록에 나온다). */
function answeredIds(result: ScoreResult) {
  return new Set(Object.values(result.contributions).flatMap((list) => list.map((c) => c.questionId)));
}

/**
 * 무작위로 답할 때의 계열별 기대 점수(답한 문항마다 선택지 평균의 합). '평균적인 답'의 기준.
 * 답한 문항만 세서, 일부만 답한 옛 링크도 같은 기준으로 견준다.
 */
export function expectedTotals(test: Test, schools: School[], result: ScoreResult): Record<string, number> {
  const ids = answeredIds(result);
  const qs = test.questions.filter((q) => ids.has(q.id));
  return Object.fromEntries(
    schools.map((s) => [s.id, qs.reduce((sum, q) => sum + q.options.reduce((t, o) => t + (o.scores[s.id] ?? 0), 0) / q.options.length, 0)]),
  );
}

/** 평균적인 답의 계열별 %(막대에 기준선으로 그린다). */
export function expectedPercents(test: Test, schools: School[], result: ScoreResult): Record<string, number> {
  const e = expectedTotals(test, schools, result);
  const sum = Object.values(e).reduce((a, b) => a + b, 0);
  return Object.fromEntries(schools.map((s) => [s.id, Math.round((e[s.id] / sum) * 100)]));
}

function centered(v: number[]) {
  const m = v.reduce((a, b) => a + b, 0) / v.length;
  return v.map((x) => x - m);
}

function correlation(a: number[], b: number[]) {
  const da = centered(a);
  const db = centered(b);
  const n = Math.hypot(...da) * Math.hypot(...db);
  return n ? da.reduce((s, x, i) => s + x * db[i], 0) / n : 0;
}

/** 내가 평균보다 얼마나 두드러졌는지(계열별 점수 − 기대 점수). */
function myDeviation(result: ScoreResult, test: Test, schools: School[]) {
  const e = expectedTotals(test, schools, result);
  return schools.map((s) => (result.totals[s.id] ?? 0) - e[s.id]);
}

/** 닮은 순서. 동점이면 명단 순서(앞사람)로 정해 결과가 늘 같게 한다. */
export function rankPeople(result: ScoreResult, test: Test, schools: School[], philosophers: Philosopher[]): PersonMatch[] {
  const mine = myDeviation(result, test, schools);
  return philosophers
    .map((p, i) => ({ id: p.id, i, r: correlation(mine, schools.map((s) => p.profile[s.id] ?? 0)) }))
    .sort((a, b) => b.r - a.r || a.i - b.i)
    .map(({ id, r }) => ({ id, similarity: Math.round(((r + 1) / 2) * 100) }));
}

/** 가장 먼 사람. 닮음이 같은 사람이 여럿이면 명단 순서로 앞사람. tied = 같은 닮음인 사람 수. */
export function farthestPerson(ranking: PersonMatch[], philosophers: Philosopher[]) {
  const low = Math.min(...ranking.map((r) => r.similarity));
  const tied = ranking.filter((r) => r.similarity === low);
  const index = new Map(philosophers.map((p, i) => [p.id, i]));
  const pick = [...tied].sort((a, b) => index.get(a.id)! - index.get(b.id)!)[0];
  return { ...pick, tied: tied.length };
}

/**
 * 나와 이 사람이 둘 다 '평균보다 두드러진' 계열(최대 2개). "둘 다 평균보다 스토아·실존 쪽이 두드러져요"의 근거.
 * 나: 기대 점수보다 높은 계열, 철학자: 자기 성향 평균(10/7)보다 높은 계열.
 */
export function sharedHigh(result: ScoreResult, person: Philosopher, test: Test, schools: School[]): string[] {
  const mine = myDeviation(result, test, schools);
  const theirs = centered(schools.map((s) => person.profile[s.id] ?? 0));
  return schools
    .map((s, i) => ({ id: s.id, both: mine[i] > 0 && theirs[i] > 0 ? mine[i] * theirs[i] : 0 }))
    .filter((x) => x.both > 0)
    .sort((a, b) => b.both - a.both)
    .slice(0, 2)
    .map((x) => x.id);
}

/** 내가 고른 선택지 가운데, 이 사람 카드와 이어진 것(echo). */
export function echoesFor(
  personId: string,
  test: Test,
  cards: Pick<Card, "id" | "philosopher">[],
  answers: Answers,
): { questionId: string; optionText: string; cardId: string }[] {
  const cardOwner = new Map(cards.map((c) => [c.id, c.philosopher]));
  return test.questions.flatMap((q) => {
    const option = q.options.find((o) => o.id === answers[q.id]);
    if (!option?.echo || cardOwner.get(option.echo) !== personId) return [];
    return [{ questionId: q.id, optionText: option.text, cardId: option.echo }];
  });
}

/**
 * "나는 A를 골랐지만, 이 사람에 가까운 답은 B": 내가 답한 문항마다 고르지 않은 선택지 중
 * 이 사람 성향과 가장 잘 맞는 것을 찾고, 내 선택과 차이가 가장 큰 문항 하나를 고른다.
 */
export function contrastFor(person: Philosopher, test: Test, answers: Answers) {
  const fit = (scores: Record<string, number>) =>
    Object.entries(scores).reduce((s, [id, pts]) => s + pts * (person.profile[id] ?? 0), 0);
  let best: { prompt: string; chosenText: string; altText: string; gap: number } | null = null;
  for (const q of test.questions) {
    const chosen = q.options.find((o) => o.id === answers[q.id]);
    if (!chosen) continue;
    for (const alt of q.options) {
      const gap = fit(alt.scores) - fit(chosen.scores);
      if (alt.id !== chosen.id && gap > 0 && (!best || gap > best.gap)) {
        best = { prompt: q.prompt, chosenText: chosen.text, altText: alt.text, gap };
      }
    }
  }
  return best && { prompt: best.prompt, chosenText: best.chosenText, altText: best.altText };
}
