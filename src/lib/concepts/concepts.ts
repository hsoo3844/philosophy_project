import { publishedCards, showDrafts } from "@/lib/content/data";
import { CONCEPT_LIMITS, type Card, type Concept, type Content } from "@/lib/content/schema";
import { type ConceptView, findMark, overlaps } from "./marks";

/** 배포 빌드에 보일 개념 풀이: approved만(초안 미리보기·개발 서버에서는 초안도). */
export function shownConcepts(content: Content, drafts = showDrafts()): Concept[] {
  return (content.concepts ?? []).filter((c) => c.status === "approved" || drafts);
}

/**
 * 카드 id → 그 카드 본문에서 누를 수 있는 개념 풀이(카드마다 최대 CONCEPT_LIMITS.perCard개, 처음 나온 곳 한 군데씩).
 * 관련 카드는 그 개념을 다루는 다른 공개 카드(지금 카드 제외).
 */
export function cardConcepts(content: Content, cards: Card[], drafts = showDrafts()): Record<string, ConceptView[]> {
  const concepts = shownConcepts(content, drafts);
  if (concepts.length === 0) return {};
  const published = new Map(publishedCards(content, drafts).map((c) => [c.id, c]));
  const names = new Map(content.philosophers.map((p) => [p.id, p.name]));
  const out: Record<string, ConceptView[]> = {};
  for (const card of cards) {
    const views: ConceptView[] = [];
    for (const c of concepts) {
      if (views.length >= CONCEPT_LIMITS.perCard) break;
      if (!c.cards.includes(card.id)) continue;
      const mark = findMark(card, c.match);
      if (!mark || views.some((v) => overlaps(v.mark, mark))) continue;
      const related = [...new Set([...c.cards, ...c.related])]
        .filter((id) => id !== card.id)
        .flatMap((id) => {
          const r = published.get(id);
          return r ? [{ id, href: `/q/${r.question}/#${id}`, hook: r.hook, name: names.get(r.philosopher) ?? r.philosopher }] : [];
        });
      views.push({
        id: c.id,
        term: c.term,
        original: c.original,
        who: names.get(c.philosopher) ?? c.philosopher,
        philosopher: c.philosopher,
        ...(c.note ? { note: c.note } : {}),
        definition: c.definition,
        example: c.example,
        source: `${c.source.book}, ${c.source.location}`,
        draft: c.status !== "approved",
        mark,
        related,
      });
    }
    if (views.length) out[card.id] = views;
  }
  return out;
}
