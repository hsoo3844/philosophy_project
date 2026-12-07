import type { Card, Philosopher, School, Test } from "@/lib/content/schema";
import { toPercents, type Answers, type ScoreResult } from "./score";

/**
 * 테스트 결과를 '사람'으로(사용자 결정 2026-12-02).
 *
 * 비교 방법: 내 점수와 철학자 성향에서 각각 평균을 CENTERING(60%)만큼 덜어 낸 뒤, 두 모양이 얼마나 같은지
 * (코사인 유사도)를 모든 철학자와 견준다. 원래 답 모양과 '평균보다 두드러진 부분'을 함께 보는 셈이다.
 * 평균을 빼지 않고 비교하면 25문항 답은 누구나 7개 계열에 고루 퍼지기 때문에, 성향이 고르게 퍼진
 * 철학자만 결과를 독차지한다(무작위 2만 명 시뮬레이션: 44/61명만 나오고 1명이 11%). 평균을 완전히 빼면 61/61명·최대 4%지만 원래 답 모양이 덜 반영돼, 60%만 뺀다(61/61명·최대 5.3%).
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

/**
 * 평균을 빼는 강도(0~1). 0 = 빼지 않음(답 모양 그대로, 성향이 고른 사람에게 쏠림),
 * 1 = 완전히 뺌(두드러진 부분만, 원래 답 모양이 덜 반영됨).
 * 사용자 의견(2026-12-02 "너무 평균을 없애면 결과를 왜곡하니 강도를 조금 낮추자")에 따라
 * 명단 모두가 결과로 나올 수 있는 가장 낮은 값 0.6(61명 때 무작위 2만 명: 61/61명, 최대 5.3%. 32명으로 줄인 뒤 32/32명, 최대 8.0%).
 */
export const CENTERING = 0.6;

function cosine(a: number[], b: number[]) {
  const n = Math.hypot(...a) * Math.hypot(...b);
  return n ? a.reduce((s, x, i) => s + x * b[i], 0) / n : 0;
}

/** 내 점수에서 평균적인 답의 CENTERING만큼을 뺀 것. */
function myShape(result: ScoreResult, test: Test, schools: School[]) {
  const e = expectedTotals(test, schools, result);
  return schools.map((s) => (result.totals[s.id] ?? 0) - CENTERING * e[s.id]);
}

/** 철학자 성향에서 자기 평균(10/7)의 CENTERING만큼을 뺀 것. */
function theirShape(person: Philosopher, schools: School[]) {
  const v = schools.map((s) => person.profile[s.id] ?? 0);
  const m = v.reduce((a, b) => a + b, 0) / v.length;
  return v.map((x) => x - CENTERING * m);
}

/**
 * 닮은 순서. 동점이면 명단 순서(앞사람)로 정해 결과가 늘 같게 한다.
 * prefer: 결과 링크 주소에 담긴 사람. 화면에 보이는 닮음(%)이 1위와 같으면(동률) 그 사람을 1위로 둔다.
 * 그래야 링크 미리보기 사진(주소의 사람)과 결과 맨 위가 늘 같다. 콘텐츠가 바뀐 뒤 옛 링크를 열어도, 동률이면 그대로.
 */
export function rankPeople(
  result: ScoreResult,
  test: Test,
  schools: School[],
  philosophers: Philosopher[],
  prefer?: string,
): PersonMatch[] {
  const mine = myShape(result, test, schools);
  const ranked = philosophers
    .map((p, i) => ({ id: p.id, i, r: cosine(mine, theirShape(p, schools)) }))
    .sort((a, b) => b.r - a.r || a.i - b.i)
    .map(({ id, r }) => ({ id, similarity: Math.round(((r + 1) / 2) * 100) }));
  const at = prefer ? ranked.findIndex((m) => m.id === prefer) : -1;
  if (at > 0 && ranked[at].similarity === ranked[0].similarity) ranked.unshift(...ranked.splice(at, 1));
  return ranked;
}

/** 1위와 화면상 닮음(%)이 같은 다른 사람들. */
export function tiedWithTop(ranking: PersonMatch[]): PersonMatch[] {
  return ranking.slice(1).filter((m) => m.similarity === ranking[0].similarity);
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
  // '두드러진' 설명은 평균을 다 뺀 기준으로 한다(막대의 평균선과 맞게).
  const e = expectedTotals(test, schools, result);
  const mine = schools.map((s) => (result.totals[s.id] ?? 0) - e[s.id]);
  const v = schools.map((s) => person.profile[s.id] ?? 0);
  const m = v.reduce((a, b) => a + b, 0) / v.length;
  const theirs = v.map((x) => x - m);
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

/**
 * '그 사람처럼 답하기': 문항마다 이 사람 성향과 가장 잘 맞는 선지(점수 × 성향의 합이 가장 큰 것, 같으면 선지 id 순서로 앞).
 * npm run self-match와 결과 그래프의 철학자 막대가 같이 쓴다.
 */
export function selfAnswers(person: Pick<Philosopher, "profile">, test: Test): Answers {
  const fit = (scores: Record<string, number>) =>
    Object.entries(scores).reduce((s, [id, pts]) => s + pts * (person.profile[id] ?? 0), 0);
  return Object.fromEntries(
    test.questions.map((q) => [q.id, [...q.options].sort((a, b) => fit(b.scores) - fit(a.scores) || a.id.localeCompare(b.id))[0].id]),
  );
}

/**
 * 표시용 철학자 막대(사용자 12/7 결정 "막대는 ①′ 기대 비율로 통일"): 그 사람이 29문항을 성향대로 답했을 때 평균적으로 나올 결별 %.
 * 문항마다 선지를 고를 확률 = 그 선지의 '성향 맞음'(선지 점수 × 성향의 합)에 비례, 모두 0이면 균등(임의 매개변수 없음).
 * 그 확률로 낸 기대 점수를 내 막대와 같은 식(toPercents: 정수 %, 합 100)으로 바꾼다.
 * 대표 성향(profile)은 사람이 정한 값으로 닮은 순서(rankPeople)·점수 계산에 그대로 쓰고, 이 값은 화면 막대에만 쓴다.
 * loadContent가 빌드 때 철학자마다 한 번 계산해 `bars`로 붙인다.
 */
export function expectedBars(profile: Record<string, number>, test: Test, schools: Pick<School, "id">[]): Record<string, number> {
  const order = schools.map((s) => s.id);
  const totals: Record<string, number> = Object.fromEntries(order.map((id) => [id, 0]));
  for (const q of test.questions) {
    const fit = q.options.map((o) => Math.max(0, Object.entries(o.scores).reduce((a, [id, pts]) => a + pts * (profile[id] ?? 0), 0)));
    const sum = fit.reduce((a, b) => a + b, 0);
    q.options.forEach((o, i) => {
      const prob = sum > 0 ? fit[i] / sum : 1 / q.options.length;
      for (const [id, pts] of Object.entries(o.scores)) if (id in totals) totals[id] += prob * pts;
    });
  }
  return toPercents(totals, order);
}

/**
 * 닮음 점수(0~100)를 말로(외부 감사 2026-12-03: '닮음 82%'가 일치율처럼 읽혀 부풀려 보임).
 * 점수는 (코사인 + 1) / 2라 50점이 '닮지도 다르지도 않음'이다. 화면에는 등급을 먼저, 점수는 보조로 보인다.
 */
export function closeness(similarity: number): string {
  if (similarity >= 80) return "아주 가까움";
  if (similarity >= 65) return "가까움";
  if (similarity >= 50) return "조금 가까움";
  if (similarity >= 35) return "조금 먼 편";
  return "먼 편";
}
