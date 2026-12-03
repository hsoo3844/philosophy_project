import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { loadContent } from "../src/lib/content/load";
import { askSchema, crisisSchema, practicesSchema, type Content } from "../src/lib/content/schema";
import { applyApproval, draftGrowth, pendingSchema, planApproval, todayKst, validatePending } from "./approve-lib";

const real = loadContent();
const approvedCard = real.cards.find((c) => c.status === "approved")!;

/** 실제 콘텐츠와 무관하게 시험하려고, 질문 하나의 카드를 모두 초안으로 만든 콘텐츠. */
function withDraftQuestion(): { content: Content; question: string; ids: string[] } {
  const question = approvedCard.question;
  const content = {
    ...real,
    cards: real.cards.map((c) => (c.question === question ? { ...c, status: "draft" as const, reviewedAt: null } : c)),
  };
  return { content, question, ids: content.cards.filter((c) => c.question === question).map((c) => c.id) };
}

describe("승인 계획", () => {
  it("모든 초안 카드가 승인되면 그 질문이 새로 공개된다", () => {
    const { content, question, ids } = withDraftQuestion();
    const plan = planApproval(content, ids);
    expect(plan.errors).toEqual([]);
    expect(plan.newQuestions).toEqual([question]);
    expect(plan.cards).toEqual([...ids].sort());
  });

  it("없는 카드·이미 승인된 카드는 오류", () => {
    const plan = planApproval(real, ["no-such-card", approvedCard.id]);
    expect(plan.errors).toEqual(["없는 카드: no-such-card", `이미 승인된 카드: ${approvedCard.id}`]);
  });

  it("--all-drafts는 초안 카드와 초안 심화를 모두 고른다", () => {
    const plan = planApproval(real, ["--all-drafts"]);
    expect(plan.cards).toEqual(real.cards.filter((c) => c.status !== "approved").map((c) => c.id).sort());
    expect(plan.thinkers).toEqual(real.thinkers.filter((t) => t.status !== "approved").map((t) => t.id).sort());
  });

  it("기다리던 echo 변경은 지금 값이 예상과 같을 때만 적용", () => {
    const { content, ids } = withDraftQuestion();
    const option = content.test.questions[0].options[0];
    const pending = {
      [ids[0]]: { note: "시험", echo: [{ option: option.id, from: option.echo, to: ids[0] }] },
      [ids[1] ?? ids[0]]: { note: "시험", echo: [{ option: option.id, from: "다른-카드", to: ids[0] }] },
    };
    const plan = planApproval(content, ids, pending);
    expect(plan.echo.filter((e) => !e.skipped)).toHaveLength(1);
    const next = applyApproval(content, plan, "2026-12-04");
    expect(next.test.questions[0].options[0].echo).toBe(ids[0]);
    expect(next.cards.filter((c) => ids.includes(c.id)).every((c) => c.status === "approved" && c.reviewedAt === "2026-12-04")).toBe(true);
    expect(content.cards.find((c) => c.id === ids[0])!.status).toBe("draft"); // 원본은 그대로
  });

  it("오늘 날짜는 한국 시간", () => {
    expect(todayKst(new Date("2026-12-03T16:30:00Z"))).toBe("2026-12-04");
    expect(todayKst(new Date("2026-12-03T14:30:00Z"))).toBe("2026-12-03");
  });
});

describe("content/pending-on-approve.json", () => {
  it("스키마에 맞고 가리키는 카드·선택지가 있다", () => {
    const pending = pendingSchema.parse(JSON.parse(readFileSync("content/pending-on-approve.json", "utf8")));
    expect(validatePending(real, pending)).toEqual([]);
  });
});

describe("성장 콘텐츠 승인(예시 데이터 content/_examples)", () => {
  const prev = process.env.GROWTH_EXAMPLES;
  process.env.GROWTH_EXAMPLES = "1";
  const loaded = loadContent();
  if (prev === undefined) delete process.env.GROWTH_EXAMPLES;
  else process.env.GROWTH_EXAMPLES = prev;
  // 같은 철학자의 실제 파일(content/practices 등)이 예시를 덮어쓰므로, 예시 데이터만 따로 읽어 실제 콘텐츠와 무관하게 시험한다.
  const exampleDir = path.join(process.cwd(), "content", "_examples");
  const examples = <T,>(kind: string, schema: { parse: (x: unknown) => T }): T[] =>
    readdirSync(path.join(exampleDir, kind))
      .filter((f) => f.endsWith(".json"))
      .sort()
      .map((f) => schema.parse(JSON.parse(readFileSync(path.join(exampleDir, kind, f), "utf8"))));
  const ex: Content = {
    ...loaded,
    practices: examples("practices", practicesSchema),
    asks: examples("ask", askSchema),
    crises: examples("crisis", crisisSchema),
  };

  it("--all-drafts는 초안 항목만 고른다(practices·askYou 항목, toOpposite, crisis 파일)", () => {
    const g = planApproval(ex, ["--all-drafts"]).growth;
    expect(g.length).toBeGreaterThan(0);
    expect(new Set(g)).toEqual(new Set(draftGrowth(ex)));
  });

  it("철학자 단위·철학자/항목·항목 id만으로 고를 수 있다", () => {
    const practice = ex.practices[0];
    const draft = practice.items.find((i) => i.status !== "approved")!;
    const byFile = planApproval(ex, [`practices:${practice.thinker}`]).growth;
    expect(byFile).toEqual([{ kind: "practice", thinker: practice.thinker, item: draft.id }]);
    expect(planApproval(ex, [`practices:${practice.thinker}/${draft.id}`]).growth).toEqual(byFile);
    expect(planApproval(ex, [`practices:${draft.id}`]).growth).toEqual(byFile);
  });

  it("이미 승인됐거나 없는 대상은 오류", () => {
    const who = ex.practices[0].thinker;
    const approvedItem = ex.practices[0].items.find((i) => i.status === "approved")!;
    // 실제 content/crisis·ask 파일이 같은 철학자의 예시를 덮어쓰면 '승인된 crisis'나 'toOpposite 없는 ask'가 사라질 수 있다.
    // 콘텐츠 상태에 기대지 않도록 그런 항목을 하나씩 만든 사본으로 검사한다.
    const exA = {
      ...ex,
      crises: ex.crises.map((c, i) => (i === 0 ? { ...c, status: "approved" as const, reviewedAt: "2026-12-03" } : c)),
      asks: ex.asks.map((a, i) => (i === 0 ? { ...a, toOpposite: undefined } : a)),
    };
    const approvedCrisis = exA.crises[0];
    const noOpposite = exA.asks[0];
    const plan = planApproval(exA, [`practices:${who}/${approvedItem.id}`, `crisis:${approvedCrisis.thinker}`, `opposite:${noOpposite.thinker}`, "ask:nope"]);
    expect(plan.errors).toEqual([
      `이미 승인된 항목: ${who}/${approvedItem.id}`,
      `이미 승인된 '흔들렸다': ${approvedCrisis.thinker}`,
      `없는 한마디(toOpposite): ${noOpposite.thinker}`,
      "없는 항목: ask:nope",
    ]);
  });

  it("승인하면 고른 항목만 approved + 오늘 날짜, 원래 승인된 항목의 날짜는 그대로", () => {
    const plan = planApproval(ex, ["--all-drafts"]);
    const next = applyApproval(ex, plan, "2026-12-04");
    expect(draftGrowth(next)).toEqual([]);
    const crisis = plan.growth.find((g) => g.kind === "crisis")!;
    expect(next.crises.find((c) => c.thinker === crisis.thinker)).toMatchObject({ status: "approved", reviewedAt: "2026-12-04" });
    const before = ex.practices[0].items.find((i) => i.status === "approved")!;
    expect(next.practices[0].items.find((i) => i.id === before.id)!.reviewedAt).toBe(before.reviewedAt);
  });
});

describe("응원 문장 승인(content/cheer.json)", () => {
  const ch = (thinker: string, status: "draft" | "approved") => ({
    thinker,
    text: "시험이라고 그는 봤어요.",
    basis: { work: "책", locus: "1장" },
    quoteType: "paraphrase" as const,
    status,
    reviewedAt: status === "approved" ? "2026-12-01" : null,
  });
  const [a, b] = real.philosophers.map((p) => p.id);
  const c: Content = { ...real, cheers: [ch(a, "draft"), ch(b, "approved")] };

  it("cheer:<id>와 --all-drafts가 초안 응원 문장을 고른다", () => {
    expect(planApproval(c, [`cheer:${a}`]).cheers).toEqual([a]);
    expect(planApproval(c, ["--all-drafts"]).cheers).toEqual([a]);
  });

  it("이미 승인됐거나 없는 응원 문장은 오류", () => {
    expect(planApproval(c, [`cheer:${b}`, "cheer:nobody"]).errors).toEqual([`이미 승인된 응원 문장: ${b}`, "없는 응원 문장: nobody"]);
  });

  it("승인하면 approved + 날짜, 다른 문장은 그대로", () => {
    const next = applyApproval(c, planApproval(c, ["--all-drafts"]), "2026-12-04");
    expect(next.cheers!.find((x) => x.thinker === a)).toMatchObject({ status: "approved", reviewedAt: "2026-12-04" });
    expect(next.cheers!.find((x) => x.thinker === b)!.reviewedAt).toBe("2026-12-01");
  });
});
