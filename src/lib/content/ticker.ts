import { dailyIndex, dayNumber } from "./daily";

/**
 * 홈 '흐르는 문장' 띠(12/9 사용자 결정: 명언 자체를 뉴스 띠처럼)의 차례.
 * - 후보는 '오늘의 한 문장'과 같은 목록(/data/daily.json: 공개 카드의 원문 발췌, id 순)이다. 새 데이터를 만들지 않는다.
 * - 오늘의 한 문장은 바로 위에 따로 있으니 빼고, 내일·모레… 순서(같은 간격 규칙)로 나머지를 한 번씩 돈다.
 *   그래서 이웃한 문장이 같은 질문·대주제로 몰리지 않는다.
 * - active: 지금 사이트에 나오는 철학자 id. 주면 그 사람의 문장만(철학자 명단이 줄면 띠도 따라 준다).
 * 순수 함수라 브라우저·테스트가 같은 답을 낸다.
 */
type Item = { id: string; question: string };

/** 카드 id = `<질문 id>-<철학자 id>`라서 질문 id를 떼면 철학자 id. */
export const philosopherOf = (item: Item) => item.id.slice(item.question.length + 1);

export function tickerOrder<T extends Item>(list: readonly T[], dateKey: string, active?: ReadonlySet<string>): T[] {
  const n = list.length;
  if (n === 0) return [];
  const today = dayNumber(dateKey);
  const out: T[] = [];
  for (let k = 1; k < n; k++) {
    const d = new Date((today + k) * 86_400_000).toISOString().slice(0, 10);
    const item = list[dailyIndex(n, d)];
    if (!active || active.has(philosopherOf(item))) out.push(item);
  }
  return out;
}
