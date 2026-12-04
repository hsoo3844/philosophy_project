/**
 * 홈 '오늘의 한 문장'(사용자 결정 2026-12-03: 하루 단위로 모두에게 같게).
 * 한국 시간(KST) 날짜로 공개 카드 중 하나를 고른다. 빌드한 날의 문장은 HTML에 미리 그린다(daily-payload.ts). 순수 함수라 브라우저·빌드·테스트가 같은 답을 낸다.
 * - 같은 날 → 같은 카드, 하루 지나면 → 다른 카드(카드가 2장 이상일 때)
 * - n일 동안 n장을 한 번씩 모두 돈다(간격 stride가 n과 서로소라서). 순서는 카드 id 정렬이라 콘텐츠 순서와 무관.
 * - 공개(approved) 카드만. 초안 미리보기 빌드에서도 초안은 고르지 않는다.
 * 브라우저 코드가 쓰므로 콘텐츠 읽기(fs) 모듈을 불러오지 않는다.
 */

const DAY = 24 * 60 * 60 * 1000;
const KST_OFFSET = 9 * 60 * 60 * 1000;

/** 그 순간의 한국 날짜 "YYYY-MM-DD". */
export function kstDateKey(now: Date): string {
  return new Date(now.getTime() + KST_OFFSET).toISOString().slice(0, 10);
}

/** "YYYY-MM-DD" → 1970-01-01부터 며칠째인지. */
export function dayNumber(dateKey: string): number {
  return Math.floor(Date.parse(`${dateKey}T00:00:00Z`) / DAY);
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** 이웃한 날이 같은 대주제로 몰리지 않게 띄워 고르는 간격. n과 서로소인 가장 작은 7 이상의 수. */
export function strideFor(n: number): number {
  let s = 7;
  while (n > 1 && gcd(s, n) !== 1) s++;
  return s;
}

type Pickable = { id: string; status: string };

/** 오늘 고를 후보: 공개 카드만, id 순. */
export function dailyCandidates<T extends Pickable>(cards: readonly T[]): T[] {
  return cards.filter((c) => c.status === "approved").sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** 후보(dailyCandidates 결과)와 날짜로 고른 순번. 후보가 없으면 -1. */
export function dailyIndex(count: number, dateKey: string): number {
  if (count <= 0) return -1;
  const d = dayNumber(dateKey);
  return (((d * strideFor(count)) % count) + count) % count;
}

/** 그날의 카드. */
export function pickDaily<T extends Pickable>(cards: readonly T[], dateKey: string): T | null {
  const list = dailyCandidates(cards);
  const i = dailyIndex(list.length, dateKey);
  return i < 0 ? null : list[i];
}
