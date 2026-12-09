import { dailyIndex, dayNumber } from "./daily";

/**
 * 홈 '문장 추천'(12/9 사용자 결정: 오늘의 한 문장 → 문장 추천, 자동으로 다음 문장, 양옆 화살표)의 차례와 넘김 간격.
 * 순수 함수라 브라우저·테스트가 같은 답을 낸다.
 */
type Item = { id: string; question: string };

/**
 * 추천에 쓸 후보. 지금은 목록 그대로(/data/daily.json = 공개 카드의 원문 발췌).
 * ACTIVE_PEOPLE 합칠 때 여기: 철학자 활성 명단(src/lib/people/active.ts, 다른 브랜치)과 합치면 이 함수에서 그 사람들의 문장만 남긴다.
 */
export function recommendPool<T extends Item>(list: readonly T[]): readonly T[] {
  return list;
}

/**
 * 첫 문장은 그날(KST)의 문장(예전 '오늘의 한 문장'과 같은 규칙, HTML에 미리 그림), 다음은 내일·모레… 의 문장 순서로 한 번씩 모두.
 * 같은 간격 규칙이라 이웃한 문장이 같은 질문·대주제로 몰리지 않는다.
 */
export function recommendOrder<T extends Item>(list: readonly T[], dateKey: string): T[] {
  const n = list.length;
  const today = dayNumber(dateKey);
  return Array.from({ length: n }, (_, k) => list[dailyIndex(n, new Date((today + k) * 86_400_000).toISOString().slice(0, 10))]);
}

/**
 * 자동 넘김 간격(ms) = 6초 + 글자당 0.08초, 최대 10초.
 * 근거: 한국어 성인 묵독은 대략 초당 8~10자(분당 500~600자)라 문장 하나(15~60자)를 읽는 데 2~7초.
 * 거기에 출처를 보고 누를지 정할 여유를 기본 6초로 더하고, 긴 문장도 10초를 넘기지 않는다(오래 서 있으면 '추천이 넘어간다'는 걸 알아채기 어렵다).
 */
export function advanceMs(text: string): number {
  return Math.round(Math.min(10_000, 6_000 + 80 * [...text].length));
}
