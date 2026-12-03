// npm run approve -- <카드id...> [thinker:<철학자id>...] [--all-drafts] [--dry-run] [--skip-checks]
// 사용자가 검수를 통과시킨 카드(와 철학자 심화)를 approved로 바꾸고, 따라오는 일을 한 번에 한다.
//  1) status = approved, reviewedAt = 오늘(한국 시간)
//  2) content/pending-on-approve.json에 그 카드를 기다리던 변경(테스트 echo)을 적용하고 목록에서 지움
//  3) 새로 공개되는 질문이 있으면 npm run og → 새 질문 이미지만 남기고 나머지 og 이미지는 되돌림
//  4) npm run card-images -- <승인 카드>(승인 카드 이미지만 그림)
//  5) echo가 바뀌었으면 npm run simulate(결과 분포 재측정)
//  6) npm run check → 배포 빌드 → npm run check:built (--skip-checks면 생략)
// --dry-run: 무엇이 바뀌는지 표만 찍고 아무것도 쓰지 않는다.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { loadContent } from "../src/lib/content/load";
import { applyApproval, formatPlan, pendingSchema, planApproval, todayKst, type Pending } from "./approve-lib";

const PENDING = "content/pending-on-approve.json";
const args = process.argv.slice(2);
const dry = args.includes("--dry-run");
const skipChecks = args.includes("--skip-checks");

const readJson = (f: string) => JSON.parse(readFileSync(f, "utf8"));
const writeJson = (f: string, v: unknown) => writeFileSync(f, JSON.stringify(v, null, 2) + "\n");
const run = (cmd: string, cmdArgs: string[]) => {
  console.log(`\n$ ${cmd} ${cmdArgs.join(" ")}`);
  execFileSync(cmd, cmdArgs, { stdio: "inherit" });
};

const content = loadContent();
const pending: Pending = existsSync(PENDING) ? pendingSchema.parse(readJson(PENDING)) : {};
if (!args.some((a) => !a.startsWith("--") || a === "--all-drafts")) {
  console.error("승인할 카드 id(또는 thinker:<id>, --all-drafts)를 주세요. 예: npm run approve -- work-quit-marx --dry-run");
  process.exit(1);
}
const plan = planApproval(content, args, pending);
const date = todayKst();
console.log(formatPlan(plan, date));
if (plan.errors.length) process.exit(1);
if (dry) {
  console.log("\n(--dry-run: 아무것도 바꾸지 않았습니다)");
  process.exit(0);
}

// 1) 카드·심화 파일
const next = applyApproval(content, plan, date);
for (const id of plan.cards) {
  const f = `content/cards/${id}.json`;
  writeJson(f, { ...readJson(f), status: "approved", reviewedAt: date });
}
for (const id of plan.thinkers) {
  const f = `content/thinkers/${id}.json`;
  writeJson(f, { ...readJson(f), status: "approved", reviewedAt: date });
}
// 2) 테스트 echo + 대기 목록 정리
const applied = plan.echo.filter((e) => !e.skipped);
if (applied.length) writeJson("content/test.json", next.test);
if (existsSync(PENDING)) {
  const rest = Object.fromEntries(Object.entries(pending).filter(([card]) => !plan.cards.includes(card)));
  writeJson(PENDING, rest);
}
// 3) 새로 공개되는 질문의 OG 이미지(그 밖의 og 이미지는 바뀌지 않아야 하므로 되돌린다; 새 파일은 남는다)
if (plan.newQuestions.length) {
  run("npm", ["run", "og"]);
  run("git", ["checkout", "--", "public/og"]);
}
// 4) 승인 카드의 '원문 한 장' 이미지
if (plan.cards.length) run("npm", ["run", "card-images", "--", ...plan.cards]);
// 5) echo가 바뀌면 결과 분포 다시 보기
if (applied.length) run("npm", ["run", "simulate"]);
// 6) 검사
if (!skipChecks) {
  run("npm", ["run", "check"]);
  run("npm", ["run", "build"]);
  run("npm", ["run", "check:built"]);
}
console.log(`\n승인 완료: 카드 ${plan.cards.length}장, 심화 ${plan.thinkers.length}명, echo ${applied.length}개. 커밋·PR은 직접.`);
