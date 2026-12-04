/**
 * 홈 질문 순서(사용자 결정 2026-12-04): 질문을 연 횟수(조회수) 순. 조회수가 적은 처음에는 한 번 섞어 고정한 순서(seed-order.json).
 * 12/3의 priority(2030 고민 중요도) 순서를 대체한다. priority·priorityReason 데이터는 topics.json에 남겨 두지만 화면에는 쓰지 않는다.
 *
 * - views: 최근 QUESTION_VIEW_DAYS일 질문별 열람 합계(빌드 때 D1에서 읽음, scripts/fetch-question-views.ts). 없으면 null.
 * - 합계가 질문당 평균 MIN_AVG_VIEWS회를 넘기 전에는 흔들림을 막으려고 고정 무작위 순서 그대로(mode "seed").
 * - 넘으면 많이 연 순(mode "views"), 같으면 고정 무작위 순서. 고정 순서에 없는 새 질문은 맨 뒤(원래 순서).
 */
export const QUESTION_VIEW_DAYS = 14;
export const MIN_AVG_VIEWS = 20;

export type QuestionOrderMode = "seed" | "views";

export function orderQuestions<T extends { id: string }>(
  items: readonly T[],
  seed: readonly string[],
  views: Readonly<Record<string, number>> | null,
  minAvg = MIN_AVG_VIEWS,
): { items: T[]; mode: QuestionOrderMode } {
  const rank = new Map(seed.map((id, i) => [id, i]));
  const seedRank = (id: string, i: number) => rank.get(id) ?? seed.length + i;
  const indexed = items.map((item, i) => ({ item, s: seedRank(item.id, i) }));
  const total = views ? items.reduce((n, item) => n + Math.max(0, views[item.id] ?? 0), 0) : 0;
  const mode: QuestionOrderMode = views && items.length > 0 && total >= minAvg * items.length ? "views" : "seed";
  indexed.sort((a, b) => (mode === "views" ? (views![b.item.id] ?? 0) - (views![a.item.id] ?? 0) : 0) || a.s - b.s);
  return { items: indexed.map(({ item }) => item), mode };
}

/** 고정 무작위 순서를 만들 때 쓰는 시드 있는 난수(mulberry32). 같은 시드면 늘 같은 순서. */
export function seededShuffle<T>(list: readonly T[], seed: number): T[] {
  let a = seed >>> 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
