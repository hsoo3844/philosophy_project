import { readFileSync, writeFileSync } from "node:fs";

/**
 * 테스트 선지의 화면 순서를 한 번 섞어 고정한다(사용자 지시 2026-12-04: "선지 순서대로 경향성을 띠는 것 같아.
 * 사람마다 바꿀 필요는 없고 스태틱으로 한 번 돌려 놓으면 될 듯").
 *
 * - 바꾸는 것: content/test.json 각 문항 options 배열의 순서만. 선지 id·문장·점수·reason·echo는 그대로.
 * - 완전 무작위 대신 균형 섞기: 선지마다 '가장 높은 점수의 결'(동점이면 반씩)을 세어
 *   ① 결마다 1~4번 자리에 고르게 나오도록(자리별 개수와 평균의 차 제곱합이 가장 작게),
 *   ② 같은 결이 이웃 문항에서 같은 자리에 반복되지 않게(벌점),
 *   ③ 원래 순서(a,b,c,d)를 그대로 둔 문항이 없게(벌점) 고른다.
 * - 고정 시드로 여러 번 다시 시작하며 문항 하나씩 24가지 순서를 모두 따져 보는 국소 탐색. 같은 입력이면 늘 같은 결과.
 * - 입력은 선지 id 순서(원래 순서)로 되돌린 뒤 섞으므로, 다시 돌려도 같은 결과가 나온다.
 * - 짧은 결과 링크: 3판(#r=3)은 옛 순서표(src/lib/scoring/legacy-order-v3.ts)로 읽고, 새 링크는 4판(#r=4, 새 순서).
 *
 *   npx tsx scripts/shuffle-test-options.ts          → content/test.json을 고쳐 쓴다
 *   npx tsx scripts/shuffle-test-options.ts --dry    → 분포만 보여 준다
 *   npx tsx scripts/shuffle-test-options.ts --only t29 → 그 문항만 섞는다(나머지 문항은 지금 화면 순서 그대로 두고 같은 비용으로
 *     24가지 순서 중 가장 좋은 것. 2026-12-04 29번째 문항 추가 때: 이미 섞어 둔 28문항 순서·4판 링크를 바꾸지 않기 위해)
 */
type Option = { id: string; scores: Record<string, number> };
type Question = { id: string; options: Option[] };
const FILE = "content/test.json";
const SEED = 20261204;
const RESTARTS = 200;
const W_REPEAT = 4; // 이웃 문항 같은 결·같은 자리 벌점
const W_SAME = 6; // 원래 순서 그대로 벌점

const raw = readFileSync(FILE, "utf8");
const test = JSON.parse(raw) as { questions: Question[] };
const qs = test.questions;
const onlyAt = process.argv.indexOf("--only");
const ONLY = onlyAt >= 0 ? process.argv[onlyAt + 1] : null;
if (ONLY && !qs.some((q) => q.id === ONLY)) throw new Error(`없는 문항: ${ONLY}`);
/** 섞을 문항인가(--only면 그 문항만, 아니면 전부). */
const free = (q: Question) => !ONLY || q.id === ONLY;
for (const q of qs) if (free(q)) q.options.sort((a, b) => a.id.localeCompare(b.id)); // 원래 순서에서 출발(재현)

/** 선지의 결(최고 점수, 동점이면 나눠서). */
const weights = (o: Option) => {
  const m = Math.max(...Object.values(o.scores));
  const tops = Object.keys(o.scores).filter((k) => o.scores[k] === m);
  return new Map(tops.map((k) => [k, 1 / tops.length]));
};
const W = qs.map((q) => q.options.map(weights));
const schools = [...new Set(W.flatMap((ws) => ws.flatMap((w) => [...w.keys()])))].sort();

function perms(n: number): number[][] {
  if (n === 1) return [[0]];
  return perms(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)]));
}
const P = perms(4);
const ID = P.findIndex((p) => p.every((x, i) => x === i));

/** order[q] = P의 번호. 자리 pos에 원래 선지 P[order][pos]. */
function cost(order: number[]) {
  const tab = new Map(schools.map((s) => [s, [0, 0, 0, 0]]));
  const at: Map<string, number>[][] = [];
  order.forEach((pi, qi) => {
    const row: Map<string, number>[] = [];
    P[pi].forEach((oi, pos) => {
      const w = W[qi][oi];
      for (const [s, x] of w) tab.get(s)![pos] += x;
      row.push(w);
    });
    at.push(row);
  });
  let c = 0;
  for (const s of schools) {
    const r = tab.get(s)!;
    const mean = r.reduce((a, b) => a + b, 0) / 4;
    c += r.reduce((a, x) => a + (x - mean) ** 2, 0);
  }
  for (let qi = 1; qi < order.length; qi++)
    for (let pos = 0; pos < 4; pos++)
      for (const [s, x] of at[qi][pos]) c += W_REPEAT * x * (at[qi - 1][pos].get(s) ?? 0);
  c += W_SAME * order.filter((p, qi) => p === ID && free(qs[qi])).length;
  return { c, tab };
}

let seed = SEED >>> 0;
const rand = () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

let best = { order: qs.map(() => ID), c: Infinity };
if (ONLY) {
  // 나머지 문항은 지금 순서(ID)로 고정하고, 그 문항만 24가지를 모두 따져 본다(같으면 앞 순서).
  const qi = qs.findIndex((q) => q.id === ONLY);
  for (let pi = 0; pi < P.length; pi++) {
    const order = qs.map(() => ID);
    order[qi] = pi;
    const c = cost(order).c;
    if (c < best.c - 1e-9) best = { order, c };
  }
}
for (let r = 0; r < (ONLY ? 0 : RESTARTS); r++) {
  const order = qs.map(() => Math.floor(rand() * P.length));
  let cur = cost(order).c;
  for (let improved = true; improved; ) {
    improved = false;
    for (let qi = 0; qi < qs.length; qi++) {
      const keep = order[qi];
      let bi = keep;
      for (let pi = 0; pi < P.length; pi++) {
        order[qi] = pi;
        const c = cost(order).c;
        if (c < cur - 1e-9) {
          cur = c;
          bi = pi;
          improved = true;
        }
      }
      order[qi] = bi;
    }
  }
  if (cur < best.c - 1e-9) best = { order: [...order], c: cur };
}

const table = (order: number[]) => {
  const { tab } = cost(order);
  return ["| 결 | 1번 | 2번 | 3번 | 4번 |", "| --- | --- | --- | --- | --- |", ...schools.map((s) => `| ${s} | ${tab.get(s)!.map((x) => +x.toFixed(1)).join(" | ")} |`)].join("\n");
};
console.log("섞기 전(원래 순서)\n" + table(qs.map(() => ID)));
console.log(`\n섞은 뒤(비용 ${best.c.toFixed(2)})\n` + table(best.order));

if (!process.argv.includes("--dry")) {
  qs.forEach((q, qi) => (q.options = P[best.order[qi]].map((oi) => q.options[oi])));
  writeFileSync(FILE, JSON.stringify(test, null, 2) + "\n");
  console.log(`\n${FILE} 저장`);
}
