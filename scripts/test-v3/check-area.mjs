// 테스트 v3 영역 파일 점검: node scripts/test-v3/check-area.mjs content/test-v3/relation.json
// 점수 합 2, 계열 등장 수(최소 3), 계열별 최대 점수, 글자 수, echo가 approved 카드인지, relatedQuestion 존재.
import { readFileSync, existsSync } from "node:fs";

const file = process.argv[2] ?? "content/test-v3/relation.json";
const area = JSON.parse(readFileSync(file, "utf8"));
const schools = JSON.parse(readFileSync("content/schools.json", "utf8"));
const topics = JSON.parse(readFileSync("content/topics.json", "utf8"));
const questionIds = new Set(topics.flatMap((t) => t.questions.map((q) => q.id)));
const schoolIds = schools.map((s) => s.id);

const MAX_TEXT = 40;
const errors = [];
const warnings = [];
const appear = Object.fromEntries(schoolIds.map((s) => [s, 0]));
const points = Object.fromEntries(schoolIds.map((s) => [s, 0]));
const max = Object.fromEntries(schoolIds.map((s) => [s, 0]));

for (const q of area.questions) {
  if (!questionIds.has(q.relatedQuestion))
    errors.push(`${q.id}: 없는 쟁점 ${q.relatedQuestion}`);
  if (q.options.length !== 4) errors.push(`${q.id}: 선지 ${q.options.length}개 (4개여야 함)`);
  const qMax = Object.fromEntries(schoolIds.map((s) => [s, 0]));
  for (const o of q.options) {
    if (!o.id.startsWith(q.id)) errors.push(`${o.id}: 문항 id와 맞지 않음`);
    const total = Object.values(o.scores).reduce((a, b) => a + b, 0);
    if (total !== 2) errors.push(`${o.id}: 점수 합 ${total} (2여야 함)`);
    for (const [s, v] of Object.entries(o.scores)) {
      if (!schoolIds.includes(s)) errors.push(`${o.id}: 없는 계열 ${s}`);
      appear[s]++;
      points[s] += v;
      qMax[s] = Math.max(qMax[s], v);
    }
    const len = [...o.text].length;
    if (len > MAX_TEXT) errors.push(`${o.id}: ${len}자 (${MAX_TEXT}자 이내)`);
    if (!o.reason) errors.push(`${o.id}: reason 없음`);
    if (o.echo) {
      const path = `content/cards/${o.echo}.json`;
      if (!existsSync(path)) errors.push(`${o.id}: 없는 카드 ${o.echo}`);
      else if (JSON.parse(readFileSync(path, "utf8")).status !== "approved")
        errors.push(`${o.id}: approved 아닌 카드 ${o.echo}`);
    }
  }
  const lens = q.options.map((o) => [...o.text].length);
  if (Math.max(...lens) - Math.min(...lens) > 12)
    warnings.push(`${q.id}: 선지 길이 차 ${Math.min(...lens)}~${Math.max(...lens)}자`);
  for (const s of schoolIds) max[s] += qMax[s];
}

for (const s of schoolIds) if (appear[s] < 3) errors.push(`계열 ${s}: ${appear[s]}선지 (최소 3)`);

console.log("계열 | 등장 선지 | 총점 | 최대 점수");
for (const s of schoolIds) console.log(`${s} | ${appear[s]} | ${points[s]} | ${max[s]}`);
const mean = schoolIds.reduce((a, s) => a + max[s], 0) / schoolIds.length;
console.log(`최대 점수 평균 ${mean.toFixed(2)}, ±15% = ${Math.floor(mean * 0.85)}~${Math.ceil(mean * 1.15)}`);
for (const s of schoolIds)
  if (max[s] < Math.floor(mean * 0.85) || max[s] > Math.ceil(mean * 1.15))
    warnings.push(`계열 ${s}: 최대 ${max[s]}점이 ±15% 밖`);
for (const w of warnings) console.log(`경고: ${w}`);
for (const e of errors) console.log(`오류: ${e}`);
console.log(errors.length ? `실패 ${errors.length}건` : "통과");
process.exit(errors.length ? 1 : 0);
