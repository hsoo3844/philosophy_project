/**
 * (2026-12-04부터 화면에 쓰지 않음: 홈 질문 순서는 열람 수 순 + 고정 무작위, question-order.ts. priority 데이터는 남겨 둔다.)
 * 옛 홈 질문 순서: 2030이 실제로 많이 꺼내는 고민 순(질문마다 topics.json의 priority, 작을수록 앞).
 * 근거는 마케팅 질문 점검(docs/marketing/question-audit-2026-12.md)의 청년 고민 조사 원자료. 공감 수·조회 수는 쓰지 않는다(원칙).
 * priority가 없는 질문(새로 들어온 질문)은 맨 뒤, 같으면 원래(topics.json) 순서.
 */
type Prioritized = { priority?: number };

export function byPriority<T extends Prioritized>(items: readonly T[]): T[] {
  return items
    .map((item, i) => ({ item, i }))
    .sort((a, b) => (a.item.priority ?? Infinity) - (b.item.priority ?? Infinity) || a.i - b.i)
    .map(({ item }) => item);
}
