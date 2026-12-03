import { cache } from "react";
import { loadContent } from "./load";
import type { Card, Content } from "./schema";

/** 빌드 중 콘텐츠를 한 번만 읽는다. */
export const getContent = cache(() => loadContent());

/**
 * 초안 카드를 보여줄지. 개발 서버(`npm run dev`)와 미리보기 빌드(`SHOW_DRAFTS=1`)에서만 보인다.
 * 배포 빌드에는 검수 통과(approved) 카드만 들어간다.
 */
export function showDrafts(env: NodeJS.ProcessEnv = process.env) {
  return env.SHOW_DRAFTS === "1" || env.NODE_ENV === "development";
}

export function publishedCards(content: Content, drafts = showDrafts()): Card[] {
  return content.cards.filter((card) => card.status === "approved" || drafts);
}

/**
 * 테스트 결과 후보: 공개 카드가 한 장 이상인 철학자(외부 감사 2차 12/3, 메인 결정).
 * 근거 카드가 없는 사람이 결과로 나오면 "왜 이 사람?"을 카드로 보여 줄 수 없어서다(설명 가능성).
 * 카드가 승인되면 자동으로 후보에 돌아온다. 초안 미리보기(SHOW_DRAFTS)에서는 초안 카드도 세므로 사실상 전원.
 */
export function resultCandidates(content: Content, drafts = showDrafts()) {
  const withCards = new Set(publishedCards(content, drafts).map((c) => c.philosopher));
  return content.philosophers.filter((p) => withCards.has(p.id));
}

/** 철학자 페이지 심화: approved만(초안 미리보기에서는 초안도). */
export function publishedThinker(content: Content, id: string, drafts = showDrafts()) {
  const t = content.thinkers.find((x) => x.id === id);
  return t && (t.status === "approved" || drafts) ? t : null;
}

/**
 * 목록(홈·카테고리·탭·사이트맵)에 보일 질문: 공개된 카드가 한 장이라도 있는 질문만.
 * 카드가 모두 초안인 새 질문이 배포 사이트에 빈 채로 뜨지 않게 한다(초안 미리보기에서는 보인다). 질문이 없는 카테고리는 뺀다.
 */
export function visibleTopics(content: Content, drafts = showDrafts()) {
  const withCards = new Set(publishedCards(content, drafts).map((c) => c.question));
  return content.topics
    .map((t) => ({ ...t, questions: t.questions.filter((q) => withCards.has(q.id)) }))
    .filter((t) => t.questions.length > 0);
}

/** 공개 질문 id(배포 빌드 = 공개 카드가 있는 질문). 페이지 생성·철학자 페이지·OG 이미지가 모두 이 기준을 쓴다. */
export function visibleQuestionIds(content: Content, drafts = showDrafts()): Set<string> {
  return new Set(visibleTopics(content, drafts).flatMap((t) => t.questions.map((q) => q.id)));
}

export function findQuestion(content: Content, questionId: string) {
  for (const topic of content.topics) {
    const question = topic.questions.find((q) => q.id === questionId);
    if (question) return { topic, question };
  }
  return undefined;
}

export function philosopherById(content: Content) {
  return new Map(content.philosophers.map((p) => [p.id, p]));
}
