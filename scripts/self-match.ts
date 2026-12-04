import { publishedCards, resultCandidates } from "../src/lib/content/data";
import { loadContent } from "../src/lib/content/load";
import { testBalance } from "../src/lib/content/validate";
import { CENTERING, expectedTotals } from "../src/lib/scoring/people";
import { scoreTest, type Answers } from "../src/lib/scoring/score";

/**
 * npm run self-match — 테스트 변별 점검 세 가지(배포 빌드와 같은 결과 후보, 초안 포함은 SHOW_DRAFTS=1).
 * ① 그 사람처럼 답하면 그 사람이 나오나: 문항마다 그 철학자 성향과 가장 잘 맞는 선지(점수 × 성향의 합이 가장 큰 것,
 *    같으면 선지 id 순서로 앞)를 고른 답이 그 사람을 1위로 내는지. 1·2위 닮음 점수 차(반올림 전, 100점 기준)가 작은 사람도 보인다.
 * ② 카드와 이어진 선지(echo가 공개 카드) 비율. ③ 결마다 최대 점수와 ±15% 범위(testBalance).
 * 무작위 분포는 npm run simulate.
 */
const c = loadContent();
const drafts = process.env.SHOW_DRAFTS === "1";
const candidates = resultCandidates(c, drafts);
const ids = c.schools.map((s) => s.id);

/** people.ts rankPeople과 같은 계산, 반올림 전 닮음 점수(0~100). */
function similarities(answers: Answers) {
  const r = scoreTest(c.test, c.schools, answers);
  const e = expectedTotals(c.test, c.schools, r);
  const mine = ids.map((s) => (r.totals[s] ?? 0) - CENTERING * e[s]);
  return candidates
    .map((p) => {
      const v = ids.map((s) => p.profile[s] ?? 0);
      const m = v.reduce((a, b) => a + b, 0) / v.length;
      const t = v.map((x) => x - CENTERING * m);
      const n = Math.hypot(...mine) * Math.hypot(...t);
      const cos = n ? mine.reduce((a, x, i) => a + x * t[i], 0) / n : 0;
      return { p, s: ((cos + 1) / 2) * 100 };
    })
    .sort((a, b) => b.s - a.s);
}

let ok = 0;
const gaps: { name: string; gap: number; second: string }[] = [];
for (const p of candidates) {
  const fit = (scores: Record<string, number>) => Object.entries(scores).reduce((s, [k, v]) => s + v * (p.profile[k] ?? 0), 0);
  const answers: Answers = {};
  for (const q of c.test.questions) {
    const best = [...q.options].sort((a, b) => fit(b.scores) - fit(a.scores) || a.id.localeCompare(b.id))[0];
    answers[q.id] = best.id;
  }
  const ranking = similarities(answers);
  // WHO=<철학자id>: 그 사람처럼 답했을 때 상위 3명과 닮음 점수(반올림 전)
  if (process.env.WHO === p.id) console.log(`  ${p.name}처럼 답하면: ${ranking.slice(0, 3).map((m) => `${m.p.name} ${m.s.toFixed(3)}`).join(" · ")}`);
  if (ranking[0].p.id === p.id) {
    ok += 1;
    gaps.push({ name: p.name, gap: ranking[0].s - ranking[1].s, second: ranking[1].p.name });
  } else console.log(`  ✗ ${p.name} → ${ranking[0].p.name} (본인 ${ranking.findIndex((m) => m.p.id === p.id) + 1}위)`);
}
console.log(`① 그 사람처럼 답하면 그 사람: ${ok}/${candidates.length}`);
gaps.sort((a, b) => a.gap - b.gap);
console.log(`   1·2위 차이가 작은 사람: ${gaps.slice(0, 5).map((g) => `${g.name} ${g.gap.toFixed(2)}점(2위 ${g.second})`).join(" · ")}`);

const cardIds = new Set(publishedCards(c, drafts).map((x) => x.id));
const options = c.test.questions.flatMap((q) => q.options);
const linked = options.filter((o) => o.echo && cardIds.has(o.echo)).length;
console.log(`② echo(공개 카드): ${linked}/${options.length} = ${Math.round((linked / options.length) * 100)}%`);

const b = testBalance(c);
console.log(
  `③ 결별 최대 점수(범위 ${b.low}~${b.high}): ` + c.schools.map((s) => `${s.id} ${b.max[s.id]}`).join(" · "),
);
