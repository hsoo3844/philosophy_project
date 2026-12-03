import { z } from "zod";
import { visibleQuestionIds } from "../src/lib/content/data";
import type { Content } from "../src/lib/content/schema";

/**
 * 카드 승인(npm run approve)의 순수한 부분: 무엇이 바뀌는지 계산하고, 바뀐 콘텐츠를 만든다.
 * 파일 쓰기·이미지·검사 실행은 scripts/approve.ts가 한다.
 */

/** 카드가 승인되면 함께 적용할 변경(content/pending-on-approve.json). 지금은 테스트 선택지의 echo만. */
export const pendingSchema = z.record(
  z.string(),
  z.strictObject({
    /** 왜 이 변경을 기다리는지(문서 근거). */
    note: z.string().min(1),
    echo: z
      .array(z.strictObject({ option: z.string(), from: z.string().nullable(), to: z.string() }))
      .min(1),
  }),
);
export type Pending = z.infer<typeof pendingSchema>;

export type EchoChange = { card: string; option: string; from: string | null; to: string; skipped?: string };

export type ApprovalPlan = {
  cards: string[];
  thinkers: string[];
  /** 이 승인으로 배포 사이트에 새로 나타나는 질문(질문 OG 이미지를 새로 그려야 함). */
  newQuestions: string[];
  echo: EchoChange[];
  /** 알 수 없거나 이미 승인된 id. */
  errors: string[];
};

/** 인자: 카드 id, `thinker:<철학자 id>`, `--all-drafts`(초안 카드·심화 전부). */
export function planApproval(content: Content, args: string[], pending: Pending = {}): ApprovalPlan {
  const errors: string[] = [];
  const all = args.includes("--all-drafts");
  const ids = args.filter((a) => !a.startsWith("--"));
  const cards = new Set<string>();
  const thinkers = new Set<string>();
  if (all) {
    for (const c of content.cards) if (c.status !== "approved") cards.add(c.id);
    for (const t of content.thinkers) if (t.status !== "approved") thinkers.add(t.id);
  }
  for (const id of ids) {
    if (id.startsWith("thinker:")) {
      const tid = id.slice("thinker:".length);
      const t = content.thinkers.find((x) => x.id === tid);
      if (!t) errors.push(`없는 심화: ${tid}`);
      else if (t.status === "approved") errors.push(`이미 승인된 심화: ${tid}`);
      else thinkers.add(tid);
      continue;
    }
    const c = content.cards.find((x) => x.id === id);
    if (!c) errors.push(`없는 카드: ${id}`);
    else if (c.status === "approved") errors.push(`이미 승인된 카드: ${id}`);
    else cards.add(id);
  }

  const before = visibleQuestionIds(content, false);
  const after = visibleQuestionIds(applyApproval(content, { cards: [...cards], thinkers: [] }, "2000-01-01"), false);
  const newQuestions = [...after].filter((q) => !before.has(q));

  const options = new Map(content.test.questions.flatMap((q) => q.options.map((o) => [o.id, o] as const)));
  const echo: EchoChange[] = [];
  for (const card of cards) {
    for (const e of pending[card]?.echo ?? []) {
      const o = options.get(e.option);
      const change: EchoChange = { card, ...e };
      if (!o) change.skipped = `없는 선택지 ${e.option}`;
      else if (o.echo !== e.from) change.skipped = `지금 echo가 ${o.echo ?? "없음"}(예상 ${e.from ?? "없음"})`;
      echo.push(change);
    }
  }
  return { cards: [...cards].sort(), thinkers: [...thinkers].sort(), newQuestions, echo, errors };
}

/** 승인을 반영한 새 콘텐츠(원본은 그대로). */
export function applyApproval(
  content: Content,
  plan: Pick<ApprovalPlan, "cards" | "thinkers"> & { echo?: EchoChange[] },
  date: string,
): Content {
  const cards = new Set(plan.cards);
  const thinkers = new Set(plan.thinkers);
  const echo = new Map((plan.echo ?? []).filter((e) => !e.skipped).map((e) => [e.option, e.to]));
  return {
    ...content,
    cards: content.cards.map((c) => (cards.has(c.id) ? { ...c, status: "approved", reviewedAt: date } : c)),
    thinkers: content.thinkers.map((t) => (thinkers.has(t.id) ? { ...t, status: "approved", reviewedAt: date } : t)),
    test: {
      ...content.test,
      questions: content.test.questions.map((q) => ({
        ...q,
        options: q.options.map((o) => (echo.has(o.id) ? { ...o, echo: echo.get(o.id)! } : o)),
      })),
    },
  };
}

/** 오늘 날짜(한국 시간, YYYY-MM-DD). */
export function todayKst(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(now);
}

/** pending-on-approve.json 검사: 기다리는 카드가 초안으로 있고, 선택지·대상 카드가 실제로 있는지. */
export function validatePending(content: Content, pending: Pending): string[] {
  const errors: string[] = [];
  const options = new Set(content.test.questions.flatMap((q) => q.options.map((o) => o.id)));
  const cardIds = new Set(content.cards.map((c) => c.id));
  for (const [card, p] of Object.entries(pending)) {
    const c = content.cards.find((x) => x.id === card);
    if (!c) errors.push(`승인 대기 변경: 없는 카드 ${card}`);
    else if (c.status === "approved") errors.push(`승인 대기 변경: ${card}는 이미 승인됨(적용 후 지워야 함)`);
    for (const e of p.echo) {
      if (!options.has(e.option)) errors.push(`승인 대기 변경 ${card}: 없는 선택지 ${e.option}`);
      if (!cardIds.has(e.to)) errors.push(`승인 대기 변경 ${card}: 없는 카드 ${e.to}`);
    }
  }
  return errors;
}

/** 표로 보여 주기(--dry-run과 실제 실행 모두). */
export function formatPlan(plan: ApprovalPlan, date: string) {
  const lines = [`승인 날짜(reviewedAt): ${date}`];
  lines.push(`카드 ${plan.cards.length}장: draft → approved`);
  for (const c of plan.cards) lines.push(`  - ${c}`);
  lines.push(`심화 ${plan.thinkers.length}명: draft → approved`);
  for (const t of plan.thinkers) lines.push(`  - ${t}`);
  lines.push(`새로 공개되는 질문 ${plan.newQuestions.length}개${plan.newQuestions.length ? " (질문 OG 이미지 새로 그림)" : ""}`);
  for (const q of plan.newQuestions) lines.push(`  - ${q}`);
  lines.push(`함께 적용할 테스트 echo 변경 ${plan.echo.filter((e) => !e.skipped).length}개`);
  for (const e of plan.echo)
    lines.push(`  - ${e.option}: ${e.from ?? "없음"} → ${e.to} (카드 ${e.card} 승인 시)${e.skipped ? ` — 건너뜀: ${e.skipped}` : ""}`);
  lines.push(`카드 이미지: 승인 카드 ${plan.cards.length}장만 그림(public/card/)`);
  if (plan.errors.length) lines.push(`오류: ${plan.errors.join(", ")}`);
  return lines.join("\n");
}
