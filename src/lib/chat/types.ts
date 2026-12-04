/**
 * '내 고민을 철학자들에게 물어보기'(채팅, 사용자 지시 2026-12-04: 초안 화면 틀만).
 * AI 연결(키·모델·비용)은 아직 결정 전이라 호출 코드는 없고, 주고받을 모양만 정해 둔다.
 * 원칙: 답은 공개(approved) 카드에 근거해 3인칭('~라고 그는 봤어요')으로, 근거 카드는 인용 수준·출처와 함께 칩으로 보인다.
 */
import type { Card } from "@/lib/content/schema";

/** 보내는 고민. philosopher가 없으면 '전체'(관점이 갈리는 철학자들). */
export type ChatRequest = {
  /** 고민 글(최대 CHAT_MAX자). */
  message: string;
  philosopher?: string;
};

/** 답에 붙는 근거 카드(공개 카드만). */
export type ChatEvidence = {
  cardId: string;
  /** 카드 링크 /q/<질문>/#<카드>. */
  href: string;
  quoteType: Card["quoteType"];
  source: Card["source"];
};

/** 철학자 한 명의 답. text는 3인칭 요약, 근거 없는 답은 보이지 않는다. */
export type ChatAnswer = {
  philosopher: string;
  name: string;
  text: string;
  evidence: ChatEvidence[];
};

export type ChatResponse = { answers: ChatAnswer[] };

/** 화면 틀에서 쓰는 예시 대화(실제 공개 카드로 만든 것, '예시'로 표시). */
export type ChatExample = { question: string; answers: ChatAnswer[] };

export const CHAT_MAX = 500;

/** 위기 안내(고정 문구). 채팅 화면에 늘 보인다. */
export const CRISIS_LINES = [
  { name: "자살예방상담전화", number: "109" },
  { name: "정신건강위기상담전화", number: "1577-0199" },
] as const;
