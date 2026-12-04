/**
 * 홈 질문의 고정 무작위 순서(src/lib/content/seed-order.json)를 만든다(사용자 결정 2026-12-04: "처음엔 랜덤(한 번만)으로 정해 놓고").
 *
 *   npm run seed-order          # 파일이 없으면 전체를 한 번 섞어 만들고, 있으면 새 질문만 뒤에 붙인다(앞 순서는 그대로)
 *
 * 시드가 고정이라 다시 돌려도 같은 결과다. 이미 정한 순서를 바꾸지 않으므로 '한 번만' 섞인다.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { seededShuffle } from "../src/lib/content/question-order";

const SEED = 20261204;
const root = join(__dirname, "..");
const file = join(root, "src/lib/content/seed-order.json");
const topics = JSON.parse(readFileSync(join(root, "content/topics.json"), "utf8")) as { questions: { id: string }[] }[];
const ids = topics.flatMap((t) => t.questions.map((q) => q.id));

const current: string[] = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
const known = new Set(current);
const added = ids.filter((id) => !known.has(id));
const next = [...current, ...seededShuffle(added, SEED + current.length)];
writeFileSync(file, JSON.stringify(next, null, 2) + "\n");
console.log(added.length ? `새 질문 ${added.length}개를 뒤에 붙임: ${added.join(", ")}` : "바뀐 것 없음");
console.log(`앞 5개: ${next.slice(0, 5).join(", ")}`);
