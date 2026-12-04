/**
 * 배포 빌드 직전에 D1에서 최근 14일 질문별 열람 합계를 읽어 .question-views.json으로 둔다(사용자 결정 2026-12-04: 홈 질문은 조회수 순).
 * CI deploy·매일 예약 배포(daily-order.yml)가 부른다. CLOUDFLARE_API_TOKEN이 있어야 원격 D1을 읽을 수 있다.
 * 읽기에 실패하면 경고만 찍고 파일을 지운다 → 빌드는 고정 무작위 순서로(배포는 멈추지 않는다).
 *
 * 저장 형태는 daily_count의 name = 'q:<질문 id>'(날짜·질문별 숫자만, 누가 열었는지는 없음).
 */
import { execFileSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { QUESTION_VIEW_DAYS } from "../src/lib/content/question-order";
import { QUESTION_VIEWS_FILE } from "../src/lib/content/question-views";

const file = join(__dirname, "..", QUESTION_VIEWS_FILE);
const sql =
  "SELECT substr(name, 3) AS id, SUM(n) AS n FROM daily_count " +
  `WHERE name LIKE 'q:%' AND day >= date('now', '+9 hours', '-${QUESTION_VIEW_DAYS - 1} days') GROUP BY name`;

try {
  const out = execFileSync("npx", ["--yes", "wrangler@4", "d1", "execute", "philosophy-empathy", "--remote", "--json", "--command", sql], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
  const rows = (JSON.parse(out) as { results?: { id: string; n: number }[] }[])[0]?.results ?? [];
  const views = Object.fromEntries(rows.map((r) => [r.id, Number(r.n) || 0]));
  writeFileSync(file, JSON.stringify({ days: QUESTION_VIEW_DAYS, fetchedAt: new Date().toISOString(), views }, null, 2) + "\n");
  const total = rows.reduce((n, r) => n + (Number(r.n) || 0), 0);
  console.log(`질문별 열람 ${rows.length}개 · 합계 ${total} → ${QUESTION_VIEWS_FILE}`);
} catch (e) {
  rmSync(file, { force: true });
  console.warn(`::warning title=질문 열람 수 읽기 실패::고정 무작위 순서로 빌드합니다. ${(e as Error).message.split("\n")[0]}`);
}
