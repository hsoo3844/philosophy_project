import type { Content } from "@/lib/content/schema";
import { rankPeople } from "./people";
import { scoreTest, type Answers } from "./score";

/**
 * 결과 분포 점검: 무작위로 답한 사람 n명의 '가장 닮은 철학자'가 누구에게 몰리는지.
 * 실제 사용자는 무작위가 아니지만, 특정 철학자가 성향 설계 때문에 결과를 독차지하는지 보는 데 쓴다.
 * 같은 seed면 같은 결과(재현 가능한 의사난수).
 */
/** candidates: 결과 후보(기본: 전원). 배포와 같게 보려면 resultCandidates(content, false)를 넘긴다. */
const sortedIds = (q: Content["test"]["questions"][number]) => q.options.map((o) => o.id).sort();

export function simulateDistribution(c: Content, n = 20000, seed = 1, candidates = c.philosophers) {
  let s = seed >>> 0;
  const rand = () => {
    // mulberry32
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const counts: Record<string, number> = Object.fromEntries(candidates.map((p) => [p.id, 0]));
  for (let i = 0; i < n; i++) {
    const answers: Answers = {};
    // 선지 id 순서로 뽑는다(화면 순서를 섞어도 같은 seed면 같은 분포, 2026-12-04 선지 순서 섞기)
    for (const q of c.test.questions) answers[q.id] = sortedIds(q)[Math.floor(rand() * q.options.length)];
    const top = rankPeople(scoreTest(c.test, c.schools, answers), c.test, c.schools, candidates)[0].id;
    counts[top] += 1;
  }
  const rows = candidates
    .map((p) => ({ id: p.id, name: p.name, count: counts[p.id], share: counts[p.id] / n }))
    .sort((a, b) => b.count - a.count);
  return { n, rows, never: rows.filter((r) => r.count === 0) };
}
