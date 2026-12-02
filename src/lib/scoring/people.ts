import type { Card, Philosopher, School, Test } from "@/lib/content/schema";
import type { Answers, ScoreResult } from "./score";

/**
 * 테스트 결과를 '사람'으로(사용자 결정 2026-12-02).
 * 내 계열 점수와 철학자 성향(계열 7개에 10점)이 얼마나 같은 방향인지(코사인 유사도)를 모든 철학자와 견준다.
 * 순수 함수라 같은 답이면 같은 사람이 나온다(결과 링크 재현).
 */
export type PersonMatch = {
  id: string;
  /** 닮음 정도 0~100(%). */
  similarity: number;
};

function cosine(a: number[], b: number[]) {
  const dot = a.reduce((s, x, i) => s + x * b[i], 0);
  const na = Math.hypot(...a);
  const nb = Math.hypot(...b);
  return na && nb ? dot / (na * nb) : 0;
}

/** 닮은 순서. 동점이면 명단 순서(앞사람)로 정해 결과가 늘 같게 한다. */
export function rankPeople(result: ScoreResult, schools: School[], philosophers: Philosopher[]): PersonMatch[] {
  const order = schools.map((s) => s.id);
  const mine = order.map((id) => result.totals[id] ?? 0);
  return philosophers
    .map((p, i) => ({ id: p.id, i, raw: cosine(mine, order.map((id) => p.profile[id] ?? 0)) }))
    .sort((a, b) => b.raw - a.raw || a.i - b.i)
    .map(({ id, raw }) => ({ id, similarity: Math.round(raw * 100) }));
}

/** 가장 먼 사람. 닮음이 같은 사람이 여럿이면 명단 순서로 앞사람. tied = 같은 닮음인 사람 수. */
export function farthestPerson(ranking: PersonMatch[], philosophers: Philosopher[]) {
  const low = Math.min(...ranking.map((r) => r.similarity));
  const tied = ranking.filter((r) => r.similarity === low);
  const index = new Map(philosophers.map((p, i) => [p.id, i]));
  const pick = [...tied].sort((a, b) => index.get(a.id)! - index.get(b.id)!)[0];
  return { ...pick, tied: tied.length };
}

/** 나와 이 사람이 둘 다 높은 계열(최대 2개). "둘 다 스토아·실존 쪽이 높아요"의 근거. */
export function sharedHigh(result: ScoreResult, person: Philosopher, schools: School[]): string[] {
  return schools
    .map((s) => ({ id: s.id, both: Math.min(result.percents[s.id] ?? 0, (person.profile[s.id] ?? 0) * 10) }))
    .filter((x) => x.both >= 15)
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
