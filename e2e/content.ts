/**
 * 테스트 기댓값을 콘텐츠(content/)와 실제 계산 함수에서 바로 얻는다.
 * 카드·문항·철학자 수가 바뀌어도 테스트를 고칠 필요가 없게 숫자를 하드코딩하지 않는다.
 */
import { resultCandidates } from "../src/lib/content/data";
import { loadContent } from "../src/lib/content/load";
import { activeContent } from "../src/lib/people/active";
import { resultHash } from "../src/lib/scoring/answers";
import { rankPeople } from "../src/lib/scoring/people";
import { scoreTest, type Answers } from "../src/lib/scoring/score";

// build:e2e와 같게 성장 콘텐츠 예시(content/_examples/)를 함께 읽는다.
process.env.GROWTH_EXAMPLES ??= "1";
// 사이트와 같게 숨긴 철학자(people/active.ts)를 뺀 콘텐츠.
export const content = activeContent(loadContent());
export const { test: quiz, schools, philosophers } = content;
/** 결과 후보: 공개 카드가 한 장 이상인 철학자(E2E는 배포 빌드 기준). */
export const candidates = resultCandidates(content, false);
/** 공개 카드가 없어 결과 후보에서 빠진 철학자. */
export const nonCandidates = philosophers.filter((p) => !candidates.includes(p));

/** i번째 문항에 pick(i) 번째 선택지를 고른 답. */
export function answersBy(pick: (i: number, n: number) => number): Answers {
  return Object.fromEntries(
    quiz.questions.map((q, i) => [q.id, q.options[pick(i, q.options.length) % q.options.length].id]),
  );
}

export function rank(answers: Answers, prefer?: string, among = candidates) {
  return rankPeople(scoreTest(quiz, schools, answers), quiz, schools, among, prefer);
}

export function resultUrl(person: string, answers: Answers, nickname?: string) {
  return `/result/${person}/${resultHash(quiz, answers, nickname)}`;
}

/** 질문의 공개 카드 수(숨긴 철학자 카드는 이미 빠짐). */
export const publicCardsOf = (questionId: string) =>
  content.cards.filter((c) => c.question === questionId && c.status === "approved").length;

export const nameOf = (id: string) => philosophers.find((p) => p.id === id)!.name;

/** 결정적인 의사 난수(테스트가 매번 같은 답을 쓰도록). */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 후보에서 빠진 철학자가 전원 기준으로는 1위가 되는 답(그 사람 주소로 들어오면 후보 1위로 옮겨야 한다). 없으면 null. */
export function findNonCandidateTop(tries = 20000) {
  if (nonCandidates.length === 0) return null;
  const rnd = mulberry32(7);
  for (let k = 0; k < tries; k++) {
    const answers = answersBy((_, n) => Math.floor(rnd() * n));
    const top = rank(answers, undefined, philosophers)[0].id;
    if (nonCandidates.some((p) => p.id === top)) return { answers, gone: top, expected: rank(answers)[0].id };
  }
  return null;
}

/** 1위와 2위의 닮음 점수가 같은 답 묶음을 찾는다. 없으면 null. */
export function findTie(tries = 20000) {
  const rnd = mulberry32(42);
  for (let k = 0; k < tries; k++) {
    const answers = answersBy((_, n) => Math.floor(rnd() * n));
    const r = rank(answers);
    if (r[1].similarity === r[0].similarity) {
      // 동률이 아닌 사람(주소를 손으로 고친 경우)
      const other = r.find((m) => m.similarity < r[0].similarity)!;
      return { answers, first: r[0].id, second: r[1].id, other: other.id };
    }
  }
  return null;
}
