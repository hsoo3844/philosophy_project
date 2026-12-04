import type { School } from "@/lib/content/schema";
import type { Contribution, ScoreResult } from "./score";
import type { ThinkingStyle } from "./style";

/**
 * 흔들리는 지점(계획서 C1, 사용자 결정 2026-12-04): 내 답 안에서 서로 다른 방향의 결이 함께 두드러지는 곳.
 * 예: '계획대로 해내고 싶다가도, 지금을 그냥 즐기고 싶어져요'.
 * 순수 함수라 같은 답이면 늘 같은 결과(결과 링크 재현). 근거는 그 두 결에 점수를 준 내 답 하나씩.
 */

/**
 * 서로 당기는 방향이 다른 결 짝(앞에 있을수록 동점일 때 먼저). 철학사에서 실제로 맞섰던 짝 위주:
 * 스토아↔에피쿠로스(다스림 vs 누림), 노자↔공자(흐름 vs 함께의 도리), 실존↔공동체(내 선택 vs 소속),
 * 스토아↔도가(다스림 vs 맡김), 실존↔불교(내가 붙잡는 선택 vs 비움), 실존↔염세(의미를 만듦 vs 기대를 내려놓음).
 */
export const TENSION_PAIRS: [string, string][] = [
  ["stoic", "epicurean"],
  ["taoist", "community"],
  ["existential", "community"],
  ["stoic", "taoist"],
  ["existential", "buddhist"],
  ["existential", "pessimist"],
];

/** 두 결 모두 평균보다 이만큼(%p) 이상 높을 때만. 무작위 답 5천 개에서 약 40%가 해당, 짝 6개가 4~8%씩 고르게(12/4 시험). */
export const TENSION_MIN_GAP = 3;

export type Tension = {
  /** 짝의 두 결 id. 평균 대비 %p가 높은 쪽이 먼저(같으면 TENSION_PAIRS 순서). */
  pair: [string, string];
  /** 두 결의 '평균 대비 %p'(pair 순서, 둘 다 기준 이상). */
  gaps: [number, number];
  /** 근거: 각 결에 가장 크게 점수를 준 내 답(pair 순서, 서로 다른 문항). */
  because: [Contribution, Contribution];
};

/**
 * 짝마다 화면 한 문장(사용자 요청 12/4 '더 자연스럽게'): [앞 결이 더 높을 때, 뒤 결이 더 높을 때].
 * 더 높은 쪽 마음이 먼저 오고 '~다가도' 다른 쪽이 끼어드는 꼴. 판단·처방 없이 관찰만, 해요체.
 * 결론 카드에서 '흔들리는 지점: ' 뒤 두 줄 안에 들도록 32자 이내(단위 테스트).
 */
export const TENSION_LINES: Record<string, [string, string]> = {
  "stoic|epicurean": ["계획대로 해내고 싶다가도, 지금을 그냥 즐기고 싶어져요", "지금을 즐기고 싶다가도, 계획대로 해내야 할 것 같아져요"],
  "taoist|community": ["흘러가는 대로 두고 싶다가도, 주변 사람은 챙기게 돼요", "사람들을 챙기다가도, 다 놓고 흘러가게 두고 싶어져요"],
  "existential|community": ["내 길을 정하고 싶다가도, 곁의 사람들이 마음에 걸려요", "사람들과 맞춰 가다가도, 내 길은 내가 정하고 싶어져요"],
  "stoic|taoist": ["내 손으로 다잡고 싶다가도, 그냥 흘러가게 두고 싶어져요", "흘러가게 두고 싶다가도, 내가 다잡아야 할 것 같아져요"],
  "existential|buddhist": ["원하는 걸 붙잡고 싶다가도, 한 발 물러나 비우고 싶어져요", "한 발 물러나 비우다가도, 원하는 걸 붙잡고 싶어져요"],
  "existential|pessimist": ["내 삶의 의미를 만들고 싶다가도, 큰 기대는 접게 돼요", "기대는 접어 두면서도, 내 삶의 의미는 직접 만들고 싶어요"],
};

/**
 * 짝의 두 결이 모두 평균 이상(%p ≥ minGap)이고, 서로 다른 문항에서 점수를 받았을 때 '흔들리는 지점'.
 * 여럿이면 두 결 중 낮은 쪽 %p가 가장 큰 짝(둘 다 뚜렷한 짝). 없으면 null(화면에 안 보임).
 */
export function findTension(result: ScoreResult, style: ThinkingStyle, schools: School[], minGap = TENSION_MIN_GAP): Tension | null {
  const known = new Set(schools.map((s) => s.id));
  let best: { t: Tension; score: number } | null = null;
  for (const [a, b] of TENSION_PAIRS) {
    if (!known.has(a) || !known.has(b)) continue;
    const ga = style.gap[a] ?? 0;
    const gb = style.gap[b] ?? 0;
    if (ga < minGap || gb < minGap) continue;
    const because = pickEvidence(result.contributions[a] ?? [], result.contributions[b] ?? []);
    if (!because) continue;
    const score = Math.min(ga, gb);
    const t: Tension = gb > ga ? { pair: [b, a], gaps: [gb, ga], because: [because[1], because[0]] } : { pair: [a, b], gaps: [ga, gb], because };
    if (!best || score > best.score) best = { t, score };
  }
  return best?.t ?? null;
}

/** 결론 카드 특징 줄 문장: 더 높은 결의 마음이 먼저 오는 짝 전용 한 문장. */
export function tensionSentence(t: Tension): string {
  const [a, b] = t.pair;
  const fwd = TENSION_LINES[`${a}|${b}`];
  if (fwd) return fwd[0];
  return TENSION_LINES[`${b}|${a}`][1];
}

/** 각 결에서 점수 큰 답 하나씩, 서로 다른 문항으로(같은 선택지가 두 결에 다 준 점수는 '부딪힘'이 아니다). */
function pickEvidence(as: Contribution[], bs: Contribution[]): [Contribution, Contribution] | null {
  const byPoints = (l: Contribution[]) => [...l].sort((x, y) => y.points - x.points);
  for (const x of byPoints(as)) {
    const y = byPoints(bs).find((c) => c.questionId !== x.questionId);
    if (y) return [x, y];
  }
  return null;
}
