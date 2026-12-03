// npm run approve -- <카드id...> [thinker:<철학자id>...] [practices:<철학자>[/<항목>]] [ask:<철학자>[/<항목>]] [opposite:<철학자>] [crisis:<철학자>] [cheer:<철학자>]
//                     [--all-drafts] [--dry-run] [--skip-checks] [--force]
// 성장 콘텐츠(docs/content/growth-schema.md)는 practices·askYou는 항목마다, toOpposite(opposite)·crisis는 따로 승인한다.
// GROWTH_EXAMPLES=1(예시 데이터)로는 --dry-run만 된다(예시 파일은 고치지 않는다).
// 사용자가 검수를 통과시킨 카드(와 철학자 심화)를 approved로 바꾸고, 따라오는 일을 한 번에 한다.
//  1) status = approved, reviewedAt = 오늘(한국 시간)
//  2) content/pending-on-approve.json에 그 카드를 기다리던 변경(테스트 echo)을 적용하고 목록에서 지움
//  3) 새로 공개되는 질문이 있으면 npm run og → 새 질문 이미지만 남기고 나머지 og 이미지는 되돌림
//  4) npm run card-images -- <승인 카드>(승인 카드 이미지만 그림). og·card-images가 이미지 장부(manifest.json) 해시를 갱신한다
//  5) echo가 바뀌었으면 npm run simulate(결과 분포 재측정)
//  6) npm run check → 배포 빌드 → npm run check:built (--skip-checks면 생략)
// --dry-run: 무엇이 바뀌는지 표만 찍고 아무것도 쓰지 않는다.
// 안전장치: 시작할 때 public/og·public/card에 커밋 안 된 변경이 있으면 중단한다(--force로만 진행).
//   og 이미지를 되돌릴 때도 이번 실행이 새로 바꾼 파일만 되돌리고, 원래 바뀌어 있던 파일은 건드리지 않는다.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { loadContent } from "../src/lib/content/load";
import { applyApproval, formatPlan, pendingSchema, planApproval, todayKst, type Pending } from "./approve-lib";
import { OG_MANIFEST, readManifest } from "./image-manifest";

const PENDING = "content/pending-on-approve.json";
const args = process.argv.slice(2);
const dry = args.includes("--dry-run");
const skipChecks = args.includes("--skip-checks");
const force = args.includes("--force");
const IMAGE_DIRS = ["public/og", "public/card"];

const readJson = (f: string) => JSON.parse(readFileSync(f, "utf8"));
const writeJson = (f: string, v: unknown) => writeFileSync(f, JSON.stringify(v, null, 2) + "\n");
const run = (cmd: string, cmdArgs: string[]) => {
  console.log(`\n$ ${cmd} ${cmdArgs.join(" ")}`);
  execFileSync(cmd, cmdArgs, { stdio: "inherit" });
};

/** 커밋 안 된 변경이 있는 파일(추적 안 되는 새 파일 포함). */
const dirtyFiles = (dirs: string[]) =>
  execFileSync("git", ["status", "--porcelain", "--untracked-files=all", "--", ...dirs], { encoding: "utf8" })
    .split("\n")
    .filter(Boolean)
    .map((l) => l.slice(3));

const content = loadContent();
const pending: Pending = existsSync(PENDING) ? pendingSchema.parse(readJson(PENDING)) : {};
if (!args.some((a) => !a.startsWith("--") || a === "--all-drafts")) {
  console.error("승인할 카드 id(또는 thinker:<id>, practices:/ask:/opposite:/crisis:/cheer:<철학자>, --all-drafts)를 주세요. 예: npm run approve -- work-quit-marx --dry-run");
  process.exit(1);
}
const plan = planApproval(content, args, pending);
const date = todayKst();
console.log(formatPlan(plan, date));
if (plan.errors.length) process.exit(1);
const dirtyBefore = new Set(dirtyFiles(IMAGE_DIRS));
if (dirtyBefore.size) {
  const list = [...dirtyBefore].map((f) => `  - ${f}`).join("\n");
  if (dry) console.log(`\n주의: 이미지 폴더에 커밋 안 된 변경 ${dirtyBefore.size}개(실제 실행은 --force 없이는 멈춤)\n${list}`);
  else if (!force) {
    console.error(`\n중단: public/og·public/card에 커밋 안 된 변경이 있습니다. 커밋하거나 되돌린 뒤 다시 실행하세요(그대로 진행하려면 --force).\n${list}`);
    process.exit(1);
  }
}
if (dry) {
  console.log("\n(--dry-run: 아무것도 바꾸지 않았습니다)");
  process.exit(0);
}
if (process.env.GROWTH_EXAMPLES === "1") {
  console.error("GROWTH_EXAMPLES=1(예시 데이터)로는 --dry-run만 할 수 있습니다.");
  process.exit(1);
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
// 성장 콘텐츠: 파일 단위로 applyApproval 결과의 해당 파일을 그대로 쓴다
for (const thinker of new Set(plan.growth.filter((g) => g.kind === "practice").map((g) => g.thinker)))
  writeJson(`content/practices/${thinker}.json`, next.practices.find((f) => f.thinker === thinker));
for (const thinker of new Set(plan.growth.filter((g) => g.kind === "ask" || g.kind === "opposite").map((g) => g.thinker)))
  writeJson(`content/ask/${thinker}.json`, next.asks.find((f) => f.thinker === thinker));
for (const thinker of new Set(plan.growth.filter((g) => g.kind === "crisis").map((g) => g.thinker)))
  writeJson(`content/crisis/${thinker}.json`, next.crises.find((f) => f.thinker === thinker));
// 응원 문장(파일 하나)
if (plan.cheers.length) writeJson("content/cheer.json", next.cheers);
// 2) 테스트 echo + 대기 목록 정리
const applied = plan.echo.filter((e) => !e.skipped);
if (applied.length) writeJson("content/test.json", next.test);
if (existsSync(PENDING)) {
  const rest = Object.fromEntries(Object.entries(pending).filter(([card]) => !plan.cards.includes(card)));
  writeJson(PENDING, rest);
}
// 3) 새로 공개되는 질문의 OG 이미지. 그 밖의 og 이미지는 바뀌지 않아야 하므로, 이번 실행이 바꾼 것만 되돌린다
//    (새 질문 이미지와 시작 전부터 바뀌어 있던 파일은 그대로 둔다).
if (plan.newQuestions.length) {
  const ogBefore = readManifest(OG_MANIFEST);
  run("npm", ["run", "og"]);
  // 남길 것: 장부 해시가 바뀐(=내용이 바뀐) 이미지, 새 질문 이미지, 장부 자체
  const ogAfter = readManifest(OG_MANIFEST);
  const keep = new Set([
    OG_MANIFEST,
    ...plan.newQuestions.map((q) => `public/og/q/${q}.jpg`),
    ...Object.keys(ogAfter).filter((k) => ogBefore[k] !== ogAfter[k]).map((k) => `public/og/${k}.jpg`),
  ]);
  const revert = execFileSync("git", ["diff", "--name-only", "--", "public/og"], { encoding: "utf8" })
    .split("\n")
    .filter((f) => f && !keep.has(f) && !dirtyBefore.has(f));
  if (revert.length) run("git", ["checkout", "--", ...revert]);
}
// 4) 승인 카드의 '원문 한 장' 이미지
if (plan.cards.length) run("npm", ["run", "card-images", "--", ...plan.cards]);
// 5) echo가 바뀌면 결과 분포 다시 보기
if (applied.length) run("npm", ["run", "simulate"]);
// 6) 검사
if (!skipChecks) {
  // 예전 빌드 결과(out/)가 남아 있으면 npm run check 안의 빌드 결과 검사가 옛 out/을 보고 실패하므로 지운다.
  rmSync("out", { recursive: true, force: true });
  run("npm", ["run", "check"]);
  run("npm", ["run", "build"]);
  run("npm", ["run", "check:built"]);
}
console.log(`\n승인 완료: 카드 ${plan.cards.length}장, 심화 ${plan.thinkers.length}명, 성장 콘텐츠 ${plan.growth.length}개, 응원 문장 ${plan.cheers.length}개, echo ${applied.length}개. 커밋·PR은 직접.`);
