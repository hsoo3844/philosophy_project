import { cache } from "react";
import { activeContent } from "../people/active";
import { loadContent } from "./load";
import type { AskYou, Card, Content, Crisis, Practice, ToOpposite } from "./schema";

/** 빌드 중 콘텐츠를 한 번만 읽는다. 숨긴 철학자(people/active.ts)는 여기서 빠진다. */
export const getContent = cache(() => activeContent(loadContent()));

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

/**
 * 결과 화면 결론 카드의 응원 한 문장: 그 철학자의 문장(content/cheer.json, 배포 빌드는 approved만)이 있으면 그것,
 * 없으면 null(부르는 쪽이 생각의 결 공통 문장 schools[].strength를 쓴다).
 */
export function cheerLine(content: Content, philosopherId: string, drafts = showDrafts()) {
  const c = content.cheers?.find((x) => x.thinker === philosopherId);
  return c && (c.status === "approved" || drafts) ? c : null;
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

/*
 * 성장 콘텐츠(사용자 승인 2026-12-03): approved 항목만(초안 미리보기에서는 전부). 없으면 빈 배열·null.
 * 화면은 '승인된 항목이 있을 때만' 그 블록을 그린다.
 */
const shown = <T extends { status: string }>(x: T, drafts: boolean) => x.status === "approved" || drafts;

/** '{이름}이라면 오늘 이렇게': 오늘 해 볼 것. */
export function publishedPractices(content: Content, id: string, drafts = showDrafts()): Practice[] {
  return content.practices.find((p) => p.thinker === id)?.items.filter((x) => shown(x, drafts)) ?? [];
}

/** 질문 + 이어지는 카드 주소(공개 카드일 때만, 아니면 null). */
export type AskItem = AskYou & { cardHref: string | null };

/** '{이름}이 지금 당신에게 묻는 질문'. */
export function publishedAskYou(content: Content, id: string, drafts = showDrafts()): AskItem[] {
  const cards = new Map(publishedCards(content, drafts).map((c) => [c.id, c]));
  return (content.asks.find((a) => a.thinker === id)?.askYou ?? [])
    .filter((x) => shown(x, drafts))
    .map((x) => {
      const card = x.cardId ? cards.get(x.cardId) : undefined;
      return { ...x, cardHref: card ? `/q/${card.question}/#${card.id}` : null };
    });
}

/** '{먼 사람}이 당신에게 건네는 한마디'. */
export function publishedToOpposite(content: Content, id: string, drafts = showDrafts()): ToOpposite | null {
  const t = content.asks.find((a) => a.thinker === id)?.toOpposite;
  return t && shown(t, drafts) ? t : null;
}

/** 결과 화면에 넘길 성장 콘텐츠(철학자 id → 승인 항목). 아무것도 없는 철학자는 빼서 페이지 데이터를 작게. */
export type ResultGrowth = Record<string, { practices: Practice[]; ask: AskItem[]; opposite: ToOpposite | null }>;
export function resultGrowth(content: Content, ids: string[], drafts = showDrafts()): ResultGrowth {
  const out: ResultGrowth = {};
  for (const id of ids) {
    const g = {
      practices: publishedPractices(content, id, drafts),
      ask: publishedAskYou(content, id, drafts),
      opposite: publishedToOpposite(content, id, drafts),
    };
    if (g.practices.length || g.ask.length || g.opposite) out[id] = g;
  }
  return out;
}

/** '이 사람도 흔들렸다'. */
export function publishedCrisis(content: Content, id: string, drafts = showDrafts()): Crisis | null {
  const c = content.crises.find((x) => x.thinker === id);
  return c && shown(c, drafts) ? c : null;
}
