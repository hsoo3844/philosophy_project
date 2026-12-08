"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { WalkerState } from "@/lib/quick/flow";
import { changedSlots, lookKey, type Look, type Slot } from "@/lib/quick/look";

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

/** 소매 하나: 어깨에서 손까지 두께 있는 팔 + 소맷부리 + 손. */
function Sleeve({
  side,
  hand,
  swing,
}: {
  side: 1 | -1;
  hand: readonly [number, number];
  swing: number;
}) {
  const [hx, hy0] = hand;
  const hy = hy0 + swing;
  const s = side;
  const elbowX = s * 14.4;
  const elbowY = 48 + swing * 0.4;
  return (
    <>
      <path
        {...pp()}
        d={`M${s * 11.6} 30.6 Q${s * 14.4} 32 ${s * 14.6} 38 L${elbowX + s * 1.6} ${elbowY} L${hx + s * 2} ${hy - 3} L${hx - s * 1.8} ${hy - 3.4} L${elbowX - s * 2} ${elbowY + 1} L${s * 12} 39z`}
      />
      <path
        {...ln(IN)}
        d={`M${elbowX - s * 1.4} ${elbowY - 1} q${s * 1.4} 1 ${s * 2.6} 0 M${hx + s * 2} ${hy - 4.6} L${hx - s * 1.8} ${hy - 5}`}
      />
      <path
        fill={HATCH}
        opacity={0.5}
        d={`M${elbowX + s * 1.6} ${elbowY} L${hx + s * 2} ${hy - 3} L${hx + s * 0.8} ${hy - 3.2} L${elbowX + s * 0.4} ${elbowY}z`}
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
        <Sleeve side={1} hand={reach} swing={0} />
      ) : (
        <Sleeve side={1} hand={HAND.R} swing={swing("R")} />
      )}
      {look.handL === "hold" ? (
        <Sleeve side={-1} hand={HOLD} swing={0} />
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
      return (
        <g transform="rotate(-20 -14.4 49)">
          <path {...pp(IN)} d="M-17 47.6 h5.4 v2.8 h-5.4z" />
          <path {...lead(0.12)} d="M-15.2 47.6 h1.8 v2.8 h-1.8z" />
          <circle cx={-16.3} cy={48.6} r={0.25} fill="currentColor" />
          <circle cx={-12.4} cy={49.4} r={0.25} fill="currentColor" />
        </g>
      );
    case "ribbon":
      return (
        <>
          <path
            {...pp(IN)}
            d="M11.4 39 l-1.6 6 l1.6 -1 l1 1.6z M13.4 39 l1.6 6 l-1.6 -1 l-1 1.6z"
          />
          <circle {...pp()} cx={12.4} cy={37.6} r={2.4} />
          <circle {...ln(IN)} cx={12.4} cy={37.6} r={1.2} />
        </>
      );
    case "watch":
      return (
        <>
          <path
            {...lead(0.25, IN)}
            d="M12.8 58.4 l4.4 -0.4 l0.2 2 l-4.4 0.4z"
          />
          <path {...ln(0.3)} d="M14 58.4 l0.2 1.8 M16 58.2 l0.2 1.8" />
        </>
      );
    case "nametag":
      return (
        <>
          <path {...pp(IN)} d="M-15.4 38.6 l3.6 -0.4 l0.4 5 l-3.6 0.4z" />
          <path
            {...ln(0.3)}
            d="M-14.8 40 h2.2 M-14.7 41.2 h1.6 M-14.6 42.4 h2"
          />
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
}: {
  look: Look;
  age: number;
  clipId: string;
  plain?: boolean;
  reach?: [number, number];
}) {
  const hunch = age === 3;
  return (
    <>
      {/* 다리(허리 아래는 잘림) */}
      <path {...ln()} d="M-5.6 72 L-6 84 M5.6 72 L6 84 M-1 74 V84 M1 74 V84" />
      <g className="qw-stand">
        <Arms look={look} frame={0} reach={reach} />
      </g>
      <g className="qw-a">
        <Arms look={look} frame={1} reach={reach} />
      </g>
      <g className="qw-b">
        <Arms look={look} frame={2} reach={reach} />
      </g>
      <Torso pattern={plain ? "" : look.pattern} clip={clipId} />
      {!plain && (
        <>
          <Top kind={look.top} />
          <Back kind={look.back} />
          <Arm kind={look.arm} />
        </>
      )}
      {/* 목 + 귀 + 머리 */}
      <g transform={hunch ? "translate(0 2.4)" : undefined}>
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
      {!plain && (
        <>
          <HandItem kind={look.handR} at={HAND.R} />
          {look.handL !== "hold" && <HandItem kind={look.handL} at={HAND.L} />}
        </>
      )}
    </>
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
}: {
  x: number;
  s: number;
  feet: number;
  hair: string;
  age: number;
  clipId: string;
  lean?: number;
  hold?: boolean;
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

export function Figure({ look, age }: { look: Look; age: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const clip = `qc${uid}`;
  const s = SCALE[age];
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
        <Person look={look} age={age} clipId={clip} />
      </g>
    </>
  );
}

type Props = {
  state: WalkerState;
  look: Look;
  /** 걸음 수: 바뀌면 걷는 프레임을 한 번. 없으면 정지(썸네일). */
  steps?: number;
  className?: string;
};

export function RoadCharacter({ state, look, steps, className = "" }: Props) {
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
  const root = useRef<HTMLDivElement>(null);
  const seen = useRef(steps);
  useEffect(() => {
    const el = root.current;
    if (!el || steps === undefined || seen.current === steps) return;
    seen.current = steps;
    el.classList.remove("quick-walking");
    void el.offsetWidth;
    el.classList.add("quick-walking");
  }, [steps]);
  return (
    <div
      ref={root}
      aria-hidden
      className={`pointer-events-none ${className}`}
      data-walker={key}
    >
      {/* 상반신 구도: 허리 아래(y 80~)는 잘림. 어깨너머로 뒤따라가는 시점 */}
      <svg
        viewBox="-60 0 120 80"
        preserveAspectRatio="xMidYMax meet"
        className="h-full w-auto text-ink"
      >
        <Figure look={look} age={state.age} />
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
