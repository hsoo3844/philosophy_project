"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { WALK_MS } from "@/lib/quick/scenes/kit";
import { sketch, SKETCH } from "@/lib/quick/style";

/**
 * 1단계 테스트의 1인칭 깊이 장면(사용자 12/8 "화면 자체가 앞으로(안쪽으로) 나아가게").
 * 길 양옆에 연필선 소품(나무·건물·가로등…)을 걸음마다 놓고, 카메라가 한 걸음(STEP_Z)씩 안쪽으로 전진한다.
 * 원근 투영: 깊이 d의 소품은 f/d 배로 커지고 소실점에서 바깥쪽으로 벌어진다 → 가까운 것은 빠르게 커지며 화면 양옆 밖으로,
 * 먼 것은 거의 그대로(시차). 먼 배경(지평선 그림)은 단계마다 겹쳐 바뀐다(opacity).
 * 움직임은 transform·opacity만(rAF로 소품 20개 안팎의 transform만 갱신), 동작 줄이기면 걸음 없이 바로 그 자리.
 */
export const STEP_Z = 6;
/** 길 위 눈높이(월드 단위). */
const EYE = 1.6;
const ROAD = 1.25;
const FAR = 30;
const NEAR = 0.45;
/** 소품 선 굵기(--qw)를 바꾸는 단위(px). */
const QW_STEP = SKETCH ? 0.3 : 0.1;

/**
 * 길 끝의 '미지의 끝'(사용자 12/10 "저 멀리 있던 어떤 미지의 끝이 점점 다가온다"): 길 위에 아직 그려지지 않은 종이(안개 벽)의 아랫가장자리가
 * 지평선 아래 몇 px에 있는지 = 땅 높이(지평선 ~ 장면 칸 아래끝) 대비 비율. 진행도 p(카메라 깊이 / 전체 걸음, 0 = 첫 카드, 1 = 결말)의
 * 곡선(endCurve)은 10번 카드까지 거의 그대로, 그 뒤(노년) 빨리 다가온다. 카메라와 같은 rAF로 움직여 문항마다 부드럽게.
 */
export const endFrac = (p: number) =>
  END_FAR + (END_NEAR - END_FAR) * endCurve(p);
/**
 * 다가오는 곡선(0~1). 12/11 사용자 "터널이 너무 일찍부터 커져, 1~10번은 거의 커지지 않고 10번 이후 더 빨리":
 * 10번 카드(p 0.6)까지는 0 → 0.03 아주 완만(지평선 위 작은 점), 그 뒤 가파르게 1까지(15번 카드 p 0.93에서 약 0.81 = 예전 세제곱과 같은 크기).
 */
const END_KNEE = 0.6;
const END_KNEE_V = 0.03;
export const endCurve = (p: number) => {
  const t = Math.min(1, Math.max(0, p));
  return t <= END_KNEE
    ? END_KNEE_V * (t / END_KNEE) ** 2
    : END_KNEE_V + (1 - END_KNEE_V) * ((t - END_KNEE) / (1 - END_KNEE)) ** 1.16;
};
const END_FAR = 0.012;
const END_NEAR = 0.5;
/**
 * 미지의 끝 = 길이 들어가는 터널 입구(12/11 사용자 "노년 화면에서 안개가 너무 수평으로 퍼져 있어서 그림 안 그린 것 같음, 중앙에 터널 모양"):
 * 월드 단위 크기(길 반폭 ROAD 1.25). 반폭 1.4·높이 2.6의 둥근 아치, 안은 아무것도 그리지 않은 밝은 빛. 경계 깊이에 원근으로 놓여 다가올수록 커진다.
 */
const TUNNEL_HALF = 1.4;
const TUNNEL_H = 2.6;

type Kind =
  | "tree"
  | "bush"
  | "slide"
  | "swing"
  | "school"
  | "flag"
  | "fence"
  | "tower"
  | "lamp"
  | "bus"
  | "house"
  | "bench"
  | "sign"
  | "rock"
  | "pine"
  | "bigtree"
  | "grass"
  | "flowerbed"
  | "laundry";

/** 소품 크기(월드 단위: 폭, 높이). */
const SIZE: Record<Kind, [number, number]> = {
  tree: [1.6, 3],
  bush: [1.4, 0.8],
  slide: [1.9, 1.6],
  swing: [2, 2],
  school: [3.4, 2.8],
  flag: [0.9, 3.4],
  fence: [2.2, 0.8],
  tower: [2.4, 6],
  lamp: [0.6, 3.2],
  bus: [1.4, 2.2],
  house: [2.6, 2.5],
  bench: [1.6, 0.8],
  sign: [1.6, 2.4],
  rock: [1.2, 0.7],
  pine: [1.4, 3.2],
  bigtree: [2.8, 4],
  grass: [1, 0.4],
  flowerbed: [2, 0.8],
  laundry: [2.4, 2],
};

/** 단계마다 [왼쪽, 오른쪽] 소품 차례(걸음마다 돌아가며). 마지막(결말)은 들판. */
const SETS: [Kind[], Kind[]][] = [
  [
    ["tree", "slide", "bush"],
    ["swing", "tree", "bush"],
  ],
  [
    ["school", "flowerbed", "tree"],
    ["flag", "school", "fence"],
  ],
  [
    ["tower", "lamp", "tower"],
    ["bus", "tower", "lamp"],
  ],
  [
    ["house", "laundry", "house"],
    ["bench", "house", "lamp"],
  ],
  [
    ["sign", "rock"],
    ["rock", "pine"],
  ],
  [
    ["bigtree", "pine"],
    ["pine", "bench"],
  ],
  [
    ["grass", "grass"],
    ["grass", "grass"],
  ],
];

/** 바깥선은 깊이에 따라 굵기가 바뀐다(--qw, place가 정함: 가까울수록 굵고 멀수록 가늘게 = 대기 원근). 안쪽 선은 그 절반쯤. */
const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  vectorEffect: "non-scaling-stroke",
  style: { strokeWidth: "var(--qw, 1.3)" },
} as const;
const fine = {
  ...stroke,
  style: { strokeWidth: "calc(var(--qw, 1.3) * 0.5)" },
} as const;
const solid = { ...stroke, fill: "var(--bg)" } as const;
/** 그늘 빗금(QuickDefs의 qh-muted 패턴). */
const shade = {
  fill: "url(#qh-muted)",
  stroke: "none",
  opacity: 0.55,
} as const;

/** 소품 그림(viewBox = 크기 × 100, 아래 가운데가 땅에 닿는 점). 바깥선 + 안쪽 세부(가는 선) + 빗금 그늘. */
function Art({ kind }: { kind: Kind }) {
  switch (kind) {
    case "tree":
      return (
        <>
          <path {...stroke} d="M74 300 L76 170 M86 300 L84 172" />
          <path
            {...fine}
            d="M78 280 q2 -10 0 -20 M82 250 q-2 -8 0 -16 M80 215 L56 186 M82 200 L104 172"
          />
          <path
            {...solid}
            d="M25 150 q-20 -50 25 -70 q15 -50 60 -30 q45 0 35 50 q25 35 -15 55 q-30 25 -60 5 q-40 5 -45 -10z"
          />
          <path
            {...fine}
            d="M40 120 q10 -8 20 0 M70 90 q10 -8 20 0 M95 125 q8 -6 16 0 M55 150 q8 -6 16 0 M110 100 q6 -6 12 0 M35 95 q6 -5 12 0"
          />
          <path
            {...shade}
            d="M120 110 q25 35 -15 55 q-30 25 -60 5 q30 0 50 -20 q15 -20 25 -40z"
          />
        </>
      );
    case "bush":
      return (
        <>
          <path
            {...solid}
            d="M5 80 q0 -40 35 -40 q15 -35 50 -20 q40 -10 45 30 q10 15 0 30z"
          />
          <path
            {...fine}
            d="M30 60 q8 -6 16 0 M70 45 q8 -6 16 0 M100 62 q6 -5 12 0"
          />
          <path {...shade} d="M100 50 q35 5 35 30 l-50 0 q15 -10 15 -30z" />
        </>
      );
    case "slide":
      return (
        <>
          <path
            {...stroke}
            d="M20 160 L20 30 L50 30 L180 160 M8 160 L8 30 M50 40 L172 162"
          />
          <path
            {...fine}
            d="M8 50 L20 50 M8 75 L20 75 M8 100 L20 100 M8 125 L20 125 M8 150 L20 150 M2 160 q30 -4 60 0 M150 162 q20 -3 40 0"
          />
          <path {...fine} strokeDasharray="1 6" d="M30 162 q40 -6 80 0" />
        </>
      );
    case "swing":
      return (
        <>
          <path
            {...stroke}
            d="M10 200 L40 10 L160 10 L190 200 M30 200 L52 18 M170 200 L148 18"
          />
          <path
            {...fine}
            strokeDasharray="3 3"
            d="M80 12 L80 140 M120 12 L120 140"
          />
          <path {...solid} d="M70 140 h60 v8 h-60z" />
          <path {...fine} d="M20 200 q20 -4 40 0 M140 200 q20 -4 40 0" />
        </>
      );
    case "school":
      return (
        <>
          <path {...solid} d="M10 280 L10 90 L170 20 L330 90 L330 280z" />
          <path {...fine} d="M10 90 L330 90 M10 96 L330 96" />
          <circle {...stroke} cx={170} cy={65} r={18} />
          <path {...fine} d="M170 65 v-11 M170 65 l8 4" />
          <path
            {...fine}
            d={[40, 110, 200, 270]
              .flatMap((x) =>
                [120, 190].map(
                  (y) =>
                    `M${x} ${y} h40 v40 h-40z M${x + 20} ${y} v40 M${x} ${y + 20} h40`,
                ),
              )
              .join(" ")}
          />
          <path {...stroke} d="M145 280 v-60 h50 v60 M170 220 v60" />
          <path {...shade} d="M260 96 L330 96 L330 280 L300 280z" />
        </>
      );
    case "flag":
      return (
        <>
          <path {...stroke} d="M20 340 L20 10 M10 340 h20" />
          <path {...solid} d="M20 12 q35 12 65 0 l0 45 q-30 12 -65 0z" />
          <path
            {...fine}
            d="M20 27 q35 12 65 0 M20 42 q35 12 65 0 M24 14 L24 340"
          />
        </>
      );
    case "fence":
      return (
        <>
          <path
            {...stroke}
            d="M10 80 L10 14 l5 -6 l5 6 L20 80 M60 80 L60 14 l5 -6 l5 6 L70 80 M110 80 L110 14 l5 -6 l5 6 L120 80 M160 80 L160 14 l5 -6 l5 6 L170 80 M210 80 L210 14"
          />
          <path
            {...fine}
            d="M0 30 L220 30 M0 34 L220 34 M0 60 L220 60 M0 64 L220 64"
          />
        </>
      );
    case "flowerbed":
      return (
        <>
          <path {...solid} d="M0 60 h200 v20 h-200z" />
          <path
            {...fine}
            d="M0 66 h200 M30 60 v20 M70 60 v20 M110 60 v20 M150 60 v20"
          />
          <path
            {...fine}
            d={[20, 45, 70, 95, 120, 145, 170]
              .map((x, k) => `M${x} 60 q${k % 2 ? 3 : -3} -20 0 -34`)
              .join(" ")}
          />
          {[20, 45, 70, 95, 120, 145, 170].map((x, k) => (
            <circle key={x} {...solid} cx={x} cy={22 - (k % 3) * 4} r={7} />
          ))}
        </>
      );
    case "tower":
      return (
        <>
          <path {...solid} d="M10 600 L10 20 L230 20 L230 600z" />
          <path {...stroke} d="M0 20 h240 M110 20 v-14 h20 v14" />
          <path
            {...fine}
            d={Array.from(
              { length: 11 },
              (_, r) =>
                `M40 ${70 + r * 50} h40 v26 h-40z M160 ${70 + r * 50} h40 v26 h-40z M60 ${70 + r * 50} v26 M180 ${70 + r * 50} v26`,
            ).join(" ")}
          />
          <path {...shade} d="M170 20 L230 20 L230 600 L190 600z" />
        </>
      );
    case "lamp":
      return (
        <>
          <path
            {...stroke}
            d="M30 320 L30 40 q0 -30 25 -30 M45 10 l20 0 l-6 18 l-8 0z M20 320 h20 M24 300 h12"
          />
          <path {...fine} d="M34 300 L34 44 M52 30 l-6 14 M58 30 l2 14" />
        </>
      );
    case "bus":
      return (
        <>
          <path
            {...solid}
            d="M20 220 L20 20 L120 20 L120 70 L20 70 M70 70 L70 220"
          />
          <circle {...fine} cx={45} cy={45} r={14} />
          <path
            {...fine}
            d="M38 45 h14 M45 38 v14 M84 34 h26 M84 46 h20 M84 58 h24 M74 220 L74 70"
          />
        </>
      );
    case "house":
      return (
        <>
          <path {...solid} d="M20 250 L20 110 L130 20 L240 110 L240 250z" />
          <path {...stroke} d="M180 70 v-38 h22 v56" />
          <path
            {...fine}
            d={Array.from(
              { length: 5 },
              (_, r) =>
                `M${120 - r * 22} ${32 + r * 18} q11 4 22 0 M${138 + r * 22} ${32 + r * 18} q11 4 22 0`,
            ).join(" ")}
          />
          <path
            {...stroke}
            d="M110 250 v-80 h45 v80 M50 140 h40 v40 h-40z M180 140 h40 v40 h-40z"
          />
          <path
            {...fine}
            d="M70 140 v40 M50 160 h40 M200 140 v40 M180 160 h40 M147 212 h3 M46 184 h48 v8 h-48z M182 184 h36"
          />
          <path
            {...fine}
            d="M54 184 q2 -8 6 0 M66 184 q2 -9 6 0 M78 184 q2 -8 6 0"
          />
          <path {...shade} d="M200 110 L240 110 L240 250 L215 250z" />
        </>
      );
    case "laundry":
      return (
        <>
          <path {...stroke} d="M10 200 L10 20 M230 200 L230 20" />
          <path {...fine} d="M10 30 q110 30 220 0" />
          <path
            {...solid}
            d="M40 40 h30 l6 10 l-6 4 v36 h-30 v-36 l-6 -4z M110 46 h36 v40 l-6 -6 l-6 6 l-6 -6 l-6 6 l-6 -6 l-6 6z M170 42 h24 v26 h-24z"
          />
          <path
            {...fine}
            d="M55 40 v-4 M128 46 v-6 M182 42 v-4 M110 58 h36 M170 52 h24"
          />
        </>
      );
    case "bench":
      return (
        <>
          <path
            {...stroke}
            d="M10 40 L150 40 M10 15 L150 15 M25 80 L25 40 M135 80 L135 40"
          />
          <path
            {...fine}
            d="M10 46 L150 46 M10 21 L150 21 M30 40 L30 15 M130 40 L130 15 M18 80 h14 M128 80 h14"
          />
        </>
      );
    case "sign":
      return (
        <>
          <path {...stroke} d="M74 240 L74 20 M86 240 L86 20" />
          <path {...fine} d="M78 230 q2 -40 0 -80 M82 140 q-2 -40 0 -100" />
          <path
            {...solid}
            d="M80 40 h65 l14 16 l-14 16 h-65z M80 100 h-65 l-14 16 l14 16 h65z"
          />
          <path
            {...fine}
            d="M86 48 q30 -3 56 2 M86 56 q25 3 62 0 M86 64 q30 -2 56 1 M74 108 q-30 -3 -56 2 M74 116 q-25 3 -62 0 M74 124 q-30 -2 -56 1"
          />
          <path
            {...fine}
            d="M70 240 l-10 -4 M90 240 l12 -5 M64 240 q16 -6 32 0"
          />
        </>
      );
    case "rock":
      return (
        <>
          <path {...solid} d="M5 70 q5 -45 45 -55 q45 -15 60 25 q15 20 5 30z" />
          <path
            {...fine}
            d="M50 15 l-6 20 l10 12 M80 22 l6 18 M25 50 q10 -4 18 2"
          />
          <path {...shade} d="M80 30 q30 10 35 40 l-40 0 q10 -15 5 -40z" />
          <path {...fine} d="M0 70 l6 -8 M112 70 l6 -10 l4 10" />
        </>
      );
    case "pine":
      return (
        <>
          <path
            {...solid}
            d="M70 10 L20 140 L45 140 L10 260 L130 260 L95 140 L120 140z"
          />
          <path {...stroke} d="M66 260 L66 320 M74 260 L74 320" />
          <path
            {...fine}
            d="M70 40 L50 70 M70 40 L90 70 M70 80 L40 120 M70 80 L100 120 M70 160 L30 220 M70 160 L110 220 M70 190 L45 240 M70 190 L95 240"
          />
          <path {...shade} d="M70 10 L120 140 L95 140 L130 260 L80 260z" />
        </>
      );
    case "bigtree":
      return (
        <>
          <path
            {...stroke}
            d="M128 400 L124 220 M152 400 L146 222 M110 400 q18 -10 52 0"
          />
          <path
            {...fine}
            d="M132 380 q4 -30 0 -60 M142 350 q-3 -30 0 -60 M135 270 L95 220 M138 250 L180 210"
          />
          <path
            {...solid}
            d="M25 200 q-30 -70 40 -100 q20 -80 100 -60 q80 -10 80 70 q40 50 -10 90 q-40 40 -110 20 q-70 20 -100 -20z"
          />
          <path
            {...fine}
            d="M50 150 q12 -10 24 0 M100 90 q12 -10 24 0 M170 110 q12 -10 24 0 M140 160 q12 -10 24 0 M70 200 q10 -8 20 0 M200 170 q10 -8 20 0 M120 60 q10 -8 20 0"
          />
          <path
            {...shade}
            d="M200 120 q40 50 -10 90 q-40 40 -110 20 q60 -10 90 -50 q20 -30 30 -60z"
          />
        </>
      );
    case "grass":
      return (
        <path
          {...stroke}
          d="M20 40 l10 -30 l8 30 M45 40 l12 -36 l6 36 M70 40 l8 -24 l10 24 M8 40 l4 -14 l4 14 M88 40 l6 -18 l4 18"
        />
      );
  }
}

/** 단계마다 바깥쪽을 채우는 작은 소품. */
const FILL: Kind[][] = [
  ["bush", "grass", "tree"],
  ["bush", "flowerbed", "grass"],
  ["lamp", "bush", "bench"],
  ["bush", "grass", "bench"],
  ["rock", "grass", "pine"],
  ["rock", "pine", "grass"],
  ["grass", "grass"],
];

type Prop = { key: string; kind: Kind; x: number; z: number };

/** 먼 배경(지평선 위·아래): 단계마다 하나, 바뀔 때 겹쳐 바뀐다. 멀어서 가는 선(--qw 0.9px)과 옅은 빗금. */
function Far({ i, w, hy }: { i: number; w: number; hy: number }) {
  const c = w / 2;
  const g = (d: string) => <path {...stroke} d={d} />;
  const f = (d: string) => <path {...fine} d={d} />;
  const sh = (d: string) => <path {...shade} opacity={0.35} d={d} />;
  switch (i) {
    case 0:
      // 놀이터: 언덕·해·구름, 모래밭 점, 먼 나무 군집
      return (
        <>
          {g(
            `M0 ${hy} q${w * 0.2} -26 ${w * 0.4} -6 q${w * 0.2} -24 ${w * 0.6} 4`,
          )}
          {sh(
            `M${w * 0.4} ${hy - 6} q${w * 0.2} -24 ${w * 0.6} 4 L${w} ${hy} z`,
          )}
          <circle {...stroke} cx={w * 0.8} cy={hy - 60} r={14} />
          {f(
            `M${w * 0.8 - 22} ${hy - 60} h-6 M${w * 0.8 + 22} ${hy - 60} h6 M${w * 0.8} ${hy - 82} v-6 M${w * 0.8 - 16} ${hy - 76} l-4 -4 M${w * 0.8 + 16} ${hy - 76} l4 -4`,
          )}
          {g(`M${w * 0.18} ${hy - 70} q4 -10 16 -6 q8 -8 18 0 q10 2 4 8z`)}
          {f(`M${w * 0.2} ${hy - 66} q8 -3 16 0`)}
          {f(
            `M${w * 0.1} ${hy - 6} q4 -12 10 -12 q6 0 8 12 M${w * 0.26} ${hy - 10} q4 -10 9 -10 q5 0 7 10 M${w * 0.68} ${hy - 4} q3 -9 8 -9 q5 0 6 9`,
          )}
          <path
            {...fine}
            strokeDasharray="1 7"
            d={`M${w * 0.05} ${hy + 14} q${w * 0.2} 6 ${w * 0.4} 0 M${w * 0.58} ${hy + 18} q${w * 0.18} 5 ${w * 0.36} 0`}
          />
        </>
      );
    case 1:
      // 학교: 먼 건물(창 격자)·교문·운동장 선
      return (
        <>
          {g(
            `M0 ${hy} q${w * 0.25} -14 ${w * 0.5} 0 q${w * 0.25} -14 ${w * 0.5} 0`,
          )}
          {g(`M${c - 44} ${hy} v-30 l44 -18 l44 18 v30`)}
          {f(
            `${[-34, -20, 12, 26].map((x) => `M${c + x} ${hy - 22} h8 v7 h-8z M${c + x + 4} ${hy - 22} v7`).join(" ")} M${c - 5} ${hy} v-12 h10 v12 M${c} ${hy - 40} m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0`,
          )}
          {g(
            `M${w * 0.12} ${hy} v-22 M${w * 0.22} ${hy} v-22 M${w * 0.78} ${hy} v-22 M${w * 0.88} ${hy} v-22`,
          )}
          {f(
            `M${w * 0.12} ${hy - 18} h${w * 0.1} M${w * 0.78} ${hy - 18} h${w * 0.1}`,
          )}
          <path
            {...fine}
            strokeDasharray="4 5"
            d={`M${w * 0.05} ${hy + 10} q${w * 0.45} 10 ${w * 0.9} 0`}
          />
          {sh(`M${c + 24} ${hy - 22} l20 8 v14 h-20z`)}
        </>
      );
    case 2:
      // 거리: 빌딩 창·간판 틀·전깃줄
      return (
        <>
          {g(
            [0.04, 0.13, 0.21, 0.3, 0.62, 0.7, 0.8, 0.9]
              .map(
                (p, k) =>
                  `M${w * p} ${hy} v-${22 + ((k * 7) % 26)} h${w * 0.07} v${22 + ((k * 7) % 26)}`,
              )
              .join(" "),
          )}
          {f(
            [0.04, 0.13, 0.21, 0.3, 0.62, 0.7, 0.8, 0.9]
              .flatMap((p, k) =>
                Array.from(
                  { length: 3 },
                  (_, r) =>
                    `M${w * p + 4} ${hy - 8 - r * 7 - ((k * 3) % 5)} h${w * 0.07 - 8}`,
                ),
              )
              .join(" "),
          )}
          {g(
            `M${w * 0.33} ${hy - 30} h18 v9 h-18z M${w * 0.6} ${hy - 26} h14 v8 h-14z`,
          )}
          {f(
            `M0 ${hy - 70} q${w * 0.25} 14 ${w * 0.5} 4 q${w * 0.25} -10 ${w * 0.5} 6 M0 ${hy - 62} q${w * 0.3} 14 ${w * 0.55} 6 q${w * 0.2} -6 ${w * 0.45} 2`,
          )}
          {g(`M${w * 0.5} ${hy - 76} v76`)}
          {sh(`M${w * 0.7} ${hy} v-${22 + 9} h${w * 0.07} v${22 + 9}z`)}
        </>
      );
    case 3:
      // 골목: 지붕(기와 줄)·창가 화분·빨랫줄
      return (
        <>
          {g(
            [0.06, 0.2, 0.66, 0.8]
              .map((p) => `M${w * p} ${hy} v-14 l16 -13 l16 13 v14`)
              .join(" "),
          )}
          {f(
            [0.06, 0.2, 0.66, 0.8]
              .map(
                (p) =>
                  `M${w * p + 4} ${hy - 17} q12 3 24 0 M${w * p + 9} ${hy - 22} q7 2 14 0 M${w * p + 10} ${hy - 9} h7 v6 h-7z`,
              )
              .join(" "),
          )}
          {f(`M${w * 0.33} ${hy - 30} q${w * 0.17} 10 ${w * 0.34} 0`)}
          {g(`M${w * 0.33} ${hy} v-34 M${w * 0.67} ${hy} v-34`)}
          {f(
            `M${w * 0.4} ${hy - 26} h6 v8 h-6z M${w * 0.5} ${hy - 25} h8 l-2 8 h-4z M${w * 0.58} ${hy - 26} h5 v6 h-5z`,
          )}
        </>
      );
    case 4:
      // 갈림길: 두 갈래 길, 비구름(빗금)
      return (
        <>
          {g(
            `M${c} ${hy} q-${w * 0.15} -4 -${w * 0.42} -10 M${c} ${hy} q${w * 0.15} -4 ${w * 0.42} -10`,
          )}
          {f(
            `M${c} ${hy} q-${w * 0.12} -1 -${w * 0.42} -4 M${c} ${hy} q${w * 0.12} -1 ${w * 0.42} -4`,
          )}
          {g(
            `M${w * 0.66} ${hy - 44} q-3 -14 12 -14 q8 -12 22 -2 q14 0 10 14z`,
          )}
          {sh(`M${w * 0.66} ${hy - 44} q2 -6 8 -6 q20 2 36 6z`)}
          {f(
            `M${w * 0.7} ${hy - 38} l-3 8 M${w * 0.74} ${hy - 38} l-3 8 M${w * 0.78} ${hy - 38} l-3 8 M${w * 0.82} ${hy - 38} l-3 8 M${w * 0.72} ${hy - 26} l-2 6 M${w * 0.8} ${hy - 26} l-2 6`,
          )}
          {f(
            `M${w * 0.12} ${hy - 4} l3 -7 l3 7 M${w * 0.16} ${hy - 4} l2 -5 l3 5 M${w * 0.86} ${hy - 6} l3 -8 l3 8`,
          )}
        </>
      );
    case 5:
      // 산길: 먼 산 두 겹(멀수록 옅게), 바위 결
      return (
        <>
          <path
            {...fine}
            strokeOpacity={0.6}
            d={`M0 ${hy - 20} L${w * 0.12} ${hy - 62} L${w * 0.26} ${hy - 40} L${w * 0.42} ${hy - 86} L${w * 0.6} ${hy - 50} L${w * 0.78} ${hy - 74} L${w} ${hy - 30}`}
          />
          {g(
            `M0 ${hy} L${w * 0.18} ${hy - 50} L${w * 0.3} ${hy - 26} L${w * 0.5} ${hy - 70} L${w * 0.72} ${hy - 30} L${w * 0.84} ${hy - 46} L${w} ${hy - 10}`,
          )}
          {sh(
            `M${w * 0.5} ${hy - 70} L${w * 0.72} ${hy - 30} L${w * 0.84} ${hy - 46} L${w} ${hy - 10} L${w} ${hy} L${w * 0.55} ${hy}z`,
          )}
          {f(
            `M${w * 0.5} ${hy - 70} l-6 16 l8 10 M${w * 0.18} ${hy - 50} l4 14 M${w * 0.84} ${hy - 46} l-4 12`,
          )}
          {f(
            `M${w * 0.42} ${hy - 86} l-4 8 l5 -2 l3 6 M${w * 0.12} ${hy - 62} l-3 6 l4 -1`,
          )}
        </>
      );
    default:
      // 노을: 해·햇살 빗금·구름 결
      return (
        <>
          <path {...stroke} d={`M${c - 40} ${hy} a40 40 0 0 1 80 0`} />
          {sh(`M${c - 40} ${hy} a40 40 0 0 1 80 0z`)}
          {g(
            `M${c} ${hy - 56} v-12 M${c - 52} ${hy - 26} l-12 -6 M${c + 52} ${hy - 26} l12 -6 M${c - 38} ${hy - 46} l-8 -9 M${c + 38} ${hy - 46} l8 -9`,
          )}
          {f(
            `M${c - 20} ${hy - 52} l-3 -10 M${c + 20} ${hy - 52} l3 -10 M${c - 50} ${hy - 12} l-14 -2 M${c + 50} ${hy - 12} l14 -2`,
          )}
          {g(
            `M${w * 0.08} ${hy - 76} q10 -8 22 -2 q12 -8 26 0 q8 0 4 6 h-50z M${w * 0.7} ${hy - 92} q8 -6 18 -1 q10 -6 20 0 q6 0 3 5 h-40z`,
          )}
          {f(
            `M${w * 0.1} ${hy - 72} q20 -3 44 0 M${w * 0.72} ${hy - 88} q16 -2 34 0`,
          )}
          {f(
            `M${w * 0.2} ${hy - 110} q5 -6 10 0 q5 -6 10 0 M${w * 0.75} ${hy - 120} q4 -5 8 0 q4 -5 8 0`,
          )}
        </>
      );
  }
}

type Props = {
  /** 걸음(카드)마다 단계 번호. */
  stageOf: number[];
  /** 지금까지 넘긴 카드 수. */
  steps: number;
  /** 앞으로 걸을 때 출발을 늦추는 시간(ms): 캐릭터 몸짓이 끝난 뒤 걷기. */
  walkDelay?: number;
  /** 바뀌면 걷기 대기(walkDelay)를 건너뛰고 바로 걷는다. */
  skip?: number;
};

export function DepthScene({ stageOf, steps, walkDelay = 0, skip = 0 }: Props) {
  const pending = useRef<(() => void) | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const els = useRef<(HTMLDivElement | null)[]>([]);
  const cam = useRef(steps * STEP_Z);
  const uid = useId().replace(/:/g, "");
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  const total = stageOf.length;
  const props = useMemo<Prop[]>(() => {
    const out: Prop[] = [];
    for (let i = 0; i < total + 5; i++) {
      const stage = i < total ? stageOf[i] : SETS.length - 1;
      const [left, right] = SETS[stage];
      const at = i * STEP_Z;
      const l = left[i % left.length];
      const r = right[i % right.length];
      out.push({
        key: `l${i}`,
        kind: l,
        x: -(ROAD + 0.5 + SIZE[l][0] / 2),
        z: at + 3,
      });
      out.push({
        key: `r${i}`,
        kind: r,
        x: ROAD + 0.5 + SIZE[r][0] / 2,
        z: at + 4.5,
      });
      // 바깥쪽 덤불·풀·바위(장면을 채우는 작은 소품, 걸음마다 좌우 하나씩)
      const fl = FILL[stage][i % FILL[stage].length];
      const fr = FILL[stage][(i + 1) % FILL[stage].length];
      out.push({
        key: `fl${i}`,
        kind: fl,
        x: -(ROAD + 3.4 + SIZE[fl][0] / 2),
        z: at + 1.4,
      });
      out.push({
        key: `fr${i}`,
        kind: fr,
        x: ROAD + 3.6 + SIZE[fr][0] / 2,
        z: at + 0.6,
      });
    }
    // 먼 것부터 그려 가까운 것이 위에 오게
    return out.sort((a, b) => b.z - a.z);
  }, [stageOf, total]);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(() =>
      setSize({ w: el.clientWidth, h: el.clientHeight }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const view = size && {
    ...size,
    f: Math.min(size.w, size.h) * 0.56,
    hy: size.h * 0.36,
  };

  // 걷기 rAF는 걸음이 바뀔 때 만든 함수라, 그사이 장면 칸 크기가 바뀌면(마지막 카드 → 결말의 낮은 칸) 옛 크기로 그린다 → 늘 지금 크기를 읽게
  const vref = useRef(view);
  useLayoutEffect(() => {
    vref.current = view;
  });
  const span = Math.max(1, total * STEP_Z);
  /** 카메라 깊이 camZ에서 미지의 끝 경계가 놓인 깊이(카메라로부터). */
  const endDepth = (camZ: number) => {
    const v = vref.current;
    return v ? (v.f * EYE) / (endFrac(camZ / span) * (v.h - v.hy)) : FAR;
  };
  const endRef = useRef<SVGGElement>(null);
  /** 미지의 끝(안개 벽) 아랫가장자리를 카메라 깊이에 맞춰 옮긴다. */
  const placeEnd = (camZ: number) => {
    const v = vref.current;
    if (!v || !endRef.current) return;
    const y = v.hy + endFrac(camZ / span) * (v.h - v.hy);
    const u = (y - v.hy) / EYE; // 그 깊이에서 월드 1단위 = u px
    endRef.current.setAttribute(
      "transform",
      `translate(${(v.w / 2).toFixed(1)} ${y.toFixed(1)}) scale(${u.toFixed(3)})`,
    );
  };

  /** 카메라 깊이 camZ에서 소품 하나의 transform·opacity. */
  const place = (p: Prop, camZ: number, el: HTMLDivElement) => {
    const v = vref.current;
    if (!v) return;
    const d = p.z - camZ;
    if (d < NEAR || d > FAR) {
      if (el.style.display !== "none") el.style.display = "none";
      return;
    }
    // 미지의 끝 너머 중 터널 입구 안에 들어오는 것만 그리지 않는다(양옆 배경은 그대로, 끝 경계에서 한 걸음 사이에 옅어짐)
    const dEnd = endDepth(camZ);
    const inside = Math.abs(p.x) < TUNNEL_HALF * 1.2 * (d / dEnd);
    const veil = inside ? Math.min(1, Math.max(0, (dEnd - d) / 2.5)) : 1;
    if (veil <= 0) {
      if (el.style.display !== "none") el.style.display = "none";
      return;
    }
    if (el.style.display === "none") el.style.display = "";
    const s = v.f / d;
    const x = v.w / 2 + p.x * s;
    const y = v.hy + EYE * s;
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%) scale(${(s / 100).toFixed(4)})`;
    // 대기 원근: 멀수록 옅고(투명도) 가늘게(선 굵기). 굵기는 0.1px 단위로만 바꿔 다시 그리는 횟수를 줄인다
    el.style.opacity = (
      Math.min(1, (FAR - d) / 8, 0.4 + 0.6 * (1 - d / FAR) ** 1.5) * veil
    ).toFixed(2);
    // 연필 소묘(SKETCH)면 0.3px 단위로: 굵기가 바뀔 때마다 그 소품을 필터째 다시 그려서(래스터) 횟수를 줄인다(12/11 측정)
    const qw = (Math.round(Math.min(2.2, 0.5 + s / 140) / QW_STEP) * QW_STEP).toFixed(1);
    if (el.dataset.qw !== qw) {
      el.dataset.qw = qw;
      el.style.setProperty("--qw", `${qw}px`);
    }
  };

  // 크기가 정해지면 지금 자리로 놓기
  useLayoutEffect(() => {
    props.forEach(
      (p, i) => els.current[i] && place(p, cam.current, els.current[i]!),
    );
    placeEnd(cam.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view?.w, view?.h, props]);

  // 걸음: 카메라를 한 걸음 안쪽으로(WALK_MS ease-in-out) + 아주 약한 위아래 흔들림 두 번
  useEffect(() => {
    const target = steps * STEP_Z;
    const from = cam.current;
    if (from === target) return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduce || !view) {
      cam.current = target;
      props.forEach(
        (p, i) => els.current[i] && place(p, target, els.current[i]!),
      );
      placeEnd(target);
      return;
    }
    const r = root.current!;
    let raf = 0;
    let t0 = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / WALK_MS);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      cam.current = from + (target - from) * e;
      props.forEach(
        (p, i) => els.current[i] && place(p, cam.current, els.current[i]!),
      );
      placeEnd(cam.current);
      if (t < 1) raf = requestAnimationFrame(tick);
      else pending.current = null;
    };
    const go = () => {
      r.classList.remove("quick-step");
      void r.offsetWidth;
      r.classList.add("quick-step");
      t0 = performance.now();
      raf = requestAnimationFrame(tick);
    };
    // 건너뛰기(화면 누름·다음 넘김): 걷기 전이든 걷는 중이든 걸음 끝 자리로 바로(12/10: 카드는 걷기가 끝난 뒤에 뜨므로)
    let timer = 0;
    pending.current = () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      r.classList.remove("quick-step");
      pending.current = null;
      cam.current = target;
      props.forEach(
        (p, i) => els.current[i] && place(p, target, els.current[i]!),
      );
      placeEnd(target);
    };
    if (target > from && walkDelay) timer = window.setTimeout(go, walkDelay);
    else go();
    return () => {
      pending.current = null;
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps]);

  useEffect(() => {
    if (skip) pending.current?.();
  }, [skip]);

  const stage = steps < total ? stageOf[steps] : SETS.length - 1;
  const roadBottom = view ? (view.f * EYE) / (view.h - view.hy) : 1;

  return (
    <div
      ref={root}
      aria-hidden
      className="quick-paper absolute inset-0 overflow-hidden text-muted"
      data-stage={stage}
    >
      {view && (
        <div className="quick-world absolute inset-0">
          <svg
            className="absolute inset-0"
            width={view.w}
            height={view.h}
            style={{ "--qw": "0.9px", ...(SKETCH ? { willChange: "transform" } : {}) } as React.CSSProperties}
          >
            {/* 연필 소묘 필터(SKETCH)는 움직이지 않는 배경 묶음에만 한 번: 먼 배경·지평선·길·풀 자국.
                매 프레임 옮겨지는 터널 입구는 아래 다른 svg로 떼어, 이 svg는 자기 층(will-change)에서 한 번만 그려지게(걷는 동안 필터를 다시 돌리지 않음) */}
            <g {...sketch("scene")}>
            {SETS.map((_, i) => (
              <g
                key={i}
                className="quick-far"
                style={{ opacity: i === stage ? 1 : 0 }}
              >
                <Far i={i} w={view.w} hy={view.hy} />
              </g>
            ))}
            {/* 지평선과 길. 12/10 사용자 "소실점이 너무 뚜렷함 → 끝으로 갈수록 흐려지게": 두 선이 한 점에서 만나는 삼각형 대신
                멀수록 가늘어지는(쐐기 모양 면) · 옅어지는(아래 진하고 지평선에서 0인 그라데이션) 선, 소실점 둘레엔 종이색 흐림 */}
            <defs>
              <linearGradient
                id={`${uid}-road`}
                gradientUnits="userSpaceOnUse"
                x1={0}
                y1={view.h}
                x2={0}
                y2={view.hy}
              >
                <stop offset={0} stopColor="currentColor" stopOpacity={1} />
                <stop offset={0.5} stopColor="currentColor" stopOpacity={0.8} />
                <stop
                  offset={0.85}
                  stopColor="currentColor"
                  stopOpacity={0.25}
                />
                <stop offset={1} stopColor="currentColor" stopOpacity={0} />
              </linearGradient>
              <radialGradient id={`${uid}-haze`}>
                <stop offset={0} stopColor="var(--bg)" stopOpacity={0.95} />
                <stop offset={1} stopColor="var(--bg)" stopOpacity={0} />
              </radialGradient>
              <radialGradient id={`${uid}-glow`}>
                <stop
                  offset={0.45}
                  stopColor="var(--quick-end)"
                  stopOpacity={0.85}
                />
                <stop offset={1} stopColor="var(--quick-end)" stopOpacity={0} />
              </radialGradient>
              <filter
                id={`${uid}-soft`}
                x="-50%"
                y="-50%"
                width="200%"
                height="200%"
              >
                <feGaussianBlur stdDeviation={0.12} />
              </filter>
            </defs>
            <path
              {...stroke}
              d={`M0 ${view.hy} L${view.w} ${view.hy}`}
              strokeDasharray="2 6"
            />
            <path
              fill={`url(#${uid}-road)`}
              d={[-1, 1]
                .map((side) => {
                  const x = view.w / 2 + (side * ROAD * view.f) / roadBottom;
                  const c = view.w / 2;
                  return `M${x - 0.9} ${view.h} L${x + 0.9} ${view.h} L${c + side * 0.4 + 0.12} ${view.hy} L${c + side * 0.4 - 0.12} ${view.hy}z`;
                })
                .join(" ")}
            />
            <ellipse
              cx={view.w / 2}
              cy={view.hy}
              rx={view.w * 0.2}
              ry={16}
              fill={`url(#${uid}-haze)`}
            />
            {/* 길가 풀 자국·자갈(가까울수록 굵게) */}
            <path
              {...fine}
              style={{ strokeWidth: 1 }}
              d={[0.55, 0.7, 0.82, 0.92]
                .map((t) => {
                  const y = view.hy + (view.h - view.hy) * t;
                  const x = ((ROAD * view.f) / roadBottom) * t;
                  return `M${view.w / 2 - x - 6} ${y} l3 -${6 * t} l2 ${6 * t} M${view.w / 2 + x + 8} ${y + 4} l3 -${7 * t} l2 ${7 * t}`;
                })
                .join(" ")}
            />
            </g>
          </svg>
          <svg
            className="absolute inset-0"
            width={view.w}
            height={view.h}
            style={{ "--qw": "0.9px" } as React.CSSProperties}
          >
            {/* 미지의 끝(사용자 12/10 → 12/11 터널): 길이 들어가는 가운데에 둥근 입구, 안은 아직 그려지지 않은 밝은 빛.
                무엇인지 그리지 않는다. 가장자리는 부드럽게 번지고 연필 점선 아치 하나로만 입구를 비칠 뿐, 진행할수록 커지며 다가온다(placeEnd).
                양옆 배경(집·나무·산)은 그대로 */}
            <g ref={endRef} data-quick-end>
              <g style={{ opacity: "var(--quick-end-o)" }}>
                <ellipse
                  cx={0}
                  cy={-TUNNEL_H * 0.5}
                  rx={TUNNEL_HALF * 1.9}
                  ry={TUNNEL_H * 0.95}
                  fill={`url(#${uid}-glow)`}
                />
                <path
                  fill="var(--quick-end)"
                  filter={`url(#${uid}-soft)`}
                  d={`M${-TUNNEL_HALF} 0.2 V${-(TUNNEL_H - TUNNEL_HALF)} A${TUNNEL_HALF} ${TUNNEL_HALF} 0 0 1 ${TUNNEL_HALF} ${-(TUNNEL_H - TUNNEL_HALF)} V0.2 Z`}
                />
              </g>
              <path
                {...fine}
                vectorEffect="non-scaling-stroke"
                style={{ strokeWidth: 0.9, opacity: 0.55 }}
                strokeDasharray="1 6"
                d={`M${-TUNNEL_HALF * 1.08} 0 V${-(TUNNEL_H - TUNNEL_HALF)} A${TUNNEL_HALF * 1.08} ${TUNNEL_HALF * 1.08} 0 0 1 ${TUNNEL_HALF * 1.08} ${-(TUNNEL_H - TUNNEL_HALF)} V0`}
              />
            </g>
          </svg>
          {props.map((p, i) => {
            const [w, h] = SIZE[p.kind];
            return (
              <div
                key={p.key}
                ref={(el) => {
                  els.current[i] = el;
                }}
                className="absolute top-0 left-0 origin-bottom"
                style={{ width: w * 100, height: h * 100, display: "none" }}
                data-kind={p.kind}
              >
                <svg
                  width={w * 100}
                  height={h * 100}
                  viewBox={`0 0 ${w * 100} ${h * 100}`}
                  overflow="visible"
                >
                  <g {...sketch("prop")}>
                    <Art kind={p.kind} />
                  </g>
                </svg>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
