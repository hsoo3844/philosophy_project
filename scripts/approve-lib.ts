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

/**
 * 성장 콘텐츠의 승인 단위(docs/content/growth-schema.md): practices는 items[] 항목마다, ask는 askYou[] 항목마다와
 * toOpposite(opposite), crisis는 파일 전체. thinker = 파일 이름(철학자 id), item = 항목 id.
 */
export type GrowthTarget =
  | { kind: "practice"; thinker: string; item: string }
  | { kind: "ask"; thinker: string; item: string }
  | { kind: "opposite"; thinker: string }
  | { kind: "crisis"; thinker: string };

export const growthLabel = (t: GrowthTarget) =>
  t.kind === "practice"
    ? `오늘 해 볼 것 ${t.thinker}/${t.item}`
    : t.kind === "ask"
      ? `묻는 질문 ${t.thinker}/${t.item}`
      : t.kind === "opposite"
        ? `가장 먼 사람에게 한마디 ${t.thinker}`
        : `이 사람도 흔들렸다 ${t.thinker}`;
const growthKey = (t: GrowthTarget) => `${t.kind}:${t.thinker}${"item" in t ? `/${t.item}` : ""}`;

/** 지금 초안인 성장 콘텐츠 승인 단위 전부. */
export function draftGrowth(content: Content): GrowthTarget[] {
  return [
    ...content.practices.flatMap((f) =>
      f.items.filter((i) => i.status !== "approved").map((i) => ({ kind: "practice" as const, thinker: f.thinker, item: i.id })),
    ),
    ...content.asks.flatMap((f) => [
      ...f.askYou.filter((i) => i.status !== "approved").map((i) => ({ kind: "ask" as const, thinker: f.thinker, item: i.id })),
      ...(f.toOpposite && f.toOpposite.status !== "approved" ? [{ kind: "opposite" as const, thinker: f.thinker }] : []),
    ]),
    ...content.crises.filter((f) => f.status !== "approved").map((f) => ({ kind: "crisis" as const, thinker: f.thinker })),
  ];
}

/**
 * `practices:<철학자>`(그 파일의 초안 항목 전부) · `practices:<철학자>/<항목>` · `practices:<항목>`(항목 id가 하나뿐일 때),
 * `ask:…`(askYou 항목, 같은 규칙) · `opposite:<철학자>` · `crisis:<철학자>`.
 */
export function resolveGrowth(content: Content, arg: string): { targets: GrowthTarget[]; error?: string } {
  const [prefix, rest] = [arg.slice(0, arg.indexOf(":")), arg.slice(arg.indexOf(":") + 1)];
  const itemized = (kind: "practice" | "ask", files: { thinker: string; items: { id: string; status: string }[] }[]) => {
    const [who, item] = rest.includes("/") ? rest.split("/") : [rest, undefined];
    const file = files.find((f) => f.thinker === who);
    let picked: { thinker: string; item: { id: string; status: string } }[];
    if (file && item === undefined) {
      picked = file.items.filter((i) => i.status !== "approved").map((i) => ({ thinker: file.thinker, item: i }));
      if (!picked.length) return { targets: [], error: `${arg}: 초안 항목이 없음` };
    } else if (file && item !== undefined) {
      const i = file.items.find((x) => x.id === item);
      if (!i) return { targets: [], error: `없는 항목: ${arg}` };
      picked = [{ thinker: file.thinker, item: i }];
    } else {
      const found = files.flatMap((f) => f.items.filter((i) => i.id === rest).map((i) => ({ thinker: f.thinker, item: i })));
      if (found.length !== 1) return { targets: [], error: found.length ? `항목 id가 여러 파일에 있음: ${arg} (철학자/항목으로)` : `없는 항목: ${arg}` };
      picked = found;
    }
    const done = picked.filter((p) => p.item.status === "approved");
    if (done.length) return { targets: [], error: `이미 승인된 항목: ${done.map((p) => `${p.thinker}/${p.item.id}`).join(", ")}` };
    return { targets: picked.map((p) => ({ kind, thinker: p.thinker, item: p.item.id }) as GrowthTarget) };
  };
  if (prefix === "practices") return itemized("practice", content.practices.map((f) => ({ thinker: f.thinker, items: f.items })));
  if (prefix === "ask") return itemized("ask", content.asks.map((f) => ({ thinker: f.thinker, items: f.askYou })));
  if (prefix === "opposite") {
    const f = content.asks.find((x) => x.thinker === rest);
    if (!f?.toOpposite) return { targets: [], error: `없는 한마디(toOpposite): ${rest}` };
    if (f.toOpposite.status === "approved") return { targets: [], error: `이미 승인된 한마디: ${rest}` };
    return { targets: [{ kind: "opposite", thinker: rest }] };
  }
  if (prefix === "crisis") {
    const f = content.crises.find((x) => x.thinker === rest);
    if (!f) return { targets: [], error: `없는 '흔들렸다': ${rest}` };
    if (f.status === "approved") return { targets: [], error: `이미 승인된 '흔들렸다': ${rest}` };
    return { targets: [{ kind: "crisis", thinker: rest }] };
  }
  return { targets: [], error: `알 수 없는 대상: ${arg}` };
}

export type ApprovalPlan = {
  cards: string[];
  thinkers: string[];
  /** 성장 콘텐츠(오늘 해 볼 것·묻는 질문·한마디·흔들렸다) 승인 단위. */
  growth: GrowthTarget[];
  /** 철학자별 응원 한 문장(content/cheer.json) 승인 대상(철학자 id). */
  cheers: string[];
  /** 이 승인으로 배포 사이트에 새로 나타나는 질문(질문 OG 이미지를 새로 그려야 함). */
  newQuestions: string[];
  echo: EchoChange[];
  /** 알 수 없거나 이미 승인된 id. */
  errors: string[];
};

/** 인자: 카드 id, `thinker:<철학자 id>`, 성장 콘텐츠(resolveGrowth), `--all-drafts`(초안 카드·심화·성장 콘텐츠 전부). */
export function planApproval(content: Content, args: string[], pending: Pending = {}): ApprovalPlan {
  const errors: string[] = [];
  const all = args.includes("--all-drafts");
  const ids = args.filter((a) => !a.startsWith("--"));
  const cards = new Set<string>();
  const thinkers = new Set<string>();
  const growth = new Map<string, GrowthTarget>();
  const cheers = new Set<string>();
  if (all) {
    for (const ch of content.cheers ?? []) if (ch.status !== "approved") cheers.add(ch.thinker);
    for (const c of content.cards) if (c.status !== "approved") cards.add(c.id);
    for (const t of content.thinkers) if (t.status !== "approved") thinkers.add(t.id);
    for (const g of draftGrowth(content)) growth.set(growthKey(g), g);
  }
  for (const id of ids) {
    if (id.startsWith("cheer:")) {
      const who = id.slice("cheer:".length);
      const ch = content.cheers?.find((x) => x.thinker === who);
      if (!ch) errors.push(`없는 응원 문장: ${who}`);
      else if (ch.status === "approved") errors.push(`이미 승인된 응원 문장: ${who}`);
      else cheers.add(who);
      continue;
    }
    if (/^(practices|ask|opposite|crisis):/.test(id)) {
      const r = resolveGrowth(content, id);
      if (r.error) errors.push(r.error);
      for (const g of r.targets) growth.set(growthKey(g), g);
      continue;
    }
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
  return {
    cards: [...cards].sort(),
    thinkers: [...thinkers].sort(),
    growth: [...growth.values()].sort((a, b) => growthKey(a).localeCompare(growthKey(b))),
    cheers: [...cheers].sort(),
    newQuestions,
    echo,
    errors,
  };
}

/** 승인을 반영한 새 콘텐츠(원본은 그대로). */
export function applyApproval(
  content: Content,
  plan: Pick<ApprovalPlan, "cards" | "thinkers"> & { echo?: EchoChange[]; growth?: GrowthTarget[]; cheers?: string[] },
  date: string,
): Content {
  const ok = { status: "approved" as const, reviewedAt: date };
  const g = new Set((plan.growth ?? []).map(growthKey));
  const has = (t: GrowthTarget) => g.has(growthKey(t));
  const cards = new Set(plan.cards);
  const thinkers = new Set(plan.thinkers);
  const echo = new Map((plan.echo ?? []).filter((e) => !e.skipped).map((e) => [e.option, e.to]));
  return {
    ...content,
    cards: content.cards.map((c) => (cards.has(c.id) ? { ...c, status: "approved", reviewedAt: date } : c)),
    thinkers: content.thinkers.map((t) => (thinkers.has(t.id) ? { ...t, status: "approved", reviewedAt: date } : t)),
    practices: content.practices.map((f) => ({
      ...f,
      items: f.items.map((i) => (has({ kind: "practice", thinker: f.thinker, item: i.id }) ? { ...i, ...ok } : i)),
    })),
    asks: content.asks.map((f) => ({
      ...f,
      askYou: f.askYou.map((i) => (has({ kind: "ask", thinker: f.thinker, item: i.id }) ? { ...i, ...ok } : i)),
      ...(f.toOpposite ? { toOpposite: has({ kind: "opposite", thinker: f.thinker }) ? { ...f.toOpposite, ...ok } : f.toOpposite } : {}),
    })),
    crises: content.crises.map((f) => (has({ kind: "crisis", thinker: f.thinker }) ? { ...f, ...ok } : f)),
    ...(content.cheers ? { cheers: content.cheers.map((ch) => ((plan.cheers ?? []).includes(ch.thinker) ? { ...ch, ...ok } : ch)) } : {}),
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
  lines.push(`성장 콘텐츠 ${plan.growth.length}개: draft → approved`);
  for (const g of plan.growth) lines.push(`  - ${growthLabel(g)}`);
  lines.push(`응원 문장 ${plan.cheers.length}개: draft → approved`);
  for (const ch of plan.cheers) lines.push(`  - ${ch}`);
  lines.push(`새로 공개되는 질문 ${plan.newQuestions.length}개${plan.newQuestions.length ? " (질문 OG 이미지 새로 그림)" : ""}`);
  for (const q of plan.newQuestions) lines.push(`  - ${q}`);
  lines.push(`함께 적용할 테스트 echo 변경 ${plan.echo.filter((e) => !e.skipped).length}개`);
  for (const e of plan.echo)
    lines.push(`  - ${e.option}: ${e.from ?? "없음"} → ${e.to} (카드 ${e.card} 승인 시)${e.skipped ? ` — 건너뜀: ${e.skipped}` : ""}`);
  lines.push(`카드 이미지: 승인 카드 ${plan.cards.length}장만 그림(public/card/)`);
  if (plan.errors.length) lines.push(`오류: ${plan.errors.join(", ")}`);
  return lines.join("\n");
}
