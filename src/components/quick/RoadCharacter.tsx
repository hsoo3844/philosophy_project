"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { WalkerState } from "@/lib/quick/flow";
import { changedSlots, lookKey, type Look, type Slot } from "@/lib/quick/look";
import { ageForm, type AgeForm } from "@/lib/quick/age";
import {
  CARD_AFTER_MS,
  FADE_MS,
  STORY_HOLD_MS,
  FRAME_MS,
  MOVE_MS,
  POSES,
  POSE_MS,
  SIDE_FLOOR,
  SIDE_K,
  STILL_MS,
  TURN_MS,
  type Actor,
  type Extra,
  type Pose,
  type PoseFrame,
  type SceneProps,
} from "@/lib/quick/poses";
import { BODY_FX, F, FRONT, HAND_FX, L } from "@/lib/quick/scenes/props";
import { sketch, SKETCH, toneFill } from "@/lib/quick/style";
import { SketchFilters, SketchHatches } from "./SketchDefs";

export { CARD_AFTER_MS, POSE_MS, STILL_MS, STORY_HOLD_MS, TURN_MS };

/**
 * 길 위 캐릭터(사용자 12/8): 고른 답의 이야기에 나온 물건·흔적을 지닌 사람(look.ts).
 * 연필 일러스트 뒷모습 상반신: 머리카락 결·귀·목선·어깨 굴곡·옷 주름과 솔기, 바깥선 굵게·안쪽 가늘게, 빗금(해칭) 명암.
 * 자연스러운 사람 비율(머리 약 1/7.5). 허리 아래는 장면 아래 가장자리에서 잘린다. 자체 그림(특정 작품 화풍을 따르지 않음).
 * 걸음마다 어깨·머리 흔들림 두 번 + 팔·다리 2프레임(quick-walking, WALK_MS 0.7초), 바뀐 부위 자리만 반짝(opacity). 동작 줄이기면 선 모습만.
 * 나이(age.ts): 카드마다 키·머리 비율·어깨·머리카락·기본 옷·굽은 등이 바뀌고 걷는 동안 서서히 변한다(transform 전환).
 * 넘긴 직후엔 옆모습으로 돌아서 그 답의 결과 이야기를 두 장면 컷으로 연기(poses.ts, POSE_MS), 다시 뒷모습으로 돌아 걷는다.
 */

const OUT = 0.75;
const IN = 0.4;
const ln = (w = OUT) =>
  ({
    fill: "none",
    stroke: "currentColor",
    strokeWidth: w,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  }) as const;
const pp = (w = OUT) => ({ ...ln(w), fill: "var(--bg)" }) as const;
/** 회색 칠: 연필 소묘(SKETCH)면 해칭·교차 해칭, 아니면 단색(style.ts toneFill). */
const lead = (o: number, w = IN) => ({ ...ln(w), ...toneFill(o) }) as const;

/** 손 자리(주인공 좌표). */
const HAND = { R: [15, 64], L: [-15, 64] } as const;
const HOLD: [number, number] = [-17.5, 60];

/** 부위마다 반짝임 자리. */
const ANCHOR: Record<Slot, [number, number]> = {
  hair: [0, 8],
  pattern: [0, 50],
  fx: [-20, 14],
  head: [0, 5],
  neck: [0, 28],
  top: [0, 46],
  arm: [14, 42],
  back: [0, 40],
  handR: [19, 62],
  handL: [-19, 62],
  companion: [-28, 30],
};

/** 빗금 채움(문서에 한 번, QuickDefs). */
const HATCH = "url(#qh-ink)";

export function QuickDefs() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <defs>
        <pattern
          id="qh-ink"
          width="1.6"
          height="1.6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(40)"
        >
          <path d="M0 0 V1.6" stroke="var(--ink)" strokeWidth="0.35" />
        </pattern>
        <pattern
          id="qh-muted"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(40)"
        >
          <path d="M0 0 V6" stroke="var(--muted)" strokeWidth="1.2" />
        </pattern>
        {SKETCH && (
          <>
            <SketchFilters />
            <SketchHatches />
          </>
        )}
      </defs>
    </svg>
  );
}

const TORSO =
  "M-11 30 C-13 31 -13.6 34 -12.6 40 L-11 56 L-12 82 L12 82 L11 56 L12.6 40 C13.6 34 13 31 11 30 Q6 27.6 3.6 27 Q0 28 -3.6 27 Q-6 27.6 -11 30 Z";

function Hair({ kind, ink }: { kind: string; ink: number }) {
  const o = ink;
  const cap =
    "M-6.3 18 Q-6.8 9.4 0 9.5 Q6.8 9.4 6.3 18 Q5.2 21.6 3 22.4 Q0 23.1 -3 22.4 Q-5.2 21.6 -6.3 18 Z";
  const strands = (n: number[], to = 22) =>
    n
      .map(
        (x) =>
          `M${x * 0.25} 10 Q${x * 0.8} ${14} ${x} ${to - Math.abs(x) * 0.5}`,
      )
      .join(" ");
  switch (kind) {
    case "neat":
      return (
        <>
          <path {...lead(o, OUT)} d={cap} />
          <path
            {...ln(IN)}
            d={`M-2 9.8 Q-2.4 13 -2 15 ${[-6, -4.5, -3].map((x) => `M-2 10.5 Q${x} 13 ${x - 0.3} 20`).join(" ")} ${[0, 2, 4, 5.6].map((x) => `M-1.6 10 Q${x} 12 ${x} 21`).join(" ")}`}
          />
        </>
      );
    case "curly":
      return (
        <>
          <path
            {...lead(o, OUT)}
            d="M-6.6 19 q-1.6 -2.6 -0.4 -4.6 q-1 -3.6 1.8 -4.8 q0.6 -3 4 -2.6 q2.6 -1.8 5 0.6 q3.4 -0.2 3 3.4 q2 2.4 0 5 q0.6 3 -1.6 4 q-1.8 2.2 -4 1.6 q-2.2 1 -4.4 0 q-2.6 0.6 -3.4 -2.6z"
          />
          <path
            {...ln(IN)}
            d="M-3.6999999999999997 11.6 a0.9 0.9 0 1 1 -1.8 0 a0.9 0.9 0 1 1 1.8 0 M-0.9 10.6 a0.9 0.9 0 1 1 -1.8 0 a0.9 0.9 0 1 1 1.8 0 M2.1 10.4 a0.9 0.9 0 1 1 -1.8 0 a0.9 0.9 0 1 1 1.8 0 M4.9 11.8 a0.9 0.9 0 1 1 -1.8 0 a0.9 0.9 0 1 1 1.8 0 M-4.5 14.6 a0.9 0.9 0 1 1 -1.8 0 a0.9 0.9 0 1 1 1.8 0 M-1.7000000000000002 13.6 a0.9 0.9 0 1 1 -1.8 0 a0.9 0.9 0 1 1 1.8 0 M1.3 13.4 a0.9 0.9 0 1 1 -1.8 0 a0.9 0.9 0 1 1 1.8 0 M4.1000000000000005 14.4 a0.9 0.9 0 1 1 -1.8 0 a0.9 0.9 0 1 1 1.8 0 M6.300000000000001 16 a0.9 0.9 0 1 1 -1.8 0 a0.9 0.9 0 1 1 1.8 0 M-3.3000000000000003 17.4 a0.9 0.9 0 1 1 -1.8 0 a0.9 0.9 0 1 1 1.8 0 M-0.29999999999999993 16.8 a0.9 0.9 0 1 1 -1.8 0 a0.9 0.9 0 1 1 1.8 0 M2.7 17.2 a0.9 0.9 0 1 1 -1.8 0 a0.9 0.9 0 1 1 1.8 0 M5.300000000000001 19 a0.9 0.9 0 1 1 -1.8 0 a0.9 0.9 0 1 1 1.8 0 M-4.3 20 a0.9 0.9 0 1 1 -1.8 0 a0.9 0.9 0 1 1 1.8 0 M-1.3000000000000003 20.4 a0.9 0.9 0 1 1 -1.8 0 a0.9 0.9 0 1 1 1.8 0 M1.9 20.6 a0.9 0.9 0 1 1 -1.8 0 a0.9 0.9 0 1 1 1.8 0"
          />
        </>
      );
    case "short":
      return (
        <>
          <path
            {...lead(o, OUT)}
            d="M-6.2 17 Q-6.6 9.4 0 9.5 Q6.6 9.4 6.2 17 Q3 18.6 0 18.6 Q-3 18.6 -6.2 17 Z"
          />
          <path
            {...ln(IN)}
            d={`${[-4, -2, 0, 2, 4].map((x) => `M${x * 0.5} 10 l${x * 0.4} 7.6`).join(" ")} M-2 9.6 l-0.6 -1.4 M1 9.4 l0.4 -1.6 M3 9.8 l1 -1.2`}
          />
          <path fill={HATCH} d="M-3 19 Q0 20 3 19 L3 22 Q0 23 -3 22z" />
        </>
      );
    case "messy":
      return (
        <>
          <path {...lead(o, OUT)} d={cap} />
          <path
            {...ln(IN)}
            d={`${strands([-6, -3.5, -1, 1.5, 4, 6])} M-5 12 q-3 -1 -4 -3 M4 11 q2 -3 4.4 -3.6 M0 9.6 q1 -2 0 -3.6 M6 15 q2.4 0 3.4 1.6 M-6 17 q-2 0.6 -2.6 2`}
          />
        </>
      );
    case "bun":
      return (
        <>
          <path {...lead(o, OUT)} d={cap} />
          <path
            {...ln(IN)}
            d="M-6 18 Q-4 12 -1 9.6 M6 18 Q4 12 1 9.6 M-3.4 21.6 Q-2 14 -0.6 9.6 M3.4 21.6 Q2 14 0.6 9.6 M0 22.6 V10"
          />
          <circle {...lead(o, OUT)} cx={0} cy={8.2} r={3} />
          <path {...ln(IN)} d="M-1.6 7.4 q1.6 -1.6 3 0.2 q-0.4 1.8 -1.8 1.4" />
        </>
      );
    case "crop":
      return (
        <>
          <path
            {...lead(o * 0.5, IN)}
            d="M-6 17 Q-6.4 9.6 0 9.6 Q6.4 9.6 6 17 Q0 19 -6 17 Z"
          />
          <path
            fill={HATCH}
            opacity={0.35}
            d="M-5.6 16 Q-6 10 0 10 Q6 10 5.6 16 Q0 18 -5.6 16 Z"
          />
        </>
      );
    case "bob":
      return (
        <>
          <path
            {...lead(o, OUT)}
            d="M-7.2 23.5 Q-8 9 0 9.3 Q8 9 7.2 23.5 Q5 24.4 3 23.4 Q0 24.4 -3 23.4 Q-5 24.4 -7.2 23.5 Z"
          />
          <path
            {...ln(IN)}
            d={[-6, -4, -2, 0, 2, 4, 6]
              .map((x) => `M${x * 0.3} 10 Q${x * 0.9} 15 ${x * 1.05} 23.4`)
              .join(" ")}
          />
        </>
      );
    case "kid":
      // 아이: 동그란 짧은 머리 + 정수리 가마, 목덜미가 많이 보임
      return (
        <>
          <path
            {...lead(o, OUT)}
            d="M-6.4 18.4 Q-6.9 9.2 0 9.4 Q6.9 9.2 6.4 18.4 Q3 20 0 20 Q-3 20 -6.4 18.4 Z"
          />
          <path
            {...ln(IN)}
            d={`M0.4 11.4 q2 -0.4 1.6 1.6 q-1 1.2 -2.4 0 q-0.6 -1.4 1 -2 ${strands([-5, -2.6, 2.6, 5], 19)}`}
          />
        </>
      );
    case "thin":
      // 중년 이후: 정수리 숱이 줄어 두피가 보임, 짙기(ink)가 0이면 백발
      return (
        <>
          <path
            {...lead(o, OUT)}
            d="M-6.3 19 Q-6.8 11.6 -2.6 11 Q0 12.4 2.6 11 Q6.8 11.6 6.3 19 Q5.2 21.8 3 22.4 Q0 23.1 -3 22.4 Q-5.2 21.8 -6.3 19 Z"
          />
          <path
            {...ln(IN)}
            d={`${strands([-5.4, -3.6, 3.6, 5.4])} M-1.4 10.6 q1.4 -0.6 2.8 0`}
          />
        </>
      );
    default:
      return (
        <>
          <path {...lead(o, OUT)} d={cap} />
          <path {...ln(IN)} d={strands([-5.4, -3, -1, 1, 3, 5.4])} />
        </>
      );
  }
}

/** 몸통(셔츠 바탕): 등 솔기·어깨 요크·주름·밑단 바늘땀 + 오른쪽 그늘 빗금. */
function Torso({
  pattern,
  clip,
  base = "",
}: {
  pattern: string;
  clip: string;
  base?: string;
}) {
  return (
    <>
      <path {...pp()} d={TORSO} />
      <g clipPath={`url(#${clip})`}>
        <Pattern kind={pattern} />
        <Base kind={base} />
        <path
          fill={HATCH}
          opacity={0.55}
          d="M7 31 Q12.6 33 12.6 40 L11 56 L12 82 L8.4 82 Q9.6 56 7 31Z"
        />
      </g>
      <path
        {...ln(IN)}
        d="M-10.4 34.5 Q0 37 10.4 34.5 M0 37 V82 M-9 48 q2 3 1 7 M8.4 47 q-1.4 4 0.6 7.6 M-10.6 58 q3 1 5 0 M5 58.6 q3 1 5.6 -0.6 M-3 29 q3 1.4 6 0"
      />
    </>
  );
}

function Pattern({ kind }: { kind: string }) {
  const thin = { ...ln(0.3), strokeOpacity: 0.55 };
  switch (kind) {
    case "pinstripe":
      return (
        <path
          {...thin}
          d={[-9, -6, -3, 3, 6, 9].map((x) => `M${x} 28 V82`).join(" ")}
        />
      );
    case "stripe":
      return (
        <path
          {...thin}
          strokeWidth={0.5}
          d={[40, 46, 52, 64, 70].map((y) => `M-14 ${y} H14`).join(" ")}
        />
      );
    case "check":
      return (
        <path
          {...thin}
          d="M-14 42 H14 M-14 50 H14 M-14 64 H14 M-6 28 V82 M6 28 V82 M-14 43 H14 M-14 65 H14 M-5 28 V82 M7 28 V82"
        />
      );
    case "wave":
      return (
        <path
          {...thin}
          strokeWidth={0.45}
          d="M-14 44 q3.5 -2.5 7 0 t7 0 t7 0 t7 0 M-14 54 q3.5 -2.5 7 0 t7 0 t7 0 t7 0 M-14 64 q3.5 -2.5 7 0 t7 0 t7 0 t7 0"
        />
      );
    case "band":
      return (
        <path
          {...thin}
          strokeWidth={0.5}
          d="M-14 50 H14 M-14 52 H14 M-14 53.4 H14"
        />
      );
    case "patch":
      return (
        <path
          {...ln(IN)}
          d="M2 46 h6.4 v6.4 h-6.4z M2.8 45.2 v1 M4.8 45.2 v1 M6.8 45.2 v1 M2.8 52.4 v1 M4.8 52.4 v1 M6.8 52.4 v1 M-8 60 h4 v4 h-4z"
        />
      );
    case "dots":
      return (
        <g fill="currentColor" fillOpacity={0.4}>
          {[
            [-7, 40],
            [-1, 43],
            [5, 40],
            [-4, 49],
            [3, 51],
            [-8, 57],
            [8, 55],
            [-1, 60],
            [5, 64],
            [-6, 67],
          ].map(([x, y]) => (
            <circle key={`${x},${y}`} cx={x} cy={y} r={0.7} />
          ))}
        </g>
      );
    default:
      return null;
  }
}

/** 소매 하나: 어깨 → 팔꿈치 → 손을 두께 있는 관(바깥선 + 종이색 속)으로. 어떤 몸짓이든 손 자리만 주면 된다. */
function Sleeve({
  side,
  hand,
  swing = 0,
}: {
  side: 1 | -1;
  hand: readonly [number, number];
  swing?: number;
}) {
  const hx = hand[0];
  const hy = hand[1] + swing;
  const sx = side * 11.2;
  const sy = 31.4;
  const raised = hy < 40;
  const ex = (sx + hx) / 2 + side * (raised ? 4.6 : 2.2);
  const ey = (sy + hy) / 2 + (raised ? 2.4 : 0.6);
  const d = `M${sx} ${sy} L${ex.toFixed(1)} ${ey.toFixed(1)} L${hx} ${hy - 1.6}`;
  const vx = hx - ex;
  const vy = hy - 1.6 - ey;
  const len = Math.hypot(vx, vy) || 1;
  const cx = hx - (vx / len) * 3.4;
  const cy = hy - 1.6 - (vy / len) * 3.4;
  const px = (-vy / len) * 2.2;
  const py = (vx / len) * 2.2;
  return (
    <>
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth={5.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={d}
        fill="none"
        stroke="var(--bg)"
        strokeWidth={4.3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        {...ln(IN)}
        d={`M${(cx + px).toFixed(1)} ${(cy + py).toFixed(1)} L${(cx - px).toFixed(1)} ${(cy - py).toFixed(1)} M${(ex - side * 1.2).toFixed(1)} ${(ey - 1).toFixed(1)} q${side * 1.2} 1 ${side * 2.4} 0`}
      />
      <ellipse {...pp()} cx={hx} cy={hy - 1} rx={1.9} ry={2.4} />
    </>
  );
}

function Arms({
  look,
  frame,
  reach,
}: {
  look: Look;
  frame: 0 | 1 | 2;
  reach?: [number, number];
}) {
  const swing = (side: "R" | "L") =>
    frame === 0 ? 0 : (frame === 1) === (side === "R") ? -2.4 : 1.8;
  return (
    <>
      {reach ? (
        <Sleeve side={1} hand={reach} />
      ) : (
        <Sleeve side={1} hand={HAND.R} swing={swing("R")} />
      )}
      {look.handL === "hold" ? (
        <Sleeve side={-1} hand={HOLD} />
      ) : (
        <Sleeve side={-1} hand={HAND.L} swing={swing("L")} />
      )}
    </>
  );
}

export function HandItem({
  kind,
  at: [hx, hy],
}: {
  kind: string;
  at: readonly [number, number];
}) {
  const o = hx > 0 ? 1 : -1;
  const y = hy - 1;
  switch (kind) {
    case "candy":
      return (
        <>
          <path {...ln()} d={`M${hx} ${y} L${hx + o * 1.5} ${y - 11}`} />
          <path
            {...pp()}
            d={`M${hx + o * 1.5 - 3.4} ${y - 14} a3.4 3.4 0 0 1 6.8 0z`}
          />
          <path
            {...ln(IN)}
            d={`M${hx + o * 1.5 - 2.4} ${y - 14} q2.4 -2.6 4.8 0 M${hx + o * 1.5 - 1.2} ${y - 14} q1.2 -1.2 2.4 0`}
          />
        </>
      );
    case "magnifier":
      return (
        <>
          <path {...ln(1)} d={`M${hx} ${y + 1} L${hx + o * 3} ${y - 6}`} />
          <path
            {...ln(IN)}
            d={`M${hx + o * 0.7} ${y - 1} l${o * 1.6} 0.6 M${hx + o * 1.4} ${y - 3} l${o * 1.6} 0.6`}
          />
          <circle {...pp()} cx={hx + o * 4.6} cy={y - 10} r={4.2} />
          <circle {...ln(IN)} cx={hx + o * 4.6} cy={y - 10} r={3.2} />
          <path {...ln(0.3)} d={`M${hx + o * 3} ${y - 12} q1 -1 2.4 -0.6`} />
        </>
      );
    case "speech":
      return (
        <>
          <path {...pp()} d={`M${hx - 4.5} ${y - 13} h9 v12 h-9z`} />
          <path
            {...ln(IN)}
            d={`M${hx - 3} ${y - 10.6} h6 M${hx - 3} ${y - 8.6} h6 M${hx - 3} ${y - 6.6} h4.4 M${hx - 3} ${y - 4.6} h5.4 M${hx + 2.6} ${y - 13} l1.9 1.9`}
          />
        </>
      );
    case "book":
      return (
        <>
          <path {...pp()} d={`M${hx - 4} ${y - 4} h8.6 v12 h-8.6z`} />
          <path
            {...ln(IN)}
            d={`M${hx - 2.6} ${y - 4} v12 M${hx - 0.6} ${y - 1} h4 M${hx - 0.6} ${y + 0.6} h3 M${hx - 4} ${y + 8} q4.3 0.8 8.6 0`}
          />
          <path
            fill={HATCH}
            opacity={0.6}
            d={`M${hx - 4} ${y - 4} h1.4 v12 h-1.4z`}
          />
        </>
      );
    case "pencil":
      return (
        <>
          <path
            {...pp()}
            d={`M${hx - o * 1} ${y + 3} L${hx + o * 5} ${y - 12} L${hx + o * 6.8} ${y - 11.3} L${hx + o * 0.8} ${y + 3.7}z`}
          />
          <path
            {...lead(0.5)}
            d={`M${hx + o * 5} ${y - 12} L${hx + o * 6.4} ${y - 15} L${hx + o * 6.8} ${y - 11.3}z`}
          />
          <path {...ln(IN)} d={`M${hx - o * 0.2} ${y + 1.2} l${o * 1.8} 0.7`} />
        </>
      );
    case "gimbap":
      return (
        <>
          <path
            {...pp()}
            d={`M${hx - 6} ${y - 2} h10 a2.6 3 0 0 1 0 6 h-10z`}
          />
          <ellipse {...pp()} cx={hx - 6} cy={y + 1} rx={2.6} ry={3} />
          <path
            {...ln(IN)}
            d={`M${hx - 7} ${y} h0.8 M${hx - 5.6} ${y + 1.8} h0.8 M${hx - 6.6} ${y + 2.2} h0.6 M${hx - 3} ${y - 2} v6 M${hx} ${y - 2} v6 M${hx + 3} ${y - 2} v6`}
          />
          <path
            fill={HATCH}
            opacity={0.5}
            d={`M${hx - 6} ${y + 2.6} h10 a2.6 3 0 0 1 -1 1.4 h-9z`}
          />
        </>
      );
    case "notebook":
      return (
        <>
          <path {...pp()} d={`M${hx - 3.6} ${y - 3} h7.4 v10 h-7.4z`} />
          <path
            {...ln(IN)}
            d={`M${hx - 2.6} ${y - 4} v2 M${hx - 0.8} ${y - 4} v2 M${hx + 1} ${y - 4} v2 M${hx + 2.8} ${y - 4} v2 M${hx - 2.4} ${y + 1} h4.8 M${hx - 2.4} ${y + 3} h3.6 M${hx + 2.4} ${y - 3} v10`}
          />
        </>
      );
    case "treat":
      return (
        <>
          <path
            {...pp()}
            d={`M${hx - 5} ${y} h10 v7 h-10z M${hx - 5} ${y} l1.6 -2.6 h6.8 l1.6 2.6`}
          />
          <path
            {...ln(IN)}
            d={`M${hx} ${y - 2.6} v9.6 M${hx - 5} ${y + 3.4} h10 M${hx} ${y - 2.6} q-3 -3 -3.4 0 q0.4 1.6 3.4 0 q3 -3 3.4 0 q-0.4 1.6 -3.4 0`}
          />
        </>
      );
    case "piggybank":
      return (
        <>
          <path
            {...pp()}
            d={`M${hx - 5} ${y + 3} q0 -6 6 -6 q5 0 5.6 4.4 l1.6 0.4 v2.4 l-1.6 0.4 q-0.6 3.4 -5.6 3.6 q-6 0 -6 -5.2z`}
          />
          <path
            {...ln(IN)}
            d={`M${hx - 1} ${y - 3} l1 -2 l1.4 2.2 M${hx - 1.6} ${y - 1.6} h3 M${hx - 3} ${y + 7.6} v1.4 M${hx + 3} ${y + 7.6} v1.4 M${hx - 5} ${y + 2} q-1.6 -0.6 -1.2 -2`}
          />
          <circle cx={hx + 3.6} cy={y + 0.6} r={0.45} fill="currentColor" />
        </>
      );
    case "coffee":
      return (
        <>
          <path {...pp()} d={`M${hx - 3.4} ${y - 6} h6.8 l-1 11 h-4.8z`} />
          <path {...pp()} d={`M${hx - 3.9} ${y - 6} h7.8 v-1.4 h-7.8z`} />
          <path
            {...lead(0.15)}
            d={`M${hx - 3} ${y - 2.6} h6 l-0.3 3.4 h-5.4z`}
          />
          <path {...ln(IN)} d={`M${hx + 0.6} ${y - 9} q-1 -1.6 0.4 -3`} />
        </>
      );
    case "letter":
      return (
        <>
          <path {...pp()} d={`M${hx - 4.6} ${y - 4} h9.2 v6.4 h-9.2z`} />
          <path
            {...ln(IN)}
            d={`M${hx - 4.6} ${y - 4} l4.6 3.6 l4.6 -3.6 M${hx - 4.6} ${y + 2.4} l3.4 -2.8 M${hx + 4.6} ${y + 2.4} l-3.4 -2.8`}
          />
        </>
      );
    case "flowers":
      return (
        <>
          <path
            {...pp()}
            d={`M${hx - 1.2} ${y + 3} L${hx - 5} ${y - 7} L${hx + 5} ${y - 7} L${hx + 1.2} ${y + 3}z`}
          />
          <path
            {...ln(IN)}
            d={`M${hx - 3} ${y - 2} l5 -1.4 M${hx - 2} ${y + 1} l3.6 -1`}
          />
          {[
            [-3, -10],
            [0.4, -11.6],
            [3.4, -9.8],
            [-1, -8],
          ].map(([dx, dy]) => (
            <g key={`${dx}`}>
              <circle {...pp(IN)} cx={hx + dx} cy={y + dy} r={2.1} />
              <circle
                cx={hx + dx}
                cy={y + dy}
                r={0.6}
                fill="currentColor"
                fillOpacity={0.5}
              />
            </g>
          ))}
          <path
            {...ln(IN)}
            d={`M${hx - 5} ${y - 7} q-1.6 -2 -0.4 -3.6 M${hx + 5} ${y - 7} q1.6 -2 0.6 -3.6`}
          />
        </>
      );
    case "envelope":
      return (
        <>
          <path {...pp()} d={`M${hx - 5} ${y - 9} h10 v14 h-10z`} />
          <path
            {...ln(IN)}
            d={`M${hx - 5} ${y - 6} h10 M${hx} ${y - 4.6} m-1 0 a1 1 0 1 0 2 0 a1 1 0 1 0 -2 0 M${hx} ${y - 3.6} q-2 2 1 3`}
          />
        </>
      );
    case "handkerchief":
      return (
        <>
          <path
            {...pp()}
            d={`M${hx - 2} ${y} q-2 5 0.4 9 l3 -1.4 q1.6 1.6 3 0.4 q-1.4 -4 -1 -8z`}
          />
          <path
            {...ln(IN)}
            strokeDasharray="0.8 0.8"
            d={`M${hx - 1.4} ${y + 1} q-1.4 4 0.6 7.2 M${hx + 1.6} ${y + 0.6} q-0.6 3.4 0.6 6.6`}
          />
        </>
      );
    case "memo":
      return (
        <>
          <path {...pp()} d={`M${hx - 4} ${y - 9} h8 v6.4 l-1.6 1.6 h-6.4z`} />
          <path
            {...ln(IN)}
            d={`M${hx - 2.8} ${y - 7.4} h1 M${hx - 1.2} ${y - 7.4} h4 M${hx - 2.8} ${y - 5.6} h1 M${hx - 1.2} ${y - 5.6} h3 M${hx - 2.8} ${y - 3.8} h1 M${hx + 4} ${y - 2.6} h-1.6 v1.6`}
          />
        </>
      );
    case "tangerines":
      return (
        <>
          <path {...ln(IN)} d={`M${hx} ${y - 1} l-3 3 M${hx} ${y - 1} l3 3`} />
          {[
            [-2.6, 5],
            [2.6, 5],
            [0, 8.4],
          ].map(([dx, dy]) => (
            <g key={`${dx}${dy}`}>
              <circle {...pp()} cx={hx + dx} cy={y + dy} r={2.8} />
              <path
                {...ln(0.3)}
                d={`M${hx + dx - 0.4} ${y + dy - 2.6} l0.4 0.8 l0.6 -0.6`}
              />
            </g>
          ))}
          <path
            {...ln(0.3)}
            strokeOpacity={0.7}
            d={`M${hx - 5.4} ${y + 2} L${hx + 5.4} ${y + 11} M${hx + 5.4} ${y + 2} L${hx - 5.4} ${y + 11} M${hx - 5.4} ${y + 6} L${hx + 1} ${y + 11.4} M${hx + 5.4} ${y + 6} L${hx - 1} ${y + 11.4}`}
          />
        </>
      );
    case "teacup":
      return (
        <>
          <path
            {...pp()}
            d={`M${hx - 3.6} ${y - 3} h7.2 q-0.4 5 -3.6 5.4 q-3.2 -0.4 -3.6 -5.4z`}
          />
          <path
            {...ln(IN)}
            d={`M${hx + o * 3.6} ${y - 2} q${o * 2.4} 0.4 ${o * 0.6} 2.6 M${hx - 4.4} ${y + 2.8} h8.8 M${hx - 1} ${y - 4.6} q-1 -1.6 0.4 -3 M${hx + 1.2} ${y - 4.6} q-1 -1.6 0.4 -3`}
          />
        </>
      );
    case "cane":
      return (
        <>
          <path
            {...ln(1.1)}
            d={`M${hx - o * 2.4} ${y - 1} q${o * 2.4} -4 ${o * 4.6} 0 L${hx + o * 2.4} 84`}
          />
          <path
            {...ln(IN)}
            d={`M${hx + o * 1.6} ${y + 6} l${o * 1.4} 0.2 M${hx + o * 1.8} ${y + 9} l${o * 1.4} 0.2`}
          />
        </>
      );
    default:
      return null;
  }
}

function Back({ kind }: { kind: string }) {
  if (kind === "mat")
    return (
      <>
        <path {...pp()} d="M-12 35 L8 55 L11.4 51.6 L-8.6 31.6z" />
        <ellipse
          {...pp()}
          cx={-10.3}
          cy={33.3}
          rx={1.6}
          ry={2.6}
          transform="rotate(-45 -10.3 33.3)"
        />
        <path
          {...ln(IN)}
          d="M-11 33.6 a0.8 0.8 0 1 1 1 -1 M-5 37.6 l3.4 -3.4 M2.6 45.4 l3.4 -3.4 M-9.4 37.4 L6.4 53.2"
        />
        <path fill={HATCH} opacity={0.5} d="M-12 35 L8 55 L9 54 L-11 34z" />
      </>
    );
  if (kind === "schoolbag")
    return (
      <>
        <path {...ln()} d="M-8 30.4 Q-8.6 33 -7.6 36 M8 30.4 Q8.6 33 7.6 36" />
        <path
          {...pp()}
          d="M-8.4 35 q0 -2.4 2.4 -2.4 h12 q2.4 0 2.4 2.4 v19 q0 2 -2 2 h-12.8 q-2 0 -2 -2z"
        />
        <path
          {...pp()}
          d="M-8.4 35 q0 -2.4 2.4 -2.4 h12 q2.4 0 2.4 2.4 v6 q-8.4 3 -16.8 0z"
        />
        <path
          {...ln(IN)}
          d="M-1.4 43.6 h2.8 v2.6 h-2.8z M0 41.8 v1.8 M-7.4 47 h14.8 M-7.6 54.6 h15.2"
          strokeDasharray="0"
        />
        <path
          {...ln(0.3)}
          strokeDasharray="0.7 0.7"
          d="M-7.6 35.6 q0 -1.6 1.6 -1.6 h12 q1.6 0 1.6 1.6 v5"
        />
        <path
          fill={HATCH}
          opacity={0.55}
          d="M6 41 q2.4 -0.6 2.4 -1 v14 q0 2 -2 2z"
        />
      </>
    );
  return null;
}

export function Neck({ kind }: { kind: string }) {
  switch (kind) {
    case "tie":
    case "loose-tie": {
      const loose = kind === "loose-tie";
      return (
        <>
          <path
            {...pp()}
            d={
              loose
                ? "M-5 27 q5 3 10 0.6 l0.6 2.4 q-5.6 3 -11 -0.4z"
                : "M-5 26.6 q5 2.6 10 0 l0.4 2.4 q-5.4 2.6 -10.8 0z"
            }
          />
          <path
            {...pp()}
            d={
              loose
                ? "M4.6 28.4 q4.6 0.4 6.6 4 l1.2 7.6 l-2.6 0.6 l-2.6 -7.6 q-1.4 -2.6 -2.6 -3.2z"
                : "M4.4 28 q4.4 -0.4 6.4 2.6 l1.8 5.4 l-2.4 1 l-2.6 -5 q-1.4 -2.6 -3.2 -2.8z"
            }
          />
          <path
            {...ln(0.3)}
            d={
              loose
                ? "M7.4 31 l2 0.6 M8.6 34 l2.2 0.4 M9.4 37 l2 0.2"
                : "M7 30 l2 0.6 M8.6 32.4 l2 0.8"
            }
          />
        </>
      );
    }
    case "lanyard":
      return (
        <>
          <path {...ln(1)} d="M-5 26.4 Q0 30.4 5 26.4" />
          <path {...ln(IN)} d="M0 29.4 v3" />
          <path {...pp()} d="M-2.8 32.4 h5.6 v7.4 h-5.6z" />
          <path
            {...ln(IN)}
            d="M-1.8 33.6 h2.2 v2.6 h-2.2z M-1.8 37.6 h3.6 M-1.8 38.8 h2.6"
          />
        </>
      );
    case "scarf":
      return (
        <>
          <path
            {...pp()}
            d="M-7.6 25.6 q7.6 4.6 15.2 0 l0.4 4 q-8 4.6 -16 0z"
          />
          <path
            {...ln(0.3)}
            d="M-6 27.4 l0.6 3 M-3.6 28.4 l0.4 3 M-1 28.8 v3 M1.6 28.8 l-0.2 3 M4.2 28.2 l-0.4 3 M6.4 27 l-0.6 3"
          />
          <path {...pp()} d="M2 31 q2.6 7 0 14 l4 0.4 q2 -7.4 -0.6 -14.6z" />
          <path
            {...ln(0.3)}
            d="M2.6 45 l-0.4 1.6 M3.8 45.2 v1.6 M5 45.2 l0.4 1.6 M3.6 33 l1.4 0.4 M3.8 37 l1.6 0.2 M3.6 41 l1.6 0"
          />
        </>
      );
    default:
      return null;
  }
}

function Top({ kind }: { kind: string }) {
  if (kind === "apron")
    return (
      <>
        <path {...ln()} d="M-8 30 L6.6 56 M8 30 L-6.6 56" />
        <path {...ln(IN)} d="M-7 30 L7.2 55.4 M7 30 L-7.2 55.4" />
        <path {...ln()} d="M-11.4 56.4 h22.8" />
        <path
          {...pp()}
          d="M0 56.4 q-4.4 -3.6 -5 0.2 q0.6 3.6 5 -0.2 q4.4 -3.6 5 0.2 q-0.6 3.6 -5 -0.2z M-1 57.4 l-2.4 8 M1 57.4 l2.4 8"
        />
      </>
    );
  if (kind === "blanket")
    return (
      <>
        <path
          {...pp()}
          d="M-14.6 33 Q-13 27.6 -4 26.6 Q0 28 4 26.6 Q13 27.6 14.6 33 L16 54 Q8 57 0 55.6 Q-8 57 -16 54z"
        />
        <path
          {...ln(0.3)}
          strokeOpacity={0.7}
          d="M-15 38 Q0 41 15 38 M-15.4 46 Q0 49 15.4 46 M-8 28 L-9 55.6 M0 28 V55.6 M8 28 L9 55.6"
        />
        <path
          {...ln(IN)}
          d="M-16 54 l-0.4 2 M-12 55.4 l-0.2 2 M-8 56 v2 M-4 55.8 v2 M0 55.6 v2 M4 55.8 v2 M8 56 v2 M12 55.4 l0.2 2 M16 54 l0.4 2"
        />
        <path
          fill={HATCH}
          opacity={0.5}
          d="M9 29 Q14 30 14.6 33 L16 54 Q13 55 11 55.4 Q12 40 9 29z"
        />
      </>
    );
  return null;
}

function Arm({ kind }: { kind: string }) {
  switch (kind) {
    case "bandage":
      // 오른손 등·손목 위 큰 반창고(흙 묻은 소매 자국과 함께)
      return (
        <>
          <g transform="rotate(-25 15 58)">
            <rect
              {...pp(0.55)}
              x={11.4}
              y={56.4}
              width={7.4}
              height={3.6}
              rx={1.2}
            />
            <rect
              {...lead(0.12, 0.35)}
              x={13.8}
              y={56.4}
              width={2.6}
              height={3.6}
            />
            <path
              {...ln(0.3)}
              d="M12.4 57.6 h0.4 M12.4 58.8 h0.4 M17.4 57.6 h0.4 M17.4 58.8 h0.4"
            />
          </g>
          <path
            {...ln(0.35)}
            strokeDasharray="0.6 0.9"
            d="M11 50 q1.6 1 3.4 0.4 M12 53 q1.4 0.6 2.6 0"
          />
        </>
      );
    case "ribbon":
      return (
        <>
          <path
            {...pp(IN)}
            d="M10.6 39 l-2.4 8 l2.2 -1.2 l1.2 2.2z M14.2 39 l2.4 8 l-2.2 -1.2 l-1.2 2.2z"
          />
          <circle {...pp()} cx={12.4} cy={37.4} r={3.4} />
          <circle {...ln(IN)} cx={12.4} cy={37.4} r={1.8} />
          <path
            {...ln(0.3)}
            d="M12.4 34 v1.4 M9 37.4 h1.4 M14.4 37.4 h1.4 M12.4 39.4 v1.4"
          />
        </>
      );
    case "watch":
      return (
        <>
          <rect
            {...lead(0.3, 0.5)}
            x={11.8}
            y={56.6}
            width={6.6}
            height={3}
            rx={0.8}
            transform="rotate(-8 15 58)"
          />
          <circle {...pp(0.5)} cx={15.2} cy={58} r={2.2} />
          <path {...ln(0.35)} d="M15.2 58 v-1.4 M15.2 58 l1 0.6" />
        </>
      );
    case "nametag":
      return (
        <>
          <path {...pp(0.55)} d="M-16.6 37.6 l5.6 -0.6 l0.6 7 l-5.6 0.6z" />
          <path
            {...ln(0.35)}
            d="M-15.6 39.4 h3.4 M-15.5 41 h2.4 M-15.4 42.6 h3"
          />
        </>
      );
    case "bracelet":
      return (
        <>
          <path {...ln(1.1)} d="M-17.6 57.4 q2.8 1.8 5.4 0" />
          {[-16.8, -15.2, -13.6].map((x) => (
            <circle key={x} {...pp(0.4)} cx={x} cy={58.2} r={0.8} />
          ))}
        </>
      );
    default:
      return null;
  }
}

export function HeadWear({ kind }: { kind: string }) {
  switch (kind) {
    case "sleepcap":
      return (
        <>
          <path
            {...pp()}
            d="M-6.6 15 Q-6 7 1 7.4 Q8 8 10.6 14 Q12 18 13.4 20 L11 20.6 Q8.6 15.4 6.4 13.4 Q7 15.4 6.6 15 Q0 12.4 -6.6 15z"
          />
          <path
            {...ln(0.3)}
            d="M-3 10 q4 -0.6 7 1.6 M0 8.2 q4 0 7 3 M-6 13 q6 -2 12.4 0"
          />
          <circle {...pp()} cx={13} cy={21.2} r={1.8} />
        </>
      );
    case "strawhat":
      return (
        <>
          <path {...pp()} d="M-15 14.6 Q0 8.4 15 14.6 Q0 20.4 -15 14.6z" />
          <path {...pp()} d="M-6 14 Q-6.4 6 0 6 Q6.4 6 6 14 Q0 15.4 -6 14z" />
          <path
            {...lead(0.3)}
            d="M-6.1 12.4 Q0 13.8 6.1 12.4 L6 14 Q0 15.4 -6 14z"
          />
          <path
            {...ln(0.3)}
            d="M-12 14 Q0 11 12 14 M-9 13 l-1 2.6 M-5 12 l-0.6 3.4 M5 12 l0.6 3.4 M9 13 l1 2.6 M-3 8 q3 -1 6 0 M-4.6 10 q4.6 -1.2 9.2 0"
          />
        </>
      );
    case "glasses":
      return (
        <>
          <path
            {...ln(IN)}
            d="M-6.2 15.6 Q-5.4 12 -3.6 11 M6.2 15.6 Q5.4 12 3.6 11"
          />
          <ellipse {...pp(0.6)} cx={-2.4} cy={10.4} rx={2.2} ry={1.5} />
          <ellipse {...pp(0.6)} cx={2.4} cy={10.4} rx={2.2} ry={1.5} />
          <path {...ln(0.5)} d="M-0.2 10.2 h0.4" />
        </>
      );
    case "headphones":
      return (
        <>
          <path {...ln(1.3)} d="M-6.6 16 Q-7.4 7.4 0 7.2 Q7.4 7.4 6.6 16" />
          <path {...ln(0.3)} d="M-6 13 Q-6.4 8.2 0 8 Q6.4 8.2 6 13" />
          <rect {...pp()} x={-8.6} y={14.4} width={3.4} height={5.4} rx={1.4} />
          <rect {...pp()} x={5.2} y={14.4} width={3.4} height={5.4} rx={1.4} />
          <path {...ln(0.35)} d="M-7 19.8 q-1 6 2 11 q2 4 1 9" />
        </>
      );
    default:
      return null;
  }
}

function Wind() {
  return (
    <path
      {...ln(IN)}
      strokeOpacity={0.8}
      d="M-30 10 q8 -3 14 0 q3 2 1 3.6 M-34 18 q10 -2 18 1 M-28 26 q6 -2 11 0 q2.6 1.4 0.6 3 M7 12 q4 -1.6 7 -0.4 M6.6 15 q5 -0.4 7.6 1.4"
    />
  );
}

/** 손에 든 물건이 어깨 폭 축척(sh)에 눌리지 않게 되돌려 그림. */
function Held({
  kind,
  at,
  sh,
}: {
  kind: string;
  at: readonly [number, number];
  sh: number;
}) {
  if (!kind) return null;
  const [x, y] = at;
  return (
    <g
      transform={`translate(${x} ${y}) scale(${(1 / sh).toFixed(3)} 1) translate(${-x} ${-y})`}
    >
      <HandItem kind={kind} at={at} />
    </g>
  );
}

/** 나이별 기본 옷(뒷모습, 몸통 안에 잘라 그림). */
function Base({ kind }: { kind: string }) {
  const rib = { ...ln(0.35), strokeDasharray: "0.8 1" };
  switch (kind) {
    case "overall":
      return (
        <>
          <path {...ln(0.6)} d="M-7 29.4 L0 50 L7 29.4 M0 50 V82" />
          <rect
            {...pp(0.45)}
            x={-1.8}
            y={48.6}
            width={3.6}
            height={3}
            rx={0.6}
          />
        </>
      );
    case "tee":
      return <path {...ln(IN)} d="M-4.6 27.6 Q0 30.8 4.6 27.6" />;
    case "uniform":
      return (
        <>
          <path {...lead(0.16, 0.01)} d={TORSO} />
          <path {...ln(IN)} d="M-4.4 27.2 L0 30.6 L4.4 27.2 M0 70 V82" />
        </>
      );
    case "hoodie":
      return (
        <>
          <path
            {...pp(0.6)}
            d="M-7 29.4 Q-8.4 40 0 42 Q8.4 40 7 29.4 Q0 32.4 -7 29.4z"
          />
          <path {...ln(IN)} d="M-5 31 Q0 39 5 31" />
        </>
      );
    case "shirt":
      return (
        <path {...ln(IN)} d="M-4.4 27.2 L-3 30.4 L0 28.6 L3 30.4 L4.4 27.2" />
      );
    case "jacket":
      return (
        <>
          <path {...lead(0.26, 0.01)} d={TORSO} />
          <path
            {...ln(IN)}
            d="M-4.4 27.2 L-3 30.4 L0 28.6 L3 30.4 L4.4 27.2 M0 66 V82"
          />
        </>
      );
    case "cardigan":
      return (
        <>
          <path
            {...ln(IN)}
            d="M-11.8 74 H11.8 M-11.8 77 H11.8 M-9 74 v3 M-5 74 v3 M-1 74 v3 M3 74 v3 M7 74 v3 M-4.6 27.6 Q0 30.8 4.6 27.6"
          />
          <path {...rib} d="M-12 46 H12 M-12 60 H12" />
        </>
      );
    case "knit":
      return (
        <path
          {...rib}
          d="M-12 42 H12 M-12 48 H12 M-12 54 H12 M-12 60 H12 M-12 66 H12"
        />
      );
    case "vest":
      return (
        <>
          <path
            {...lead(0.22, 0.5)}
            d="M-9.6 30.4 Q-6 38 -10.6 46 L-11.4 82 L11.4 82 L10.6 46 Q6 38 9.6 30.4 Q0 33.6 -9.6 30.4z"
          />
          <path {...rib} d="M-10 54 H10 M-10 62 H10" />
        </>
      );
    default:
      return null;
  }
}

const css = (t: string) => ({ transform: t });

/** 뒷모습 두 다리(바지). bend: −1 왼다리·1 오른다리 무릎이 굽어 앞으로(뒤에서 보면 발이 안쪽으로 조금 들림), 0 선 자세. */
function Legs2({ bend }: { bend: -1 | 0 | 1 }) {
  const leg = (side: -1 | 1) => {
    const b = bend === side;
    const kx = side * (b ? 4.6 : 6.4);
    const fx = side * (b ? 3.6 : 6.8);
    const o = side * 4.6;
    const i = side * 0.9;
    return `M${o + side * 1.4} 78 L${kx + side * 3.4} 98 L${fx + side * 3} 126 L${fx - side * 3} 126 L${kx - side * 3.2} 98 L${i} 80 Z`;
  };
  const crease = (side: -1 | 1) =>
    bend === side
      ? `M${side * 2.2} 96 q${side * 2.4} 2.4 ${side * 4.6} 0.6 M${side * 2.6} 100 q${side * 2} 1.6 ${side * 4} 0.4`
      : `M${side * 6.6} 90 v6`;
  return (
    <>
      <path {...pp()} d={`${leg(-1)} ${leg(1)}`} />
      <path {...ln(IN)} d={`${crease(-1)} ${crease(1)}`} />
    </>
  );
}

/** 사람 하나(뒷모습, 걷기). plain이면 동행(바탕만). 나이는 form(age.ts). */
function Person({
  look,
  form,
  clipId,
  plain = false,
  reach,
  caneL = false,
}: {
  look: Look;
  form: AgeForm;
  clipId: string;
  plain?: boolean;
  reach?: [number, number];
  /** 동행이 왼손에 지팡이(노년에 짝이 짚음). */
  caneL?: boolean;
}) {
  const sh = form.sh;
  const hair = look.hair === "plain" ? form.hair : look.hair;
  return (
    <g className="quick-age" style={css(`scale(${sh}, 1)`)}>
      {/* 다리(12/10 사용자 "하반신 조금 더 나와도 될 듯": 바지 두 다리를 무릎 아래까지, 걷는 동안 무릎이 번갈아 굽음). 아이(키 축척)도 장면 아래 끝 밖까지 닿게 길게 */}
      <g className="qw-stand">
        <Legs2 bend={0} />
        <Arms look={look} frame={0} reach={reach} />
      </g>
      <g className="qw-a">
        <Legs2 bend={-1} />
        <Arms look={look} frame={1} reach={reach} />
      </g>
      <g className="qw-b">
        <Legs2 bend={1} />
        <Arms look={look} frame={2} reach={reach} />
      </g>
      <Torso
        pattern={plain ? "" : look.pattern}
        clip={clipId}
        base={form.base}
      />
      {!plain && (
        <>
          <Top kind={look.top} />
          <Back kind={look.back} />
          <Arm kind={look.arm} />
        </>
      )}
      {/* 목 + 귀 + 머리: 아이는 머리가 크고, 노년은 고개가 숙여짐 */}
      <g
        className="quick-age"
        style={css(
          `translate(0px, ${(2.6 * form.hunch).toFixed(2)}px) translate(0px, 24px) scale(${(form.head / sh).toFixed(3)}, ${form.head.toFixed(3)}) translate(0px, -24px)`,
        )}
      >
        <path {...pp()} d="M-3.3 21 L-3.6 28 Q0 29.4 3.6 28 L3.3 21z" />
        <path
          fill={HATCH}
          opacity={0.6}
          d="M-3.2 22 L-3.4 26 Q0 27 3.4 26 L3.2 22z"
        />
        {form.creases && (
          <path
            {...ln(0.3)}
            d="M-2.6 23.6 q2.6 1 5.2 0 M-2.4 25.4 q2.4 0.8 4.8 0"
          />
        )}
        <path
          {...pp(IN)}
          d="M-6 15.4 q-2.2 -0.4 -1.9 2.6 q0.4 2.4 1.9 2.4 M6 15.4 q2.2 -0.4 1.9 2.6 q-0.4 2.4 -1.9 2.4"
        />
        <ellipse {...pp()} cx={0} cy={16.4} rx={6.1} ry={7.1} />
        <Hair kind={hair} ink={form.ink} />
        {!plain && <HeadWear kind={look.head} />}
      </g>
      {!plain && <Neck kind={look.neck} />}
      <path {...ln(IN)} opacity={form.hunch} d="M-8 31 q8 -4.4 16 0" />
      {!plain && (
        <>
          <Held kind={look.handR} at={HAND.R} sh={sh} />
          {look.handL !== "hold" && (
            <Held kind={look.handL} at={HAND.L} sh={sh} />
          )}
        </>
      )}
      {caneL && (
        // 동행 그림은 흐린 색이지만 지팡이만은 진하게(노년에 늘 보이게)
        <g className="text-ink">
          <Held kind="cane" at={HAND.L} sh={sh} />
        </g>
      )}
    </g>
  );
}

const PLAIN: Look = {
  hair: "plain",
  pattern: "",
  fx: "",
  head: "",
  neck: "",
  top: "",
  arm: "",
  back: "",
  handR: "",
  handL: "",
  companion: "",
};

function Mate({
  x,
  s,
  feet,
  hair,
  form,
  clipId,
  lean = 0,
  hold = false,
  cane = false,
  holdSh = 1,
}: {
  x: number;
  s: number;
  feet: number;
  hair: string;
  form: AgeForm;
  clipId: string;
  lean?: number;
  hold?: boolean;
  cane?: boolean;
  /** 주인공 어깨 폭 축척(잡은 손 자리 보정). */
  holdSh?: number;
}) {
  const y = feet - 84 * s;
  // 짝: 오른손이 주인공 왼손(HOLD)에 닿게(동행 좌표로 바꿈, 양쪽 어깨 폭 축척 보정)
  const reach: [number, number] | undefined = hold
    ? [(HOLD[0] * holdSh - x) / s / form.sh, (HOLD[1] - y) / s]
    : undefined;
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${lean} 0 84)`}>
      <Person
        look={{ ...PLAIN, hair }}
        form={form}
        clipId={clipId}
        plain
        reach={reach}
        caneL={cane}
      />
    </g>
  );
}

function Companion({
  kind,
  form,
  age,
  clipId,
}: {
  kind: string;
  form: AgeForm;
  age: number;
  clipId: string;
}) {
  const p = (close: boolean) => (
    <Mate
      x={close ? -15 : -19}
      s={0.8}
      feet={78}
      hair="bob"
      form={form}
      clipId={clipId}
      lean={close ? 4 : 0}
      hold
      cane={age === 3}
      holdSh={form.sh}
    />
  );
  const f = (x: number, s: number, hair: string) => (
    <Mate
      key={x}
      x={x}
      s={s}
      feet={70 + s * 10}
      hair={hair}
      form={form}
      clipId={clipId}
    />
  );
  let body = null;
  if (kind === "partner") body = p(false);
  else if (kind === "partner-close") body = p(true);
  else if (kind === "friend") body = f(-24, 0.74, "short");
  else if (kind === "friends")
    body = (
      <>
        {f(-36, 0.62, "bun")}
        {f(-22, 0.7, "short")}
        {f(25, 0.68, "curly")}
      </>
    );
  return <g className="text-muted">{body}</g>;
}

/* ───────── 옆모습(몸짓 동안만): 오른쪽을 봄. 같은 연필 화풍·나이·소지품 ───────── */

const SIDE_TORSO =
  "M-5.6 29.4 Q-8.4 33 -7.8 42 L-7 56 L-7.6 82 L7.8 82 L7.2 56 Q8.8 44 6.6 33 Q4.6 29 1 28.6 Q-3 28.4 -5.6 29.4 Z";
const SIDE_HEAD =
  "M0.8 9.3 Q7 9.3 7 14.6 L8.7 17.6 L7 18.3 Q7.2 20 6.4 21.2 Q5.6 23.2 3 23.4 Q-1 23.6 -3.6 21.6 Q-5.6 19.6 -5.4 16 Q-5.2 9.3 0.8 9.3 Z";

/** 어깨 → 팔꿈치 → 손 관(옆모습 팔). 팔꿈치는 아래쪽으로 굽힌다. */
function Tube({
  from,
  to,
}: {
  from: readonly [number, number];
  to: readonly [number, number];
}) {
  const [sx, sy] = from;
  const [hx, hy] = to;
  const mx = (sx + hx) / 2;
  const my = (sy + hy) / 2;
  const vx = hx - sx;
  const vy = hy - sy;
  const len = Math.hypot(vx, vy) || 1;
  const bend = Math.max(0, (33 - len) * 0.5) + 1.2;
  let ex = mx + (-vy / len) * bend;
  let ey = my + (vx / len) * bend;
  const ex2 = mx - (-vy / len) * bend;
  const ey2 = my - (vx / len) * bend;
  if (ey2 > ey || (Math.abs(ey2 - ey) < 0.5 && ex2 < ex)) {
    ex = ex2;
    ey = ey2;
  }
  const d = `M${sx} ${sy} L${ex.toFixed(1)} ${ey.toFixed(1)} L${hx} ${hy - 1.4}`;
  return (
    <>
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth={5.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={d}
        fill="none"
        stroke="var(--bg)"
        strokeWidth={4.1}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ellipse {...pp()} cx={hx} cy={hy - 1} rx={2} ry={2.4} />
    </>
  );
}

function SideHair({ kind, ink }: { kind: string; ink: number }) {
  const o = ink;
  const strands = (
    <path
      {...ln(IN)}
      d="M-4.6 12 Q-6 16 -5 20 M-2.4 10.2 Q-4 15 -3.4 20.6 M0.4 9.6 Q-0.8 13 -1 17 M3 9.6 Q2 11 1.6 13"
    />
  );
  const shape: Record<string, string> = {
    default:
      "M-5.8 19.8 Q-7 9 1 8.8 Q6.8 8.8 7.2 13.6 Q4.6 11.6 2.4 12.8 Q0.6 13.8 0.2 17.4 Q-1.6 18 -2 21.4 Q-4 21.8 -5.8 19.8 Z",
    kid: "M-5.8 19 Q-7.2 8.6 1 8.8 Q7 8.8 7.2 13.4 Q4 12.6 1.6 13.6 Q0 15.4 -0.6 17.6 Q-3.6 19.8 -5.8 19 Z",
    short:
      "M-5.6 18.4 Q-6.8 9 1 8.9 Q6.6 8.9 7 13.2 Q4.4 11.8 2.2 12.8 Q0.6 14 0.2 16.8 Q-2.6 19 -5.6 18.4 Z",
    thin: "M-5.8 20 Q-6.6 13 -2 11.6 Q1 12.4 3 11 Q5.4 11.6 5.8 13.4 Q3.6 13.2 1.8 14 Q0.2 15.4 0 17.6 Q-1.8 18.4 -2.2 21.4 Q-4 22 -5.8 20 Z",
    bob: "M-6.4 24 Q-7.6 8.6 1 8.8 Q7.4 8.8 7.4 14.4 Q4.6 12 2.4 13 Q0.6 15 0.4 19 Q-0.4 23 -2 24.4 Q-4.4 25 -6.4 24 Z",
  };
  const d = shape[kind] ?? shape.default;
  return (
    <>
      <path {...lead(o, OUT)} d={d} />
      {kind !== "thin" && strands}
      {kind === "kid" && <path {...ln(IN)} d="M-1.6 10.6 q1.4 -0.8 2 0.6" />}
      {kind === "messy" && (
        <path
          {...ln(IN)}
          d="M-3 9.4 q-1 -2 0.4 -3 M1 8.8 q0.6 -2 2.4 -2.2 M-6 13 q-2 -0.6 -2.6 -2.2"
        />
      )}
      {kind === "neat" && <path {...ln(IN)} d="M-1 9.2 Q1.6 10 3.4 12" />}
      {kind === "bun" && <circle {...lead(o, OUT)} cx={-5} cy={10.4} r={2.8} />}
      {kind === "curly" && (
        <path
          {...ln(IN)}
          d="M-4 12 a0.9 0.9 0 1 1 -1.8 0 a0.9 0.9 0 1 1 1.8 0 M-1 11 a0.9 0.9 0 1 1 -1.8 0 a0.9 0.9 0 1 1 1.8 0 M-3 16 a0.9 0.9 0 1 1 -1.8 0 a0.9 0.9 0 1 1 1.8 0"
        />
      )}
    </>
  );
}

function SideBase({ kind }: { kind: string }) {
  const rib = { ...ln(0.35), strokeDasharray: "0.8 1" };
  const buttons = (
    <path
      {...ln(0.7)}
      d="M6.4 40 h0.4 M6.7 48 h0.4 M6.8 56 h0.4 M6.9 64 h0.4"
    />
  );
  switch (kind) {
    case "overall":
      return (
        <path
          {...ln(0.6)}
          d="M2 29.2 L5.4 48 M-4 30 L-5.6 50 M-6.6 50 H7 M2.6 42 h4.2 v8"
        />
      );
    case "tee":
      return <path {...ln(IN)} d="M-2.4 28.8 q2.8 1.4 5 -0.2" />;
    case "uniform":
      return (
        <>
          <path {...lead(0.16, 0.01)} d={SIDE_TORSO} />
          <path {...ln(IN)} d="M-2.6 28.6 L1 32 L4.2 29" />
          {buttons}
        </>
      );
    case "hoodie":
      return (
        <>
          <path
            {...pp(0.6)}
            d="M-3 28.4 Q-9 27.4 -8.2 20.8 Q-5.8 20.2 -3.4 24.4"
          />
          <path {...ln(IN)} d="M1 58 h6 v6 h-6 M5 30 v6" />
        </>
      );
    case "shirt":
      return (
        <>
          <path {...ln(IN)} d="M-2.6 28.4 L-0.6 31 L2.4 29" />
          {buttons}
        </>
      );
    case "jacket":
      return (
        <>
          <path {...lead(0.26, 0.01)} d={SIDE_TORSO} />
          <path {...ln(IN)} d="M3 29 L6.4 40 M2 60 h5" />
        </>
      );
    case "cardigan":
      return (
        <>
          <path {...ln(IN)} d="M-7.2 74 H7.6 M-7.2 77 H7.6" />
          {buttons}
        </>
      );
    case "knit":
      return (
        <path
          {...rib}
          d="M-7.4 42 H7.6 M-7.4 48 H7.6 M-7.4 54 H7.6 M-7.4 60 H7.6 M-7.4 66 H7.6"
        />
      );
    case "vest":
      return (
        <>
          <path
            {...lead(0.22, 0.5)}
            d="M-4.6 31 Q-6.6 40 -7 50 L-7.6 82 L7.8 82 L7.2 50 Q3.8 40 4.6 32 Q0 30 -4.6 31z"
          />
          <path {...rib} d="M-7 58 H7.4 M-7 66 H7.4" />
        </>
      );
    default:
      return null;
  }
}

const ARM = 31.5;
const reachable = (
  from: [number, number],
  to: [number, number],
): [number, number] => {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy);
  if (len <= ARM) return to;
  const k = ARM / len;
  return [+(from[0] + dx * k).toFixed(2), +(from[1] + dy * k).toFixed(2)];
};
const HANG_A: [number, number] = [3, 63];
const HANG_B: [number, number] = [-2, 63];

/** 옆모습 사람 하나(오른쪽을 봄). plain이면 동행. */
/** 다리 하나: 엉덩이 → 무릎 → 발목 관(바지) + 신발(앞 = +x). */
function Leg({
  hip,
  knee,
  foot,
  far = false,
}: {
  hip: [number, number];
  knee: [number, number];
  foot: [number, number];
  far?: boolean;
}) {
  const d = `M${hip[0]} ${hip[1]} L${knee[0].toFixed(1)} ${knee[1].toFixed(1)} L${foot[0].toFixed(1)} ${(foot[1] - 2).toFixed(1)}`;
  const [fx, fy] = foot;
  return (
    <>
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth={6.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={d}
        fill="none"
        stroke="var(--bg)"
        strokeWidth={5.3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {far && (
        <path
          d={d}
          fill="none"
          stroke={HATCH}
          strokeWidth={5.3}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.35}
        />
      )}
      <path
        {...pp(0.6)}
        d={`M${fx - 2.6} ${fy - 3} q-0.4 3 1.6 3 h7 q1.4 0 1 -1.6 q-1 -1.6 -4.4 -1.6z`}
      />
    </>
  );
}

/** 다리 자세(옆모습 좌표, 몸 낮추기 전). 바닥은 127 − dy. */
function Legs({ kind, dy }: { kind: string; dy: number }) {
  const F = 127 - dy;
  const mid = 78 + (F - 78) / 2;
  const k = Math.min(14, dy * 1.2);
  const L: Record<
    string,
    [
      [number, number],
      [number, number],
      [number, number],
      [number, number],
      [number, number],
      [number, number],
    ]
  > = {
    stand: [
      [-2, 78],
      [-2.4, 103],
      [-2.6, F],
      [2.6, 78],
      [3, 103],
      [3.2, F],
    ],
    bend: [
      [-2, 78],
      [k - 3, mid],
      [-1, F],
      [2.6, 78],
      [k, mid + 1],
      [2, F],
    ],
    walk: [
      [-2, 78],
      [-6, 103],
      [-12, F - 1],
      [2, 78],
      [9, 102],
      [13, F],
    ],
    sit: [
      [-1, 78],
      [18, 81],
      [17, F],
      [2, 78],
      [20, 80],
      [21, F],
    ],
    ground: [
      [0, 78],
      [12, 66],
      [19, F],
      [2, 78],
      [14, 64],
      [22, F],
    ],
    crouch: [
      [0, 78],
      [11, 68],
      [4, F],
      [2, 78],
      [13, 66],
      [8, F],
    ],
    run: [
      [-2, 78],
      [-9, 101],
      [-20, F - 7],
      [2, 78],
      [15, 94],
      [12, F - 2],
    ],
    // 사다리 오르기: 뒷발은 아래 디딤판에(무릎 살짝), 앞발은 한 칸 위 디딤판에 올리고 무릎을 굽힘
    climb: [
      [-1, 78],
      [2, 102],
      [-1, F],
      [2, 78],
      [13, 88],
      [7, F - 15],
    ],
    // 미끄럼틀에 앉아 내려옴: 엉덩이에서 경사(약 1/2)를 따라 두 다리를 뻗고 무릎은 살짝 들림(앉은 몸 dy와 함께)
    slide: [
      [-1, 78],
      [12, 81],
      [25, 89],
      [2, 78],
      [15, 80],
      [28, 88],
    ],
    long: [
      [-1, 78],
      [13, 79],
      [27, 80],
      [2, 78],
      [15, 78],
      [29, 79],
    ],
  };
  const l = L[kind] ?? L.stand;
  return (
    <>
      <Leg hip={l[0]} knee={l[1]} foot={l[2]} far />
      <Leg hip={l[3]} knee={l[4]} foot={l[5]} />
    </>
  );
}

/** 옆모습 사람 하나(오른쪽을 봄, 전신). plain이면 동행. 다리는 바닥에 두고 윗몸만 기울인다(눕기는 통째로). */
function SidePerson({
  look,
  form,
  frame,
  plain = false,
  poseHand = "",
  cane = false,
  hair,
  props,
}: {
  look: Look;
  form: AgeForm;
  frame: PoseFrame;
  plain?: boolean;
  poseHand?: string;
  cane?: boolean;
  hair?: string;
  /** 장면 파일의 소품(손·몸 효과). */
  props?: SceneProps;
}) {
  // 팔 길이는 내린 팔(약 31.5)을 넘지 않게: 손 자리가 멀면 어깨 쪽으로 당김
  const A = reachable([1.4, 31.6], frame.A ?? HANG_A);
  const B = reachable([-1, 31], frame.B ?? HANG_B);
  const [px, py] = frame.pivot ?? [0, 78];
  const dy = frame.dy ?? 0;
  const sh = form.sh;
  const lean = (frame.rot ?? 0) + (frame.whole ? 0 : form.hunch * 10);
  const legs = frame.legs ?? (dy > 2 ? "bend" : "stand");
  const hk = hair ?? (look.hair === "plain" ? form.hair : look.hair);
  const bHang = B[1] >= 55;
  const aHang = A[1] >= 55;
  // 앞손·뒷손 모두 내려가 있을 때만 물건(앞 = 이번 답 물건 또는 이전 물건, 뒤 = 왼손 물건·지팡이)
  // 장면이 앞손에 쥐여 준 것(HAND_FX)이 있으면 그걸 보이고 소지품은 잠깐 내려놓는다
  const handBusy = (frame.fx ?? "")
    .split(" ")
    .some((k) => HAND_FX[k] || props?.hand?.[k]);
  // 손을 들거나 뻗은 동작(오르기·만세 등) 중에는 앞손을 비운다(12/8): 내린 손일 때만 이번 답 물건·이전 물건
  const aItem =
    plain || handBusy || !aHang
      ? ""
      : poseHand && look.handR === poseHand
        ? poseHand
        : look.handR;
  const bItem = plain
    ? cane && bHang
      ? "cane"
      : ""
    : bHang && look.handL !== "hold"
      ? look.handL
      : "";
  const head = `translate(${(form.hunch * 2).toFixed(2)} ${(form.hunch * 1.4).toFixed(2)}) translate(0 24) scale(${(form.head / sh).toFixed(3)} ${form.head.toFixed(3)}) translate(0 -24) ${frame.head ?? ""}`;
  const upper = frame.whole
    ? undefined
    : `translate(0 ${dy}) rotate(${lean.toFixed(1)} ${px} ${py})`;
  return (
    <g
      transform={
        frame.whole
          ? `translate(0 ${dy}) rotate(${lean.toFixed(1)} ${px} ${py})`
          : undefined
      }
    >
      <g
        transform={`${frame.whole ? "" : `translate(0 ${dy}) `}scale(${sh.toFixed(3)} 1)`}
      >
        <Legs
          kind={frame.whole ? (frame.legs ?? "stand") : legs}
          dy={frame.whole ? 0 : dy}
        />
      </g>
      <g transform={upper}>
        <g transform={`scale(${sh.toFixed(3)} 1)`}>
          <Tube from={[-1, 31]} to={B} />
          {bItem && (
            <g className={plain ? "text-ink" : undefined}>
              <Held kind={bItem} at={B} sh={sh} />
            </g>
          )}
          <path {...pp()} d={SIDE_TORSO} />
          <path
            fill={HATCH}
            opacity={0.55}
            d="M-5 31 Q-8 36 -7.4 44 L-6.6 56 L-7.2 82 L-4.6 82 Q-5.6 56 -5 31Z"
          />
          <path
            {...ln(IN)}
            d="M0 33 Q0.6 56 0 82 M-6 50 q2 2 1.4 5 M4 46 q1.6 3 0.8 6 M-7.4 74 H7.6"
          />
          <SideBase kind={form.base} />
          {!plain && (
            <>
              <g transform="scale(0.62 1)">
                <Top kind={look.top} />
                <Neck kind={look.neck} />
              </g>
              <g transform="translate(-8 0) scale(0.5 1)">
                <Back kind={look.back} />
              </g>
              {/* 팔 장신구도 그 손이 내려가 있을 때만(몸짓에 쓰는 손엔 소지품·장신구를 숨김, 12/8) */}
              {(look.arm === "bandage" || look.arm === "watch") && aHang && (
                // 손목 띠: 팔을 들어도 팔뚝 방향을 따라 돌아간다(손에 든 물건처럼 떠 보이지 않게, 12/8)
                <g
                  transform={`translate(${A[0]} ${A[1]}) rotate(${((Math.atan2(A[1] - 31.6, A[0] - 1.4) * 180) / Math.PI - 90).toFixed(1)}) translate(-15 -64)`}
                >
                  <Arm kind={look.arm} />
                </g>
              )}
              {look.arm === "bracelet" && bHang && (
                <g transform={`translate(${B[0] + 15} ${B[1] - 64})`}>
                  <Arm kind={look.arm} />
                </g>
              )}
              {look.arm === "ribbon" && (
                <g transform="scale(0.62 1)">
                  <Arm kind="ribbon" />
                </g>
              )}
              {look.arm === "nametag" && (
                <g transform="scale(-0.62 1)">
                  <Arm kind="nametag" />
                </g>
              )}
            </>
          )}
          <path {...ln(IN)} opacity={form.hunch} d="M-7 32 q2 -4 6 -4.4" />
          <g transform={head}>
            <path {...pp()} d="M-2.4 21 L-2.6 28.8 Q0 29.6 2.6 28.8 L2.6 21z" />
            <path
              fill={HATCH}
              opacity={0.6}
              d="M-2.4 22 L-2.6 27 Q-1 27.6 0 27.4 L0 22z"
            />
            {form.creases && (
              <path
                {...ln(0.3)}
                d="M-1.8 24 q2 0.8 4 0 M-1.6 25.8 q1.8 0.6 3.6 0"
              />
            )}
            <path {...pp()} d={SIDE_HEAD} />
            <path
              {...ln(IN)}
              d="M4.2 15.4 h1.3 M3.8 13.6 q1 -0.6 2.2 0 M5.2 20.6 h1.1"
            />
            <path
              {...pp(IN)}
              d="M-0.4 15 q-1.8 -0.2 -1.6 2.2 q0.4 1.8 1.6 1.8"
            />
            <SideHair kind={hk} ink={form.ink} />
            {!plain && <HeadWear kind={look.head} />}
          </g>
          <Tube from={[1.4, 31.6]} to={A} />
          <Held kind={aItem} at={A} sh={sh} />
        </g>
        {frame.fx && <BodyFx kind={frame.fx} hand={A} extra={props} />}
      </g>
    </g>
  );
}

function BodyFx({
  kind,
  hand,
  extra,
}: {
  kind: string;
  hand: [number, number];
  extra?: SceneProps;
}) {
  const B = { ...BODY_FX, ...extra?.body };
  const H = { ...HAND_FX, ...extra?.hand };
  const ks = kind.split(" ");
  const body = ks
    .map((k) => B[k] ?? "")
    .join(" ")
    .trim();
  const held = ks.filter((k) => H[k]);
  return (
    <>
      {body && <path {...ln(0.55)} d={body} />}
      {held.map((k) => (
        <path
          key={k}
          {...pp(0.6)}
          transform={`translate(${hand[0]} ${hand[1]})`}
          d={H[k]}
        />
      ))}
    </>
  );
}

function SideFx({
  kind,
  front = false,
  extra,
}: {
  kind: string;
  front?: boolean;
  extra?: SceneProps;
}) {
  const Ls = { ...L, ...extra?.line };
  const Fs = { ...F, ...extra?.fill };
  const parts = kind
    .split(" ")
    .filter(
      (k) =>
        k &&
        !BODY_FX[k] &&
        !HAND_FX[k] &&
        !extra?.body?.[k] &&
        !extra?.hand?.[k],
    );
  if (front)
    return (
      <>
        {parts.map((k) =>
          FRONT[k] ? (
            <g key={k}>
              <path {...pp(0.6)} d={FRONT[k][0]} />
              <path {...ln(0.35)} d={FRONT[k][1]} />
            </g>
          ) : null,
        )}
      </>
    );
  return (
    <>
      {parts.map((k) =>
        Fs[k] ? <path key={k} {...pp(0.6)} d={Fs[k]} /> : null,
      )}
      <path
        {...ln(0.55)}
        d={["floor", ...parts, parts.some((k) => F[k]) ? "bedlegs" : ""]
          .map((k) => Ls[k] ?? "")
          .join(" ")}
      />
    </>
  );
}

type Timing = { start: number; end?: number } | null;

const ms = (n: number) => `${Math.round(n)}ms`;
const frameStyle = (t: Timing) =>
  t
    ? {
        animation:
          `qt-show ${ms(FADE_MS)} ease-out ${ms(t.start)} both` +
          (t.end !== undefined
            ? `, qt-hide ${ms(FADE_MS)} ease-in ${ms(t.end)} forwards`
            : ""),
      }
    : undefined;

/** 장면 안 이동(at → to): 겹쳐 바뀐 뒤 MOVE_MS 동안 ease-in-out, 그다음 머무름. 동작 줄이기면 도착 자리. */
function Mover({
  at = [0, 0],
  to,
  t,
  children,
}: {
  at?: [number, number];
  to?: [number, number];
  t: Timing;
  children: React.ReactNode;
}) {
  if (!to || !t)
    return <g transform={`translate(${(to ?? at).join(" ")})`}>{children}</g>;
  return (
    <g
      className="qt-move"
      style={
        {
          "--x0": `${at[0]}px`,
          "--y0": `${at[1]}px`,
          "--x1": `${to[0]}px`,
          "--y1": `${to[1]}px`,
          animation: `qt-move ${ms(MOVE_MS)} ease-in-out ${ms(t.start + FADE_MS / 2)} both`,
        } as React.CSSProperties
      }
    >
      {children}
    </g>
  );
}

const EXTRA: Record<
  Extra,
  {
    x: number;
    s: number;
    dir: 1 | -1;
    hair: string;
    f: PoseFrame;
    kid?: boolean;
    always?: boolean;
  }
> = {
  leaver: {
    x: 44,
    s: 0.86,
    dir: 1,
    hair: "bob",
    f: { legs: "walk", rot: 4, A: [12, 56], B: [-10, 58] },
    always: true,
  },
  listener: { x: 36, s: 0.9, dir: -1, hair: "short", f: {}, always: true },
  crowd: {
    x: 48,
    s: 0.88,
    dir: -1,
    hair: "bob",
    f: { A: [14, 22] },
    always: true,
  },
  coworker: { x: 64, s: 0.9, dir: -1, hair: "short", f: {} },
  interviewer: {
    x: 64,
    s: 0.9,
    dir: -1,
    hair: "neat",
    f: { dy: 26, legs: "sit", A: [16, 56] },
  },
  kid: { x: 30, s: 0.95, dir: -1, hair: "kid", f: {}, kid: true },
  partner: { x: 42, s: 0.92, dir: -1, hair: "bob", f: {}, always: true },
  friend: { x: 30, s: 0.92, dir: -1, hair: "short", f: {} },
};

/** 몸짓 한 장면: 소품(뒤) · 동행 · 잠깐 나오는 사람 · 주인공(옆모습 전신) · 이불(앞). 사람만 나이 키(form.h)로 줄인다. */
function SideScene({
  look,
  form,
  age,
  pose,
  frame,
  poseHand,
  t,
}: {
  look: Look;
  form: AgeForm;
  age: number;
  pose: Pose;
  frame: PoseFrame;
  poseHand: string;
  t: Timing;
}) {
  const kidForm = ageForm(6);
  const person = (
    x: number,
    s: number,
    dir: 1 | -1,
    hair: string,
    key: string | number,
    f: PoseFrame,
    act: Actor | undefined,
    fm: AgeForm,
    cane = false,
  ) => {
    const k = s * fm.h;
    return (
      <Mover
        key={key}
        at={[act?.dx ?? 0, 0]}
        to={act?.to !== undefined ? [act.to, 0] : undefined}
        t={t}
      >
        <g
          transform={`translate(${x} ${(127 * (1 - k)).toFixed(2)}) scale(${dir * k} ${k})`}
        >
          <SidePerson
            look={PLAIN}
            form={fm}
            frame={act?.f ?? f}
            plain
            hair={hair}
            cane={cane}
          />
        </g>
      </Mover>
    );
  };
  const kind: Extra | undefined = frame.ex?.kind ?? pose.extra;
  const exDef = kind ? EXTRA[kind] : undefined;
  const c = look.companion;
  const partnerHere = c === "partner" || c === "partner-close";
  const exShown =
    !!exDef &&
    !frame.ex?.hide &&
    (exDef.always || !!frame.ex) &&
    !(kind === "partner" && partnerHere);
  const mateDir: 1 | -1 = pose.mates === "away" ? 1 : (frame.mate?.dir ?? -1);
  let mates = null;
  // 동행은 그 장면에 필요한 몸짓(mates 지정)에서만 나온다: 혼자 하는 이야기에 서 있는 사람이 끼지 않게
  if (c && pose.mates && !frame.mate?.hide) {
    if (partnerHere) {
      const x = pose.extra === "partner" ? 42 : 34;
      const s = 0.92;
      const k = s * form.h;
      const y = 127 * (1 - k);
      // 손을 잡는 장면이면 짝의 앞손이 주인공 앞손에 닿게(짝 좌표로 바꿈, 짝은 왼쪽을 봄)
      const A = reachable([1.4, 31.6], frame.A ?? HANG_A);
      const touch =
        pose.mates === "toward" &&
        frame.A &&
        frame.A[0] > 12 &&
        frame.A[1] > 36 &&
        !frame.mate?.f;
      // 주인공 앞손의 장면 좌표 → 짝 좌표(짝은 왼쪽을 봄)
      const wx = (frame.at?.[0] ?? 0) + A[0] * form.sh * form.h;
      const wy = 127 - (127 - (A[1] + (frame.dy ?? 0))) * form.h;
      const f: PoseFrame = touch
        ? { A: [(wx - x) / (mateDir * k * form.sh), (wy - y) / k] }
        : {};
      mates = person(x, s, mateDir, "bob", "p", f, frame.mate, form, age === 3);
    } else if (c === "friend")
      mates = person(36, 0.9, mateDir, "short", "f", {}, frame.mate, form);
    else if (c === "friends")
      mates = (
        <>
          {person(30, 0.86, mateDir, "bun", 1, {}, frame.mate, form)}
          {person(42, 0.82, mateDir, "short", 2, {}, frame.mate, form)}
          {person(54, 0.78, mateDir, "curly", 3, {}, frame.mate, form)}
        </>
      );
  }
  let extra = null;
  if (exShown && exDef && kind) {
    const dir = frame.ex?.dir ?? exDef.dir;
    if (kind === "partner" && !frame.ex?.f) {
      const k2 = exDef.s * form.h;
      const A = reachable([1.4, 31.6], frame.A ?? HANG_A);
      const wx = (frame.at?.[0] ?? 0) + A[0] * form.sh * form.h;
      const wy = 127 - (127 - (A[1] + (frame.dy ?? 0))) * form.h;
      const touch = frame.A && frame.A[0] > 12 && frame.A[1] > 36;
      const f: PoseFrame = touch
        ? {
            A: [
              (wx - exDef.x) / (dir * k2 * form.sh),
              (wy - 127 * (1 - k2)) / k2,
            ],
          }
        : {};
      return (
        <SceneShell
          frame={frame}
          form={form}
          look={look}
          poseHand={poseHand}
          t={t}
          props={pose.props}
        >
          {mates}
          {person(
            exDef.x,
            exDef.s,
            dir,
            exDef.hair,
            "x",
            f,
            undefined,
            form,
            age === 3,
          )}
        </SceneShell>
      );
    }
    const fm = exDef.kid ? kidForm : form;
    extra =
      kind === "crowd" ? (
        <>
          {person(exDef.x, exDef.s, dir, "bob", "c1", exDef.f, frame.ex, fm)}
          {person(
            exDef.x + 14,
            0.82,
            dir,
            "short",
            "c2",
            { A: [10, 18] },
            undefined,
            fm,
          )}
          {person(
            exDef.x + 26,
            0.95,
            dir,
            "kid",
            "c3",
            { A: [12, 14] },
            undefined,
            kidForm,
          )}
        </>
      ) : (
        person(exDef.x, exDef.s, dir, exDef.hair, "x", exDef.f, frame.ex, fm)
      );
  }
  return (
    <SceneShell
      frame={frame}
      form={form}
      look={look}
      poseHand={poseHand}
      t={t}
      props={pose.props}
    >
      {extra}
      {mates}
    </SceneShell>
  );
}

function SceneShell({
  frame,
  form,
  look,
  poseHand,
  t,
  props,
  children,
}: {
  frame: PoseFrame;
  form: AgeForm;
  look: Look;
  poseHand: string;
  t: Timing;
  props?: SceneProps;
  children: React.ReactNode;
}) {
  const k = form.h;
  return (
    <g
      transform={`translate(0 ${(SIDE_FLOOR - 127 * SIDE_K).toFixed(2)}) scale(${SIDE_K})`}
    >
      <SideFx kind={frame.fx ?? ""} extra={props} />
      <g className="text-muted">{children}</g>
      <Mover at={frame.at} to={frame.to} t={t}>
        <g
          transform={`translate(0 ${(127 * (1 - k)).toFixed(2)}) scale(${k.toFixed(3)})`}
        >
          <SidePerson
            look={look}
            form={form}
            frame={frame}
            poseHand={poseHand}
            props={props}
          />
        </g>
      </Mover>
      <SideFx kind={frame.fx ?? ""} front extra={props} />
    </g>
  );
}

/** 몸짓 컷(두 장면: 행동 → 결과, 12/10). still이면 마지막 장면만 정지(동작 줄이기). */
function SideCut({
  look,
  form,
  age,
  pose,
  poseHand,
  still,
}: {
  look: Look;
  form: AgeForm;
  age: number;
  pose: Pose;
  poseHand: string;
  still: boolean;
}) {
  if (still)
    return (
      <SideScene
        look={look}
        form={form}
        age={age}
        pose={pose}
        frame={pose.frames[pose.frames.length - 1]}
        poseHand={poseHand}
        t={null}
      />
    );
  return (
    <g
      className="qt-side"
      style={{
        animation: `qt-in ${ms(TURN_MS)} ease-in-out both, qt-out ${ms(TURN_MS)} ease-in-out ${ms(POSE_MS - TURN_MS)} forwards`,
      }}
    >
      {pose.frames.map((f, i) => {
        const start = i === 0 ? 0 : TURN_MS + i * FRAME_MS - FADE_MS / 2;
        const end =
          i === pose.frames.length - 1 ? undefined : TURN_MS + (i + 1) * FRAME_MS - FADE_MS / 2;
        const t = { start, end };
        return (
          <g key={i} style={frameStyle(t)}>
            <SideScene
              look={look}
              form={form}
              age={age}
              pose={pose}
              frame={f}
              poseHand={poseHand}
              t={{ start: i === 0 ? TURN_MS : start, end }}
            />
          </g>
        );
      })}
    </g>
  );
}

export function Figure({
  look,
  age,
  years,
  pose,
  poseHand = "",
  still = false,
}: {
  look: Look;
  age: number;
  years: number;
  pose?: string;
  poseHand?: string;
  still?: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const clip = `qc${uid}`;
  const form = ageForm(years);
  const P = pose ? POSES[pose] : undefined;
  return (
    <>
      <defs>
        <clipPath id={clip}>
          <path d={TORSO} />
        </clipPath>
      </defs>
      {look.fx === "wind" && !P && <Wind />}
      {/* 키: 발(84) 기준 축척, 걷는 동안 서서히(quick-age). 몸짓 동안 뒷모습은 돌아서며 사라졌다가, 컷 끝 돌아서기와 함께 걷기 시작 */}
      {!(P && still) && (
        <g
          className="quick-age"
          style={css(
            `translate(0px, ${(84 * (1 - form.h)).toFixed(2)}px) scale(${form.h.toFixed(3)})`,
          )}
        >
          <g
            className="qt-back"
            style={
              P
                ? {
                    animation: `qt-out ${ms(TURN_MS)} ease-in-out both, qt-in ${ms(TURN_MS)} ease-in-out ${ms(POSE_MS - TURN_MS)} forwards`,
                  }
                : undefined
            }
          >
            {look.companion && (
              <Companion
                kind={look.companion}
                form={form}
                age={age}
                clipId={clip}
              />
            )}
            <Person look={look} form={form} clipId={clip} />
          </g>
        </g>
      )}
      {P && (
        <SideCut
          look={look}
          form={form}
          age={age}
          pose={P}
          poseHand={poseHand}
          still={still}
        />
      )}
    </>
  );
}

type Props = {
  state: WalkerState;
  look: Look;
  /** 걸음 수: 앞으로 바뀌면 몸짓 컷(POSE_MS) 뒤 걷는 프레임을 한 번. 없으면 정지(썸네일). */
  steps?: number;
  /** 방금 답의 몸짓 id(POSES). */
  pose?: string;
  /** 바뀌면 진행 중인 몸짓 컷을 건너뛰고 바로 걷는다(화면 누름·다음 넘김). */
  skip?: number;
  className?: string;
  /**
   * 걷는 동안 크게(12/10 사용자 "걸어가는 캐릭터 크기 좀 키워줘, 하반신 조금 더"): 뒷모습만 1.1배로, 아래로 허벅지 중간(y 88, 허리 아래 약 8)까지.
   * 12/10 1.2배·y 94는 장면 칸이 커져 375×667에서 답 버튼이 화면 밖으로 밀려 사용자 결정 "조금 덜 키움"으로 줄임(장면 칸 36 → 32rem, 카드는 이야기 아래 8.75rem).
   * 몸짓 컷(옆모습)은 원래 크기·구도 그대로(전환 장면은 손대지 않음).
   */
  tall?: boolean;
};

/** tall일 때 보이는 범위(viewBox 아래끝)와 배율. */
const TALL_BOTTOM = 88;
const TALL_K = 1.1;

export function RoadCharacter({
  state,
  look,
  steps,
  pose,
  skip = 0,
  className = "",
  tall = false,
}: Props) {
  const key = `${lookKey(look, state.age)}|${state.years}`;
  // 바뀐 부위만 반짝: 직전 모습을 상태로 들고 있다가 모습이 바뀌면 그 차이를 기록(렌더 중 갱신 패턴)
  const [track, setTrack] = useState({
    key,
    look,
    changed: [] as Slot[],
    n: 0,
  });
  if (track.key !== key)
    setTrack({
      key,
      look,
      changed: changedSlots(track.look, look),
      n: track.n + 1,
    });
  const [posing, setPosing] = useState<{
    id: string;
    n: number;
    still: boolean;
  } | null>(null);
  // 화면에 보이는 나이: 몸짓 동안은 이전 나이, 걷기 시작하면 새 나이로(그사이 transform 전환)
  const [shownYears, setShownYears] = useState(state.years);
  const years = steps === undefined ? state.years : shownYears;
  const root = useRef<HTMLDivElement>(null);
  const seen = useRef(steps);
  const finish = useRef<(() => void) | null>(null);
  useEffect(() => {
    const el = root.current;
    if (
      !el ||
      steps === undefined ||
      seen.current === undefined ||
      seen.current === steps
    )
      return;
    const forward = steps > seen.current;
    seen.current = steps;
    const next = state.years;
    const walk = () => {
      el.classList.remove("quick-walking");
      void el.offsetWidth;
      el.classList.add("quick-walking");
    };
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timers: number[] = [];
    const clear = () => timers.splice(0).forEach((t) => window.clearTimeout(t));
    finish.current = null;
    if (!forward || !pose) {
      timers.push(
        window.setTimeout(() => {
          setPosing(null);
          setShownYears(next);
        }, 0),
      );
      walk();
    } else {
      el.classList.remove("quick-walking");
      timers.push(
        window.setTimeout(
          () => setPosing({ id: pose, n: steps, still: reduce }),
          0,
        ),
      );
      const end = (now: boolean) => {
        if (now) {
          // 건너뛰기: 걸음이 끝난 자리(뒷모습·선 자세)로 바로(12/10: 카드는 걷기가 끝난 뒤라 건너뛰면 곧장 카드)
          clear();
          finish.current = null;
          el.classList.remove("quick-walking");
          setPosing(null);
          timers.push(window.setTimeout(() => setShownYears(next), 40));
          return;
        }
        // 컷 끝 돌아서기(TURN)와 함께 걷기 시작, 컷이 끝나면 옆모습을 내리고 새 나이로
        timers.push(
          window.setTimeout(walk, reduce ? STILL_MS : POSE_MS - TURN_MS),
        );
        timers.push(
          window.setTimeout(() => setPosing(null), reduce ? STILL_MS : POSE_MS),
        );
        timers.push(
          window.setTimeout(
            () => setShownYears(next),
            (reduce ? STILL_MS : POSE_MS) + 40,
          ),
        );
      };
      end(false);
      finish.current = () => end(true);
    }
    return clear;
  }, [steps, pose, state.years]);
  useEffect(() => {
    if (skip) finish.current?.();
  }, [skip]);
  const big = tall && !posing;
  return (
    <div
      ref={root}
      aria-hidden
      className={`pointer-events-none ${className}`}
      data-walker={key}
      data-pose={posing?.id ?? ""}
      data-years={years}
    >
      {/* 상반신 구도: 허리 아래(y 80~)는 잘림. 어깨너머로 뒤따라가는 시점. 몸짓 컷 동안만 위로 넘쳐 전신.
          tall(걷는 동안): 허벅지 중간(y 88)까지 보이고 1.1배 → 칸 높이의 88/80×1.1 = 121%, 아래끝·가운데 맞춤 */}
      <svg
        viewBox={big ? `-60 0 120 ${TALL_BOTTOM}` : "-60 0 120 80"}
        preserveAspectRatio="xMidYMax meet"
        className={`w-auto text-ink ${big ? "qw-tall" : "h-full"}`}
        style={big ? { height: `${((TALL_BOTTOM / 80) * TALL_K * 100).toFixed(1)}%` } : undefined}
        overflow={posing ? "visible" : undefined}
      >
        {/* 연필 소묘 필터는 그림 전체에 한 번(부위·프레임마다 걸지 않음) */}
        <g {...sketch("fig")}>
        <Figure
          key={posing ? `p${posing.n}` : "w"}
          look={look}
          age={state.age}
          years={years}
          pose={posing?.id}
          still={posing?.still}
          poseHand={state.marks.at(-1)?.look.hand ?? ""}
        />
        </g>
        {steps !== undefined &&
          !posing &&
          track.n > 0 &&
          track.changed.length > 0 && (
            <g key={track.n} className="quick-sparkle" {...ln(0.6)}>
              <path
                d={track.changed
                  .filter((s) => s !== "pattern" && s !== "hair")
                  .map((s) => {
                    const [x, y] = ANCHOR[s];
                    return `M${x - 5} ${y - 3} v4 M${x - 7} ${y - 1} h4 M${x + 5} ${y + 2} v3 M${x + 3.5} ${y + 3.5} h3`;
                  })
                  .join(" ")}
              />
            </g>
          )}
      </svg>
    </div>
  );
}
