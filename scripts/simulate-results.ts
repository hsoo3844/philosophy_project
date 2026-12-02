import { loadContent } from "../src/lib/content/load";
import { simulateDistribution } from "../src/lib/scoring/distribution";

// npm run simulate — 무작위 답 2만 개로 '가장 닮은 철학자' 분포를 본다.
const n = Number(process.argv[2] ?? 20000);
const { rows, never } = simulateDistribution(loadContent(), n);
const top = rows.filter((r) => r.count > 0);
console.log(`무작위 답 ${n}개 → 결과로 나온 철학자 ${top.length}/${rows.length}명\n`);
for (const r of top) {
  const pct = (r.share * 100).toFixed(1).padStart(5);
  console.log(`${pct}%  ${"█".repeat(Math.round(r.share * 200))} ${r.name}`);
}
if (never.length) console.log(`\n한 번도 안 나온 사람(${never.length}명): ${never.map((r) => r.name).join(", ")}`);
