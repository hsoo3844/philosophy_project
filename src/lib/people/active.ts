import type { Content } from "@/lib/content/schema";

/**
 * 프로토타입 명단(사용자 결정 2026-12-09 B "인기순 + 생각의 결 7개마다 최소 1명"):
 * 한국어 위키백과 조회수 상위 10명에서 시작 → 대표 결(school)이 0명인 결은 그 결에서 조회수 순위가 가장 높은 사람으로 채우고 →
 * 채운 수만큼 가장 많이 몰린 결에서 순위가 가장 낮은 사람부터 뺀다(+노자·에피쿠로스, -소크라테스·플라톤).
 * 이어서(사용자 12/9 "서로 너무 닮은 함께와 관계 3명 중 1명 교체"): 그중 순위가 가장 낮은 아리스토텔레스를 빼고,
 * 명단 밖에서 대표 결이 함께와 관계가 아닌 사람 중 순위가 가장 높은 원효(14위, 비움과 알아차림)를 넣는다.
 * 근거 표 docs/content/philosophers-popularity-2026-12.md. 순서는 조회수 순.
 * 여기 없는 철학자는 지우지 않고 숨긴다(콘텐츠 파일·검사는 그대로). `null`이면 원래대로 전원.
 */
export const ACTIVE_PEOPLE: readonly string[] | null = [
  "jeong-yakyong",
  "buddha",
  "confucius",
  "schopenhauer",
  "nietzsche",
  "kant",
  "sigmund-freud",
  "laozi",
  "epicurus",
  "wonhyo",
];

export function isActivePerson(id: string, list: readonly string[] | null = ACTIVE_PEOPLE) {
  return list === null || list.includes(id);
}

/**
 * 사이트에 보일 콘텐츠: 숨긴 철학자와 그 사람에게 딸린 것(카드·심화·실천·질문·흔들림·응원·개념 풀이)을 뺀다.
 * 남은 것 안의 가리킴도 정리한다: 질문 갈래의 이름 목록·생각의 결 명단·테스트 선지의 이어진 카드(echo)·문항의 관련 질문.
 * 사람이 남지 않은 갈래는 뺀다.
 * 카드가 있는 관점(갈래)이 2개 미만으로 남은 질문은 그 카드와 함께 숨긴다(사용자 12/9 "소수 정예로 초안 및 퀄리티 확보부터":
 * '같은 질문, 다른 철학자'를 나란히 볼 수 없는 질문은 보이지 않게). 질문 파일은 그대로라 명단을 null로 되돌리면 다시 보인다.
 */
export function activeContent(c: Content, list: readonly string[] | null = ACTIVE_PEOPLE): Content {
  if (list === null) return c;
  const on = (id: string) => list.includes(id);
  const byPeople = c.cards.filter((k) => on(k.philosopher));
  const axesWithCards = (questionId: string) => new Set(byPeople.filter((k) => k.question === questionId).map((k) => k.axis)).size;
  const shownQuestions = new Set(c.topics.flatMap((t) => t.questions).filter((q) => axesWithCards(q.id) >= 2).map((q) => q.id));
  const cards = byPeople.filter((k) => shownQuestions.has(k.question));
  const cardIds = new Set(cards.map((k) => k.id));
  const askedQuestions = new Set(cards.map((k) => k.question));
  return {
    ...c,
    philosophers: c.philosophers.filter((p) => on(p.id)),
    schools: c.schools.map((s) => ({ ...s, philosophers: s.philosophers.filter(on) })),
    topics: c.topics
      .map((t) => ({
        ...t,
        questions: t.questions
          .filter((q) => shownQuestions.has(q.id))
          .map((q) => ({
            ...q,
            axes: q.axes.map((a) => ({ ...a, philosophers: a.philosophers.filter(on) })).filter((a) => a.philosophers.length > 0),
          })),
      }))
      .filter((t) => t.questions.length > 0),
    cards,
    test: {
      ...c.test,
      questions: c.test.questions.map((q) => ({
        ...q,
        // 숨겨진 질문으로는 '이 질문, 철학자들은?' 링크를 걸지 않는다(빈 값 = 링크 없음).
        relatedQuestion: askedQuestions.has(q.relatedQuestion) ? q.relatedQuestion : "",
        options: q.options.map((o) => (o.echo && !cardIds.has(o.echo) ? { ...o, echo: null } : o)),
      })),
    },
    thinkers: c.thinkers.filter((t) => on(t.id)),
    practices: c.practices.filter((p) => on(p.thinker)),
    // '지금 묻는 질문'이 숨긴 카드를 가리키면 그 연결만 뗀다(질문은 남고, 누르면 철학자 팝업)
    asks: c.asks
      .filter((a) => on(a.thinker))
      .map((a) => ({ ...a, askYou: a.askYou.map(({ cardId, ...x }) => (cardId && cardIds.has(cardId) ? { ...x, cardId } : x)) })),
    crises: c.crises.filter((x) => on(x.thinker)),
    cheers: c.cheers?.filter((x) => on(x.thinker)),
    // 개념 풀이는 누를 카드가 남아 있을 때만(숨긴 카드·관련 카드는 뺀다)
    concepts: c.concepts
      ?.filter((x) => on(x.philosopher))
      .map((x) => ({ ...x, cards: x.cards.filter((id) => cardIds.has(id)), related: x.related.filter((id) => cardIds.has(id)) }))
      .filter((x) => x.cards.length > 0),
  };
}

/** 공개 철학자 것만 남긴 초상 출처(소개 페이지 '이미지 출처'). `content/portraits.json`은 그대로 두고 화면에서만 거른다. */
export function activePortraits<T>(portraits: Record<string, T>, list: readonly string[] | null = ACTIVE_PEOPLE): [string, T][] {
  return Object.entries(portraits).filter(([id]) => isActivePerson(id, list));
}
