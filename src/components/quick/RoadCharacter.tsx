"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { WalkerState } from "@/lib/quick/flow";
import { changedSlots, lookKey, type Look, type Slot } from "@/lib/quick/look";
import { POSES, type PoseFrame } from "@/lib/quick/poses";

/**
 * 길 위 캐릭터(사용자 12/8): 고른 답의 이야기에 나온 물건·흔적을 지닌 사람(look.ts).
 * 연필 일러스트 뒷모습 상반신: 머리카락 결·귀·목선·어깨 굴곡·옷 주름과 솔기, 바깥선 굵게·안쪽 가늘게, 빗금(해칭) 명암.
 * 자연스러운 사람 비율(머리 약 1/7.5). 허리 아래는 장면 아래 가장자리에서 잘린다. 자체 그림(특정 작품 화풍을 따르지 않음).
 * 걸음마다 어깨·머리 흔들림 두 번 + 팔 2프레임(quick-walking, 1.15초), 바뀐 부위 자리만 반짝(opacity). 동작 줄이기면 선 모습만.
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
const lead = (o: number, w = IN) =>
  ({ ...ln(w), fill: "currentColor", fillOpacity: o }) as const;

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
      </defs>
    </svg>
  );
}

const TORSO =
  "M-11 30 C-13 31 -13.6 34 -12.6 40 L-11 56 L-12 82 L12 82 L11 56 L12.6 40 C13.6 34 13 31 11 30 Q6 27.6 3.6 27 Q0 28 -3.6 27 Q-6 27.6 -11 30 Z";

function Hair({ kind, age }: { kind: string; age: number }) {
  const o = age === 3 ? 0.07 : 0.2;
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
function Torso({ pattern, clip }: { pattern: string; clip: string }) {
  return (
    <>
      <path {...pp()} d={TORSO} />
      <g clipPath={`url(#${clip})`}>
        <Pattern kind={pattern} />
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
  pose,
}: {
  look: Look;
  frame: 0 | 1 | 2;
  reach?: [number, number];
  pose?: PoseFrame;
}) {
  const swing = (side: "R" | "L") =>
    frame === 0 ? 0 : (frame === 1) === (side === "R") ? -2.4 : 1.8;
  const right = reach ?? pose?.R;
  const left = look.handL === "hold" ? HOLD : pose?.L;
  return (
    <>
      {right ? (
        <Sleeve side={1} hand={right} />
      ) : (
        <Sleeve side={1} hand={HAND.R} swing={swing("R")} />
      )}
      {left ? (
        <Sleeve side={-1} hand={left} />
      ) : (
        <Sleeve side={-1} hand={HAND.L} swing={swing("L")} />
      )}
    </>
  );
}

function HandItem({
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

function Neck({ kind }: { kind: string }) {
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

function HeadWear({ kind }: { kind: string }) {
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

const SCALE = [0.82, 0.92, 1, 0.97];

/** 사람 하나. companion이 아니면 주인공(흔적 전부), 동행이면 바탕 모습만. */
function Person({
  look,
  age,
  clipId,
  plain = false,
  reach,
  pose,
  caneL = false,
  poseHand = "",
}: {
  look: Look;
  age: number;
  clipId: string;
  plain?: boolean;
  reach?: [number, number];
  /** 몸짓 중이면 그 장면(걷기 팔 프레임 대신). */
  pose?: PoseFrame;
  /** 동행이 왼손에 지팡이(노년에 주인공 두 손이 찼을 때). */
  caneL?: boolean;
  /** 몸짓 중 이번 답으로 손에 든 물건(없으면 ""). 몸짓 중엔 이것만 손에 보이고, 이전 물건은 몸짓을 가리지 않게 잠시 숨긴다. */
  poseHand?: string;
}) {
  const hunch = age === 3;
  const body =
    pose && (pose.dy || pose.rot)
      ? `translate(0 ${pose.dy ?? 0}) rotate(${pose.rot ?? 0} 0 84)`
      : undefined;
  const head =
    [hunch ? "translate(0 2.4)" : "", pose?.head ?? ""].join(" ").trim() ||
    undefined;
  const handR = reach ?? pose?.R ?? HAND.R;
  const handL = pose?.L ?? HAND.L;
  return (
    <g transform={body}>
      {/* 다리(허리 아래는 잘림) */}
      <path {...ln()} d="M-5.6 72 L-6 84 M5.6 72 L6 84 M-1 74 V84 M1 74 V84" />
      {pose ? (
        <Arms look={look} frame={0} reach={reach} pose={pose} />
      ) : (
        <>
          <g className="qw-stand">
            <Arms look={look} frame={0} reach={reach} />
          </g>
          <g className="qw-a">
            <Arms look={look} frame={1} reach={reach} />
          </g>
          <g className="qw-b">
            <Arms look={look} frame={2} reach={reach} />
          </g>
        </>
      )}
      <Torso pattern={plain ? "" : look.pattern} clip={clipId} />
      {!plain && (
        <>
          <Top kind={look.top} />
          <Back kind={look.back} />
          <Arm kind={look.arm} />
        </>
      )}
      {/* 목 + 귀 + 머리 */}
      <g transform={head}>
        <path {...pp()} d="M-3.3 21 L-3.6 28 Q0 29.4 3.6 28 L3.3 21z" />
        <path
          fill={HATCH}
          opacity={0.6}
          d="M-3.2 22 L-3.4 26 Q0 27 3.4 26 L3.2 22z"
        />
        <path
          {...pp(IN)}
          d="M-6 15.4 q-2.2 -0.4 -1.9 2.6 q0.4 2.4 1.9 2.4 M6 15.4 q2.2 -0.4 1.9 2.6 q-0.4 2.4 -1.9 2.4"
        />
        <ellipse {...pp()} cx={0} cy={16.4} rx={6.1} ry={7.1} />
        <Hair kind={look.hair} age={age} />
        {!plain && <HeadWear kind={look.head} />}
      </g>
      {!plain && <Neck kind={look.neck} />}
      {hunch && <path {...ln(IN)} d="M-8 31 q8 -4.4 16 0" />}
      {!plain &&
        (pose ? (
          <>
            {poseHand && look.handR === poseHand && (
              <HandItem kind={look.handR} at={handR} />
            )}
            {!pose.L && look.handL !== "hold" && (
              <HandItem kind={look.handL} at={HAND.L} />
            )}
          </>
        ) : (
          <>
            <HandItem kind={look.handR} at={handR} />
            {look.handL !== "hold" && <HandItem kind={look.handL} at={handL} />}
          </>
        ))}
      {caneL && (
        // 동행 그림은 흐린 색이지만 지팡이만은 진하게(노년에 늘 보이게)
        <g className="text-ink">
          <HandItem kind="cane" at={HAND.L} />
        </g>
      )}
      {pose?.fx && <PoseFx kind={pose.fx} />}
    </g>
  );
}

/** 몸짓 효과(연필 선): 먼지·눈물·개미·부르는 소리·잠·달·박수·햇살·말풍선·김·동전·하트·한숨·음표·반짝. */
function PoseFx({ kind }: { kind: string }) {
  const d: Record<string, string> = {
    dust: "M-14 74 q-3 -2 -5 0 q-2 -3 -4 0 M14 72 q3 -2 5 0 q2 -3 4 0 M-10 66 l-2 -1 M12 64 l2 -1 M-17 70 l-1 -2",
    tears:
      "M-9 22 q-1.4 2.4 0 3.4 q1.4 -1 0 -3.4z M9 21 q-1.4 2.4 0 3.4 q1.4 -1 0 -3.4z M-11 28 q-1 1.8 0 2.6 q1 -0.8 0 -2.6z",
    ants: "M-10 79 h1 M-6 78.4 h1 M-2 79 h1 M2 78.6 h1 M6 79 h1 M10 78.4 h1 M14 79 h1",
    call: "M27 6 q3 4 0 8 M30 4 q4.6 6 0 12 M33 2 q6 8 0 16",
    z: "M18 2 h4 l-4 4 h4 M24 -4 h3 l-3 3 h3",
    moon: "M-26 6 a5 5 0 1 0 5 7 a4 4 0 1 1 -5 -7z M-18 2 l0.6 1.4 l1.4 0.2 l-1 1 l0.3 1.4 l-1.3 -0.7 l-1.3 0.7 l0.3 -1.4 l-1 -1 l1.4 -0.2z",
    sound: "M20 -6 q3 3 0 6 M23 -8 q4.4 5 0 10",
    clap: "M0 0 v-4 M-5 1 l-2 -3 M5 1 l2 -3 M-9 5 h-3 M9 5 h3",
    sun: "M24 2 a4 4 0 1 0 0.1 0 M24 -4 v-2 M30 2 h2 M18 2 h-2 M28.4 -2.4 l1.4 -1.4 M19.6 -2.4 l-1.4 -1.4",
    bubble:
      "M-34 30 q0 -6 8 -6 q8 0 8 6 q0 6 -8 6 l-3 3 l0.6 -3.4 q-5.6 -1 -5.6 -5.6z M-30 30 h0.6 M-26 30 h0.6 M-22 30 h0.6",
    steam: "M2 14 q-2 -3 0 -6 q2 -3 0 -6 M6 15 q-2 -3 0 -6 q2 -3 0 -6",
    coin: "M3 30 a2.4 2.4 0 1 0 0.1 0 M3 28.6 v2.8",
    heart: "M-8 4 q-3 -4 -6 -1 q-2 3 6 8 q8 -5 6 -8 q-3 -3 -6 1z",
    sigh: "M10 20 q6 -2 8 2 q4 0 4 4 q-2 3 -6 2 q-4 2 -6 -2 q-3 -2 0 -6z",
    notes:
      "M14 6 v-6 l5 -1.4 v6 M14 6 a1.4 1 0 1 1 -0.1 0 M19 4.6 a1.4 1 0 1 1 -0.1 0 M-18 4 v-5 M-18 4 a1.4 1 0 1 1 -0.1 0",
    sparkle: "M-16 30 v6 M-19 33 h6 M17 26 v6 M14 29 h6",
    wind: "M-34 10 q8 -3 14 0 M-36 18 q10 -2 18 1 M-32 26 q6 -2 11 0",
    office:
      "M18 20 h10 v16 h-10z M20 23 h2 M24 23 h2 M20 27 h2 M24 27 h2 M20 31 h2 M24 31 h2",
    check: "M18 40 l3 3 l6 -7",
    openbook:
      "M-10 46 q5 -2 10 0 q5 -2 10 0 v8 q-5 -2 -10 0 q-5 -2 -10 0z M0 46 v8 M-8 48.4 h5 M-8 50.6 h5 M2.6 48.4 h5 M2.6 50.6 h5",
    question: "M-3 -2 q0 -4 3 -4 q3 0 3 3 q0 2 -3 3 v2 M0 5.4 v0.4",
    antsup:
      "M19 70 h1.4 M22 69 h1.4 M25 70 h1.4 M28 69 h1.4 M31 70 h1.4 M34 69 h1.4 M20 74 q3 -3 6 0 M28 74 q3 -3 6 0",
  };
  // 여러 효과는 공백으로 나눠 함께
  return (
    <path
      {...ln(0.55)}
      d={kind
        .split(" ")
        .map((k) => d[k] ?? "")
        .join(" ")}
    />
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
  age,
  clipId,
  lean = 0,
  hold = false,
  cane = false,
}: {
  x: number;
  s: number;
  feet: number;
  hair: string;
  age: number;
  clipId: string;
  lean?: number;
  hold?: boolean;
  cane?: boolean;
}) {
  const y = feet - 84 * s;
  // 짝: 오른손이 주인공 왼손(HOLD)에 닿게(동행 좌표로 바꿈)
  const reach: [number, number] | undefined = hold
    ? [(HOLD[0] - x) / s, (HOLD[1] - y) / s]
    : undefined;
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${lean} 0 84)`}>
      <Person
        look={{ ...PLAIN, hair }}
        age={age}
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
  age,
  clipId,
}: {
  kind: string;
  age: number;
  clipId: string;
}) {
  const p = (close: boolean) => (
    <Mate
      x={close ? -15 : -19}
      s={0.8}
      feet={78}
      hair={age === 3 ? "plain" : "bob"}
      age={age}
      clipId={clipId}
      lean={close ? 4 : 0}
      hold
      cane={age === 3}
    />
  );
  const f = (x: number, s: number, hair: string) => (
    <Mate
      key={x}
      x={x}
      s={s}
      feet={70 + s * 10}
      hair={hair}
      age={age}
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

export function Figure({
  look,
  age,
  pose,
  poseHand = "",
}: {
  look: Look;
  age: number;
  pose?: string;
  poseHand?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const clip = `qc${uid}`;
  const s = SCALE[age];
  const frames = pose ? POSES[pose] : undefined;
  return (
    <>
      <defs>
        <clipPath id={clip}>
          <path d={TORSO} />
        </clipPath>
      </defs>
      {look.fx === "wind" && <Wind />}
      <g transform={`translate(0 ${84 * (1 - s)}) scale(${s})`}>
        {look.companion && (
          <Companion kind={look.companion} age={age} clipId={clip} />
        )}
        {frames ? (
          <>
            <g className="qp-a">
              <Person
                look={look}
                age={age}
                clipId={clip}
                pose={frames[0]}
                poseHand={poseHand}
              />
            </g>
            <g className="qp-b">
              <Person
                look={look}
                age={age}
                clipId={clip}
                pose={frames[1]}
                poseHand={poseHand}
              />
            </g>
          </>
        ) : (
          <Person look={look} age={age} clipId={clip} />
        )}
      </g>
    </>
  );
}

/** 몸짓 길이(ms). 이 뒤에 걷기(DepthScene도 같은 만큼 늦게 출발). */
export const POSE_MS = 1000;

type Props = {
  state: WalkerState;
  look: Look;
  /** 걸음 수: 앞으로 바뀌면 몸짓(POSE_MS) 뒤 걷는 프레임을 한 번. 없으면 정지(썸네일). */
  steps?: number;
  /** 방금 답의 몸짓 id(POSES). */
  pose?: string;
  className?: string;
};

export function RoadCharacter({
  state,
  look,
  steps,
  pose,
  className = "",
}: Props) {
  const key = lookKey(look, state.age);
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
  const [posing, setPosing] = useState<{ id: string; n: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const seen = useRef(steps);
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
    const walk = () => {
      el.classList.remove("quick-walking");
      void el.offsetWidth;
      el.classList.add("quick-walking");
    };
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (!forward || !pose || reduce) {
      const t = window.setTimeout(() => setPosing(null), 0);
      walk();
      return () => window.clearTimeout(t);
    }
    el.classList.remove("quick-walking");
    const t0 = window.setTimeout(() => setPosing({ id: pose, n: steps }), 0);
    const t1 = window.setTimeout(() => {
      setPosing(null);
      walk();
    }, POSE_MS);
    return () => {
      window.clearTimeout(t0);
      window.clearTimeout(t1);
    };
  }, [steps, pose]);
  return (
    <div
      ref={root}
      aria-hidden
      className={`pointer-events-none ${className}`}
      data-walker={key}
      data-pose={posing?.id ?? ""}
    >
      {/* 상반신 구도: 허리 아래(y 80~)는 잘림. 어깨너머로 뒤따라가는 시점 */}
      <svg
        viewBox="-60 0 120 80"
        preserveAspectRatio="xMidYMax meet"
        className="h-full w-auto text-ink"
      >
        <Figure
          key={posing ? `p${posing.n}` : "w"}
          look={look}
          age={state.age}
          pose={posing?.id}
          poseHand={state.marks.at(-1)?.look.hand ?? ""}
        />
        {steps !== undefined && track.n > 0 && track.changed.length > 0 && (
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
