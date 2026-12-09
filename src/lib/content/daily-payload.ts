import { findQuestion } from "./data";
import { dailyCandidates, dailyIndex, kstDateKey } from "./daily";
import { recommendPool } from "./recommend";
import type { Card, Content } from "./schema";

/** '오늘의 한 문장' 후보 하나(/data/daily.json). 홈 HTML에 59장을 다 담지 않으려고 따로 내보낸다. */
export type DailyItem = {
  id: string;
  question: string;
  questionTitle: string;
  philosopher: string;
  /** 철학자 id(문장 추천이 ACTIVE_PEOPLE로 거를 때 쓴다). */
  thinker: string;
  /** 철학자의 결 id(이름 앞 결 색 점, 2026-12-03 시각 보강). */
  school: string;
  excerpt: Card["excerpt"];
  source: Card["source"];
  copyright: Card["copyright"];
  limits: string;
};

/**
 * 후보 목록. 순서가 곧 고르는 순서다(dailyCandidates: 공개 카드만, id 순).
 * recommendPool로 활성 명단(ACTIVE_PEOPLE)의 철학자와 콘텐츠에 남은 질문만 남긴다(홈 HTML의 첫 문장과 /data/daily.json이 같은 목록).
 */
export function dailyPayload(content: Content): DailyItem[] {
  const names = new Map(content.philosophers.map((p) => [p.id, p.name]));
  const schools = new Map(content.philosophers.map((p) => [p.id, p.school]));
  const questions = new Set(content.topics.flatMap((t) => t.questions.map((q) => q.id)));
  const items = dailyCandidates(content.cards).map((c) => ({
    id: c.id,
    question: c.question,
    questionTitle: findQuestion(content, c.question)?.question.title ?? "",
    philosopher: names.get(c.philosopher) ?? c.philosopher,
    thinker: c.philosopher,
    school: schools.get(c.philosopher) ?? "",
    excerpt: c.excerpt,
    source: c.source,
    copyright: c.copyright,
    limits: c.limits,
  }));
  return [...recommendPool(items, undefined, questions)];
}

/** 홈 HTML에 미리 그리는 빌드한 날(KST)의 문장. 방문 날짜가 다르면 브라우저가 목록에서 다시 고른다. */
export type BuiltDaily = { day: string; item: DailyItem | null; count: number };

export function builtDaily(content: Content, now: Date): BuiltDaily {
  const list = dailyPayload(content);
  const day = kstDateKey(now);
  return { day, item: list[dailyIndex(list.length, day)] ?? null, count: list.length };
}
