import type { PersonRef } from "@/components/card/CardSurface";
import { cardConcepts } from "@/lib/concepts/concepts";
import type { ConceptView } from "@/lib/concepts/marks";
import { type CardCorrection, cardCorrections } from "./corrections";
import { loadCorrections } from "./corrections-data";
import { findQuestion, publishedCards, visibleTopics } from "./data";
import type { Card, Content, Question } from "./schema";

/**
 * 홈 팝업이 열 때 받아 오는 질문 하나의 내용(/data/q/<id>.json, 빌드 때 내보냄).
 * 홈 HTML에 질문 전부의 상세를 미리 담지 않으려고 나눴다(외부 감사 2026-12-03: 홈 DOM 3,908개·HTML 750KB).
 * 쟁점 페이지(/q/<id>/)와 같은 QuestionDetail로 그린다.
 */
/** corrections: 카드 id → 그 카드의 정정 기록(있는 카드만). */
export type QuestionPayload = { question: Question; cards: Card[]; people: PersonRef[]; corrections: Record<string, CardCorrection[]>;
  /** 카드 id → 그 카드 본문의 개념 풀이(있는 카드만). */
  concepts: Record<string, ConceptView[]>;
};

/** 목록에 보이는 질문(공개 카드가 있는 질문) id. 이 질문들만 JSON을 만든다. */
export function payloadQuestionIds(content: Content, drafts?: boolean): string[] {
  return visibleTopics(content, drafts).flatMap((t) => t.questions.map((q) => q.id));
}

export function questionPayload(content: Content, id: string, drafts?: boolean, corrections = loadCorrections()): QuestionPayload | null {
  const found = findQuestion(content, id);
  if (!found) return null;
  const { question } = found;
  const cards = publishedCards(content, drafts).filter((c) => c.question === id);
  const ids = new Set(question.axes.flatMap((a) => a.philosophers));
  const people = content.philosophers
    .filter((p) => ids.has(p.id))
    .map(({ id, name, years, school }) => ({ id, name, years, school }));
  return {
    question,
    cards,
    people,
    corrections: cardCorrections(corrections, cards.map((c) => c.id)),
    concepts: cardConcepts(content, cards, drafts),
  };
}
