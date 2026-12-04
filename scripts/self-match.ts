import { publishedCards, resultCandidates } from "../src/lib/content/data";
import { loadContent } from "../src/lib/content/load";
import { testBalance } from "../src/lib/content/validate";
import { rankPeople } from "../src/lib/scoring/people";
import { scoreTest, type Answers } from "../src/lib/scoring/score";

/**
 * npm run self-match — 테스트 변별 점검 세 가지(배포 빌드와 같은 결과 후보, 초안 포함은 SHOW_DRAFTS=1).
 * ① 그 사람처럼 답하면 그 사람이 나오나: 문항마다 그 철학자 성향과 가장 잘 맞는 선지(점수 × 성향의 합이 가장 큰 것,
 *    같으면 선지 id 순서로 앞)를 고른 답이 그 사람을 1위로 내는지.
 * ② 카드와 이어진 선지(echo가 공개 카드) 비율. ③ 결마다 최대 점수와 ±15% 범위(testBalance).
 * 무작위 분포는 npm run simulate.
 */
const c = loadContent();
const drafts = process.env.SHOW_DRAFTS === "1";
const candidates = resultCandidates(c, drafts);
let ok = 0;
for (const p of candidates) {
  const fit = (scores: Record<string, number>) => Object.entries(scores).reduce((s, [k, v]) => s + v * (p.profile[k] ?? 0), 0);
  const answers: Answers = {};
  for (const q of c.test.questions) {
    const best = [...q.options].sort((a, b) => fit(b.scores) - fit(a.scores) || a.id.localeCompare(b.id))[0];
    answers[q.id] = best.id;
  }
  const ranking = rankPeople(scoreTest(c.test, c.schools, answers), c.test, c.schools, candidates);
  const top = ranking[0].id;
  if (top === p.id) ok += 1;
  else console.log(`  ✗ ${p.name} → ${candidates.find((x) => x.id === top)?.name} (본인 ${ranking.findIndex((m) => m.id === p.id) + 1}위)`);
}
console.log(`① 그 사람처럼 답하면 그 사람: ${ok}/${candidates.length}`);

const cardIds = new Set(publishedCards(c, drafts).map((x) => x.id));
const options = c.test.questions.flatMap((q) => q.options);
const linked = options.filter((o) => o.echo && cardIds.has(o.echo)).length;
console.log(`② echo(공개 카드): ${linked}/${options.length} = ${Math.round((linked / options.length) * 100)}%`);

const b = testBalance(c);
console.log(
  `③ 결별 최대 점수(범위 ${b.low}~${b.high}): ` + c.schools.map((s) => `${s.id} ${b.max[s.id]}`).join(" · "),
);
