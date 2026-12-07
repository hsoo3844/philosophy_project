import { publishedCards, showDrafts } from "@/lib/content/data";
import type { Content } from "@/lib/content/schema";
import { shownConcepts } from "./concepts";
import type { ConceptEntry } from "./entry";

export { conceptHref, type ConceptEntry } from "./entry";

/** 개념 사전 항목: 배포 빌드는 approved만, 가나다순. 공개 카드가 하나도 없는 개념은 뺀다(카드가 근거라서). */
export function conceptEntries(content: Content, drafts = showDrafts()): ConceptEntry[] {
  const published = new Map(publishedCards(content, drafts).map((c) => [c.id, c]));
  const names = new Map(content.philosophers.map((p) => [p.id, p.name]));
  const titles = new Map(content.topics.flatMap((t) => t.questions.map((q) => [q.id, q.title] as const)));
  return shownConcepts(content, drafts)
    .map((c) => ({
      id: c.id,
      term: c.term,
      original: c.original,
      philosopher: c.philosopher,
      who: names.get(c.philosopher) ?? c.philosopher,
      ...(c.note ? { note: c.note } : {}),
      definition: c.definition,
      example: c.example,
      source: `${c.source.book}, ${c.source.location}`,
      reviewedAt: c.reviewedAt,
      draft: c.status !== "approved",
      cards: [...new Set([...c.cards, ...c.related])].flatMap((id) => {
        const r = published.get(id);
        return r
          ? [{ id, href: `/q/${r.question}/#${id}`, hook: r.hook, name: names.get(r.philosopher) ?? r.philosopher, question: titles.get(r.question) ?? "" }]
          : [];
      }),
    }))
    .filter((e) => e.cards.length > 0)
    .sort((a, b) => a.term.localeCompare(b.term, "ko"));
}
