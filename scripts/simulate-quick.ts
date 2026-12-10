import { resultCandidates } from "../src/lib/content/data";
import { loadContent } from "../src/lib/content/load";
import { endingOdds, quickResult } from "../src/lib/quick/flow";
import { loadQuickTest } from "../src/lib/quick/load";
import { leaning, selfSwipes, simulateQuick } from "../src/lib/quick/simulate";

// npm run simulate:quick — 1단계 테스트(스와이프 카드) 결과 분포.
// ① 무작위(카드마다 반반): 모든 길 2^15가지를 정확히 셈 ② 무작위 1만 명(확인용) ③ '그 사람처럼 답하기' 24명 ④ 한 결로 80% 기운 가상 응답 7유형 × 2천 명
const content = loadContent();
const quick = loadQuickTest();
const people = resultCandidates(content, false);
const names = new Map(people.map((p) => [p.id, p.name]));
const titles = new Map(quick.endings.map((e) => [e.id, e.title]));
const pct = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`;

const odds = endingOdds(quick, content.schools, people);
const rows = Object.entries(odds.endings).sort((a, b) => b[1] - a[1]);
const tier = (id: string) => id.split("-")[0];
console.log(`① 모든 길 ${odds.total}가지(무작위 기준 정확한 비율)`);
for (const t of ["mix", "lean", "deep", "h"]) {
  const sub = rows.filter(([id]) => tier(id) === t);
  const sum = sub.reduce((a, [, v]) => a + v, 0);
  console.log(`  ${t.padEnd(4)} ${sub.length}개 합 ${pct(sum)} · 결말당 ${pct(Math.min(...sub.map((r) => r[1])), 2)}~${pct(Math.max(...sub.map((r) => r[1])), 2)}`);
}
console.log(`  닿지 않는 결말: ${rows.filter((r) => r[1] === 0).map((r) => r[0]).join(", ") || "없음"}`);
console.log("\n결말별(많은 순)");
for (const [id, v] of rows) console.log(`${pct(v, 2).padStart(6)}  ${id.padEnd(28)} ${titles.get(id)}`);
console.log("\n닮은 철학자(모든 길)");
for (const [id, v] of Object.entries(odds.people).sort((a, b) => b[1] - a[1])) console.log(`${pct(v).padStart(6)}  ${names.get(id)}`);

const sim = simulateQuick(quick, content.schools, people, 10000);
const top = Object.entries(sim.endings).sort((a, b) => b[1] - a[1]);
console.log(`\n② 무작위 1만 명: 결말 ${top.filter((r) => r[1] > 0).length}/${top.length}개 등장, 최다 ${top[0][0]} ${pct(top[0][1] / sim.n)}, 철학자 ${Object.values(sim.people).filter((v) => v > 0).length}/${people.length}명, 최다 ${pct(Math.max(...Object.values(sim.people)) / sim.n)}`);

console.log("\n③ 그 사람처럼 답하기(24명)");
let self = 0;
for (const p of people) {
  const r = quickResult(quick, content.schools, people, selfSwipes(quick, p));
  if (r.top.id === p.id) self++;
  console.log(`  ${p.name.padEnd(12)} → ${names.get(r.top.id)} · ${r.ending.id} ${r.ending.title}`);
}
console.log(`  자기 일치 ${self}/${people.length}`);

console.log("\n④ 한 결로 80% 기운 가상 응답(유형마다 2천 명): 많이 나온 결말 3개");
for (const s of content.schools) {
  const r = simulateQuick(quick, content.schools, people, 2000, leaning(s.id), 7);
  const t3 = Object.entries(r.endings).sort((a, b) => b[1] - a[1]).slice(0, 3);
  console.log(`  ${s.name}: ${t3.map(([id, c]) => `${titles.get(id)}(${id}) ${pct(c / r.n)}`).join(" · ")}`);
}
