import { getContent, publishedCards, publishedCrisis, publishedPractices, publishedThinker, visibleTopics } from "./data";
import type { Content, Crisis, Philosopher, Practice, School, Thinker } from "./schema";

/** 이 철학자가 답한 질문 한 줄(공개 카드가 있는 질문만). */
export type Appearance = { topic: string; question: string; title: string; axis: string; card: { id: string; hook: string | null } | null };

/**
 * 철학자 한 명의 페이지 내용(/data/p/<id>.json, 빌드 때 내보냄). 철학자 페이지와 결과 화면의 철학자 팝업(12/7 사용자 결정)이
 * 같은 PhilosopherBody로 그린다. 결과 HTML에 24명 내용을 미리 싣지 않으려고, 팝업은 열 때 이 JSON을 받는다.
 */
export type PhilosopherPayload = {
  philosopher: Philosopher;
  school: School | null;
  thinker: Thinker | null;
  crisis: Crisis | null;
  practices: Practice[];
  appearances: Appearance[];
  /** 성향 테스트 문항 수(막대 설명 "N문항을 성향대로 답했을 때"). */
  questions: number;
};

export function philosopherPayload(content: Content, id: string, drafts?: boolean): PhilosopherPayload | null {
  const p = content.philosophers.find((x) => x.id === id);
  if (!p) return null;
  const cards = publishedCards(content, drafts);
  // 공개 카드가 없는 질문(배포 빌드)은 철학자 페이지에도 나오지 않는다.
  const appearances = visibleTopics(content, drafts).flatMap((topic) =>
    topic.questions.flatMap((q) =>
      q.axes
        .filter((a) => a.philosophers.includes(p.id))
        .map((axis) => {
          const card = cards.find((c) => c.question === q.id && c.philosopher === p.id);
          return { topic: topic.name, question: q.id, title: q.title, axis: axis.name, card: card ? { id: card.id, hook: card.hook } : null };
        }),
    ),
  );
  return {
    philosopher: p,
    school: content.schools.find((s) => s.id === p.school) ?? null,
    thinker: publishedThinker(content, p.id, drafts),
    crisis: publishedCrisis(content, p.id, drafts),
    practices: publishedPractices(content, p.id, drafts),
    appearances,
    questions: content.test.questions.length,
  };
}

export const philosopherPayloadIds = (content: Content = getContent()) => content.philosophers.map((p) => p.id);
