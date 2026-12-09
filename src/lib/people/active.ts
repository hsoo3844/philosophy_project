import type { Content } from "@/lib/content/schema";

/**
 * 프로토타입 명단(사용자 결정 2026-12-09 "인기도 순으로 10명으로 줄여 봐"): 위키백과 조회수 순 상위 10명.
 * 근거 표 docs/content/philosophers-popularity-2026-12.md.
 * 여기 없는 철학자는 지우지 않고 숨긴다(콘텐츠 파일·검사는 그대로). `null`이면 원래대로 전원.
 */
export const ACTIVE_PEOPLE: readonly string[] | null = [
  "jeong-yakyong",
  "buddha",
  "confucius",
  "schopenhauer",
  "nietzsche",
  "kant",
  "aristotle",
  "sigmund-freud",
  "plato",
  "socrates",
];

export function isActivePerson(id: string, list: readonly string[] | null = ACTIVE_PEOPLE) {
  return list === null || list.includes(id);
}

/**
 * 사이트에 보일 콘텐츠: 숨긴 철학자와 그 사람에게 딸린 것(카드·심화·실천·질문·흔들림·응원·개념 풀이)을 뺀다.
 * 남은 것 안의 가리킴도 정리한다: 질문 갈래의 이름 목록·생각의 결 명단·테스트 선지의 이어진 카드(echo)·문항의 관련 질문.
 * 사람이 남지 않은 갈래는 뺀다(질문은 공개 카드가 없으면 visibleTopics가 원래대로 숨긴다).
 */
export function activeContent(c: Content, list: readonly string[] | null = ACTIVE_PEOPLE): Content {
  if (list === null) return c;
  const on = (id: string) => list.includes(id);
  const cards = c.cards.filter((k) => on(k.philosopher));
  const cardIds = new Set(cards.map((k) => k.id));
  const askedQuestions = new Set(cards.map((k) => k.question));
  return {
    ...c,
    philosophers: c.philosophers.filter((p) => on(p.id)),
    schools: c.schools.map((s) => ({ ...s, philosophers: s.philosophers.filter(on) })),
    topics: c.topics.map((t) => ({
      ...t,
      questions: t.questions.map((q) => ({
        ...q,
        axes: q.axes.map((a) => ({ ...a, philosophers: a.philosophers.filter(on) })).filter((a) => a.philosophers.length > 0),
      })),
    })),
    cards,
    test: {
      ...c.test,
      questions: c.test.questions.map((q) => ({
        ...q,
        // 남은 카드가 없어 숨겨진 질문으로는 '이 질문, 철학자들은?' 링크를 걸지 않는다(빈 값 = 링크 없음).
        relatedQuestion: askedQuestions.has(q.relatedQuestion) ? q.relatedQuestion : "",
        options: q.options.map((o) => (o.echo && !cardIds.has(o.echo) ? { ...o, echo: null } : o)),
      })),
    },
    thinkers: c.thinkers.filter((t) => on(t.id)),
    practices: c.practices.filter((p) => on(p.thinker)),
    asks: c.asks.filter((a) => on(a.thinker)),
    crises: c.crises.filter((x) => on(x.thinker)),
    cheers: c.cheers?.filter((x) => on(x.thinker)),
    concepts: c.concepts?.filter((x) => on(x.philosopher)),
  };
}
