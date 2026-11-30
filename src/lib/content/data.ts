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
