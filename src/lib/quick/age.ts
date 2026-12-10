/**
 * 나이 먹기(사용자 12/8 "문항이 지날수록 나이 먹는 버전"). 넘긴 카드 수 → 나이(살) → 그림 수치.
 * 카드 n번을 보는 동안의 나이 = YEARS[n-1]. 다 넘긴 뒤(결말·썸네일)는 마지막 값.
 * 아이(q1~2) → 초등 고학년(q3) → 중고생(q4~5) → 20대(q6~7) → 30대(q8~9) → 40대(q10~11) → 50대(q12~13) → 60대(q14) → 70대(q15) → 80대(결말).
 */
export const YEARS = [
  6, 8, 11, 15, 17, 22, 27, 32, 37, 42, 47, 52, 57, 64, 72, 80,
] as const;

export const yearsAt = (swiped: number) =>
  YEARS[Math.max(0, Math.min(swiped, YEARS.length - 1))];

/** 그림 수치. h 전체 키(발 기준 축척) · head 머리 크기 · sh 어깨 폭 · hunch 굽은 등 0~1 · ink 머리카락 짙기(0이면 백발) · hair 머리 모양 · base 기본 옷 · creases 목 주름. */
export type AgeForm = {
  h: number;
  head: number;
  sh: number;
  hunch: number;
  ink: number;
  hair: string;
  base: string;
  creases: boolean;
};

const lerp = (pts: [number, number][], y: number) => {
  if (y <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [x1, v1] = pts[i];
    const [x0, v0] = pts[i - 1];
    if (y <= x1) return v0 + ((v1 - v0) * (y - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};

const H: [number, number][] = [
  [6, 0.6],
  [8, 0.66],
  [11, 0.76],
  [15, 0.9],
  [17, 0.95],
  [22, 1],
  [57, 1],
  [64, 0.98],
  [72, 0.95],
  [80, 0.92],
];
const HEAD: [number, number][] = [
  [6, 1.32],
  [8, 1.26],
  [11, 1.16],
  [15, 1.06],
  [17, 1.03],
  [22, 1],
];
const SH: [number, number][] = [
  [6, 0.8],
  [8, 0.82],
  [11, 0.86],
  [15, 0.94],
  [17, 0.97],
  [22, 1],
  [37, 1.02],
  [47, 1.04],
  [57, 1.04],
  [72, 1],
  [80, 0.98],
];
const HUNCH: [number, number][] = [
  [57, 0],
  [64, 0.4],
  [72, 0.75],
  [80, 1],
];
const INK: [number, number][] = [
  [32, 0.2],
  [37, 0.18],
  [42, 0.15],
  [47, 0.12],
  [52, 0.09],
  [57, 0.07],
  [64, 0.04],
  [72, 0.02],
  [80, 0],
];

const pick = (y: number, steps: [number, string][]) =>
  steps.find(([max]) => y <= max)?.[1] ?? steps[steps.length - 1][1];

export function ageForm(years: number): AgeForm {
  return {
    h: lerp(H, years),
    head: lerp(HEAD, years),
    sh: lerp(SH, years),
    hunch: lerp(HUNCH, years),
    ink: lerp(INK, years),
    hair: pick(years, [
      [9, "kid"],
      [12, "short"],
      [19, "neat"],
      [24, "messy"],
      [34, "default"],
      [39, "neat"],
      [44, "default"],
      [999, "thin"],
    ]),
    base: pick(years, [
      [9, "overall"],
      [12, "tee"],
      [19, "uniform"],
      [24, "hoodie"],
      [29, "shirt"],
      [39, "jacket"],
      [49, "cardigan"],
      [59, "knit"],
      [999, "vest"],
    ]),
    creases: years >= 50,
  };
}
