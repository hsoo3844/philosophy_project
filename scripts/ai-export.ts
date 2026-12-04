import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { findQuestion, visibleQuestionIds } from "../src/lib/content/data";
import { loadContent } from "../src/lib/content/load";

/**
 * npm run ai:export — AI 서버(친구가 만드는 모델)의 학습·검색용 자료를 out-ai/에 JSONL로 내보낸다(저장소에는 커밋하지 않음).
 * 검수 통과(approved) 내용만 담는다. 형식·쓰는 규칙은 docs/ai/integration.md 5장.
 * 보호 저작물(copyright "protected": 사르트르·푸코 등)은 protected: true로 표시한다(발췌를 학습·재생산하지 말 것).
 */
const OUT = "out-ai";
const c = loadContent();
const cards = c.cards.filter((k) => k.status === "approved");
const visibleQ = visibleQuestionIds(c, false);
const people = new Map(c.philosophers.map((p) => [p.id, p]));
const topicOf = new Map(c.topics.flatMap((t) => t.questions.map((q) => [q.id, t] as const)));

const rows: Record<string, unknown[]> = {
  cards: cards.flatMap((k) => {
    const p = people.get(k.philosopher);
    const found = findQuestion(c, k.question);
    if (!p || !found) return [];
    const axis = found.question.axes.find((a) => a.id === k.axis);
    return [
      {
        id: k.id,
        philosopher: p.id,
        philosopherName: p.name,
        school: p.school,
        question: found.question.id,
        questionTitle: found.question.title,
        axis: k.axis,
        axisName: axis?.name ?? null,
        hook: k.hook,
        quoteType: k.quoteType,
        excerpt: k.excerpt,
        source: k.source,
        background: k.background,
        explanation: k.explanation,
        limits: k.limits,
        tags: k.tags,
        copyright: k.copyright,
        protected: k.copyright !== "expired",
        reviewedAt: k.reviewedAt,
      },
    ];
  }),
  philosophers: c.philosophers.map((p) => ({
    id: p.id,
    name: p.name,
    years: p.years,
    school: p.school,
    intro: p.intro,
    profile: p.profile,
    profileNote: p.profileNote,
    ideas: p.ideas,
    copyright: p.copyright,
    protected: p.copyright !== "expired",
    hasCards: cards.some((k) => k.philosopher === p.id),
  })),
  questions: c.topics.flatMap((t) =>
    t.questions
      .filter((q) => visibleQ.has(q.id))
      .map((q) => ({ id: q.id, topic: t.id, topicName: topicOf.get(q.id)?.name, title: q.title, divide: q.divide, axes: q.axes })),
  ),
  schools: c.schools,
  growth: [
    ...c.practices.flatMap((g) => g.items.filter((x) => x.status === "approved").map((x) => ({ kind: "practice", philosopher: g.thinker, ...x }))),
    ...c.asks.flatMap((g) => [
      ...g.askYou.filter((x) => x.status === "approved").map((x) => ({ kind: "ask", philosopher: g.thinker, ...x })),
      ...(g.toOpposite?.status === "approved" ? [{ kind: "toOpposite", philosopher: g.thinker, ...g.toOpposite }] : []),
    ]),
    ...c.crises.filter((x) => x.status === "approved").map((x) => ({ kind: "crisis-story", philosopher: x.thinker, ...x })),
    ...(c.cheers ?? []).filter((x) => x.status === "approved").map((x) => ({ kind: "cheer", philosopher: x.thinker, ...x })),
  ],
};

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const [name, list] of Object.entries(rows)) {
  writeFileSync(`${OUT}/${name}.jsonl`, list.map((x) => JSON.stringify(x)).join("\n") + "\n");
}
const generatedAt = new Date().toISOString();
const manifest = {
  version: `${generatedAt.slice(0, 10)}+${cards.length}cards`,
  generatedAt,
  counts: Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, v.length])),
  rules: [
    "검수 통과(approved) 내용만 담았다",
    "답은 3인칭으로, 근거 카드 id(cards.jsonl의 id)를 citations로 밝힌다",
    "원문 인용은 카드 excerpt.ko 그대로만, 새 인용을 짓지 않는다",
    "protected: true(보호 저작물)는 발췌를 학습·재생산하지 말고 근거 표시용으로만 쓴다",
    "명세: docs/ai/integration.md",
  ],
};
writeFileSync(`${OUT}/manifest.json`, JSON.stringify(manifest, null, 2) + "\n");
console.log(`AI 자료 → ${OUT}/ (${Object.entries(manifest.counts).map(([k, v]) => `${k} ${v}`).join(", ")})`);
