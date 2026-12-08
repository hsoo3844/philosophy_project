"use client";

import { useEffect, useRef, useState } from "react";
import type { WalkerItem, WalkerState } from "@/lib/quick/flow";

/**
 * 길 위 캐릭터(사용자 12/8 "길 중간에 사용자에 맞는 캐릭터, 선택지에 따라 변하는").
 * 연필선 뒷모습, 이 사이트 그림 결(선 + 종이색 채움). 특정 게임 캐릭터를 본뜨지 않은 자체 그림.
 * - 나이: 아이 → 학생 → 어른 → 노인(굽은 등·지팡이).
 * - 소지품: 지금까지 기대보다 높아진 결 위 1~2개(우산·도시락·배낭·가벼운 가방·챙 넓은 모자·목도리), 단정한 코트(통제와 받아들임).
 * - 동행: 짝(손을 잡음) · 친구(작은 실루엣) · 없음.
 * 상반신 구도(사용자 12/8 "상반신만 보여도 됨"): 화면 아래 가장자리에 걸쳐 허리 아래는 잘림.
 * 걸음(steps가 바뀔 때)마다 어깨·머리 위아래 흔들림 두 번 + 팔 2프레임 번갈아(quick-walking, 1.15초). 모습이 바뀌면 잠깐 반짝(opacity만).
 * 동작 줄이기면 서 있는 모습만, 반짝임도 없음(전역 규칙).
 */

type Body = { hr: number; head: number; sh: number; hip: number; sw: number; hunch?: boolean };
const BODY: Record<WalkerState["age"], Body> = {
  0: { hr: 10, head: 45, sh: 56, hip: 72, sw: 6 },
  1: { hr: 9.5, head: 34, sh: 46, hip: 70, sw: 7.5 },
  2: { hr: 9, head: 20, sh: 32, hip: 63, sw: 9 },
  3: { hr: 9, head: 27, sh: 38, hip: 66, sw: 9, hunch: true },
};

const line = { fill: "none", stroke: "currentColor", strokeWidth: 0.85, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const paper = { ...line, fill: "var(--bg)" } as const;
const lead = { ...line, fill: "currentColor", fillOpacity: 0.28 } as const;

/** 다리·팔: 0 서 있음, 1·2 걷는 두 프레임(한쪽 발을 든 모습). */
function Limbs({ b, frame, x, armless }: { b: Body; frame: 0 | 1 | 2; x: number; armless: { l: boolean; r: boolean } }) {
  const leg = (side: -1 | 1, lift: boolean) =>
    lift ? `M${x + side * 3.5} ${b.hip} l${side * 0.5} ${(100 - b.hip) * 0.7} l${-side * 1} 4` : `M${x + side * 3.5} ${b.hip} l${side * 1} ${100 - b.hip}`;
  const arm = (side: -1 | 1, fwd: boolean) => `M${x + side * b.sw} ${b.sh + 2} l${side * (fwd ? 3 : 5)} ${b.hip - b.sh - (fwd ? 4 : 0)}`;
  return (
    <path
      {...line}
      d={[
        leg(-1, frame === 1),
        leg(1, frame === 2),
        armless.l ? "" : arm(-1, frame === 2),
        armless.r ? "" : arm(1, frame === 1),
      ].join(" ")}
    />
  );
}

/** 사람 하나(뒷모습). x는 가운데, 발은 y=100(화면에선 허리 아래가 잘려 상반신만). */
function Figure({ age, x = 0, items = [], coat = false, cane = false, holdL = false, mirror = false, hair = "cap" }: {
  age: WalkerState["age"];
  x?: number;
  items?: WalkerItem[];
  coat?: boolean;
  cane?: boolean;
  holdL?: boolean;
  mirror?: boolean;
  hair?: "cap" | "short";
}) {
  const b = BODY[age];
  const hem = coat ? b.hip + 9 : b.hip;
  const hands = { l: [x - b.sw - 5, b.hip - 2], r: [x + b.sw + 5, b.hip - 2] } as const;
  const handItems = items.filter((i) => i === "umbrella" || i === "lunch");
  // 손: 오른손은 지팡이가 먼저, 왼손은 짝의 손이 먼저
  const free = [!cane && "r", !holdL && "l"].filter(Boolean) as ("r" | "l")[];
  const held = handItems.slice(0, free.length).map((item, k) => ({ item, at: hands[free[k]] }));
  const torso = b.hunch
    ? `M${x - b.sw} ${b.sh + 2} q${b.sw} -9 ${b.sw * 2} 0 l2 ${hem - b.sh - 2} l${-b.sw * 2 - 4} 0z`
    : `M${x - b.sw} ${b.sh + 2} q${b.sw} -4 ${b.sw * 2} 0 l2 ${hem - b.sh - 2} l${-b.sw * 2 - 4} 0z`;
  const frames = (
    <>
      <g className="qw-stand">
        <Limbs b={b} frame={0} x={x} armless={{ l: holdL, r: cane }} />
      </g>
      <g className={mirror ? "qw-b" : "qw-a"}>
        <Limbs b={b} frame={1} x={x} armless={{ l: holdL, r: cane }} />
      </g>
      <g className={mirror ? "qw-a" : "qw-b"}>
        <Limbs b={b} frame={2} x={x} armless={{ l: holdL, r: cane }} />
      </g>
    </>
  );
  return (
    <g>
      {frames}
      <path {...paper} d={torso} />
      {coat && <path {...line} d={`M${x} ${b.sh + 4} L${x} ${hem} M${x - b.sw + 1} ${b.sh + 1} l4 5 M${x + b.sw - 1} ${b.sh + 1} l-4 5`} />}
      {items.includes("backpack") && (
        <path {...paper} d={`M${x - b.sw + 2} ${b.sh + 4} h${b.sw * 2 - 4} v${(b.hip - b.sh) * 0.62} q0 3 -3 3 h${-b.sw * 2 + 10} q-3 0 -3 -3z M${x - b.sw + 2} ${b.sh + 10} h${b.sw * 2 - 4}`} />
      )}
      {items.includes("bag") && (
        <>
          <path {...line} d={`M${x + b.sw - 1} ${b.sh + 1} L${x - b.sw - 3} ${b.hip - 4}`} />
          <path {...paper} d={`M${x - b.sw - 8} ${b.hip - 5} h9 v6 q0 2 -2 2 h-5 q-2 0 -2 -2z`} />
        </>
      )}
      {/* 머리(뒷모습: 머리카락이 덮음) */}
      <circle {...paper} cx={x} cy={b.head} r={b.hr} />
      {age === 3 ? (
        <path {...line} d={`M${x - 6} ${b.head - 4} q6 -4 12 0 M${x - 7} ${b.head + 1} q7 -3 14 0`} strokeWidth={0.6} />
      ) : hair === "short" ? (
        <path {...lead} d={`M${x - b.hr} ${b.head + 1} q0 -${b.hr + 1} ${b.hr} -${b.hr + 1} q${b.hr} 0 ${b.hr} ${b.hr + 1} q-${b.hr} -3 -${b.hr * 2} 0z`} />
      ) : (
        <path {...lead} d={`M${x - b.hr} ${b.head + 3} q0 -${b.hr + 3} ${b.hr} -${b.hr + 3} q${b.hr} 0 ${b.hr} ${b.hr + 3} q-2 4 -4 5 q-${b.hr - 4} -3 -${b.hr * 2 - 8} 0 q-2 -1 -4 -5z`} />
      )}
      {age === 0 && hair === "cap" && <path {...line} d={`M${x + 1} ${b.head - b.hr - 1} q3 -5 6 -3`} />}
      {items.includes("hat") && (
        <path {...paper} d={`M${x - b.hr - 7} ${b.head - 3} q${b.hr + 7} -6 ${b.hr * 2 + 14} 0 q-${b.hr + 7} 5 -${b.hr * 2 + 14} 0z M${x - b.hr + 2} ${b.head - 4} q0 -${b.hr + 1} ${b.hr - 2} -${b.hr + 1} q${b.hr - 2} 0 ${b.hr - 2} ${b.hr + 1}`} />
      )}
      {items.includes("scarf") && (
        <path {...paper} d={`M${x - b.sw + 1} ${b.sh - 1} q${b.sw - 1} 4 ${b.sw * 2 - 2} 0 l0 4 q-${b.sw - 1} 4 -${b.sw * 2 - 2} 0z M${x + 2} ${b.sh + 3} q3 7 -1 13 l4 1 q3 -7 1 -14`} />
      )}
      {cane && <path {...line} d={`M${x + b.sw} ${b.sh + 2} L${x + b.sw + 8} ${b.hip - 4} M${x + b.sw + 6} ${b.hip - 6} q4 -3 6 1 L${x + b.sw + 13} 100`} />}
      {held.map(({ item, at: [hx, hy] }) =>
        item === "umbrella" ? (
          <path key={item} {...paper} d={`M${hx} ${hy + 2} q1 4 -3 4 M${hx} ${hy + 2} L${hx + (hx > x ? 5 : -5)} ${hy - 30} M${hx + (hx > x ? 2.5 : -2.5)} ${hy - 15} l${hx > x ? 0.5 : -3.5} -14 l2.5 -3 l2.5 3 l${hx > x ? -3.5 : 0.5} 14z`} />
        ) : (
          <path key={item} {...paper} d={`M${hx - 5} ${hy} h10 v7 h-10z M${hx - 2} ${hy} q2 -4 4 0`} />
        ),
      )}
    </g>
  );
}

/** 모습이 같은지 견주는 값(반짝임·e2e 확인용). */
export function walkerKey(s: WalkerState) {
  return [s.age, s.items.join("+") || "-", s.companion ?? "-"].join("|");
}

export function RoadCharacter({ state, steps, className = "" }: { state: WalkerState; steps: number; className?: string }) {
  const key = walkerKey(state);
  const [firstKey] = useState(key);
  const root = useRef<HTMLDivElement>(null);
  const seen = useRef(steps);
  // 걸음(앞으로·뒤로)마다 걷는 프레임을 한 번
  useEffect(() => {
    const el = root.current;
    if (!el || seen.current === steps) return;
    seen.current = steps;
    el.classList.remove("quick-walking");
    void el.offsetWidth;
    el.classList.add("quick-walking");
  }, [steps]);
  const { age, items, companion } = state;
  const coat = state.schools.includes("stoic");
  return (
    <div ref={root} aria-hidden className={`pointer-events-none ${className}`} data-walker={key}>
      {/* 상반신 구도(사용자 12/8): 허리 아래(y 80~)는 잘림. 어깨너머로 뒤따라가는 시점 */}
      <svg viewBox="-60 4 120 76" preserveAspectRatio="xMidYMax meet" className="h-full w-auto text-ink">
        {companion === "partner" && (
          <>
            <Figure age={age} x={-27} mirror hair="short" />
            <path {...line} d={`M${-27 + BODY[age].sw} ${BODY[age].sh + 2} q8 ${BODY[age].hip - BODY[age].sh} ${27 - BODY[age].sw - 1} 0`} />
          </>
        )}
        {companion === "friend" && (
          <g transform={`translate(-30 ${age === 0 ? 8 : 18}) scale(${age === 0 ? 0.92 : 0.82})`}>
            <Figure age={age === 3 ? 2 : age} mirror hair="short" />
          </g>
        )}
        <Figure age={age} items={items} coat={coat} cane={age === 3} holdL={companion === "partner"} />
        {key !== firstKey && (
          <g key={key} className="quick-sparkle" {...line} strokeWidth={0.8}>
            <path d="M-22 18 v8 M-26 22 h8 M24 8 v8 M20 12 h8 M18 52 v6 M15 55 h6 M-20 60 v6 M-23 63 h6" />
          </g>
        )}
      </svg>
    </div>
  );
}
