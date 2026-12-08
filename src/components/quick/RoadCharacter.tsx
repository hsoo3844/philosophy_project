"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { WalkerState } from "@/lib/quick/flow";
import { changedSlots, lookKey, type Look, type Slot } from "@/lib/quick/look";

/**
 * 길 위 캐릭터(사용자 12/8 "선택에 따라, 성향에 맞게 최대한 많이 바뀌는 캐릭터").
 * 연필선 뒷모습 상반신(허리 아래는 장면 아래 가장자리에서 잘림), 이 사이트 그림 결(선 + 종이색 채움). 자체 그림.
 * 부위(머리·무늬·모자·목·상의·등·어깨·두 손·자세·동행)는 `walkerLook`(look.ts)이 정하고, 여기서는 레이어를 겹쳐 그리기만 한다.
 * 나이는 은은하게(키·흰머리·굽은 등·지팡이). 걸음마다 어깨·머리 흔들림 두 번 + 팔 2프레임(quick-walking, 1.15초).
 * 바뀐 부위만 잠깐 반짝(opacity). 동작 줄이기면 선 모습만(전역 규칙).
 */

const line = { fill: "none", stroke: "currentColor", strokeWidth: 0.85, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const thin = { ...line, strokeWidth: 0.5 } as const;
const paper = { ...line, fill: "var(--bg)" } as const;
const lead = (o: number) => ({ ...line, fill: "currentColor", fillOpacity: o }) as const;

const HEAD = 20;
const HR = 9;
const SH = 32;
const HIP = 63;
const SW = 9;
const HAND = { R: [14, 61], L: [-14, 61] } as const;

/** 부위마다 반짝임 자리. */
const ANCHOR: Record<Slot, [number, number]> = {
  hair: [0, 8],
  pattern: [0, 50],
  head: [0, 6],
  neck: [0, 30],
  top: [0, 56],
  back: [11, 44],
  shoulder: [12, 26],
  handR: [18, 60],
  handL: [-18, 60],
  posture: [0, 14],
  companion: [-30, 34],
};

function Hair({ kind, age }: { kind: string; age: number }) {
  const o = age === 3 ? 0.1 : 0.3;
  const cap = `M-9 ${HEAD + 2} q0 -11 9 -11 q9 0 9 11 q-2 3 -4 4 q-5 -3 -10 0 q-2 -1 -4 -4z`;
  switch (kind) {
    case "neat":
      return <path {...lead(o)} d={`${cap} M-3 ${HEAD - 9} q1 5 -1 9`} />;
    case "curly":
      return <path {...lead(o)} d={`M-9 ${HEAD + 3} q-2 -4 0 -6 q-1 -5 3 -6 q1 -4 6 -3 q4 -2 6 2 q5 0 4 5 q3 3 0 7 q-2 3 -5 2 q-4 -3 -9 0 q-3 0 -5 -1z`} />;
    case "short":
      return <path {...lead(o)} d={`M-9 ${HEAD} q0 -10 9 -10 q9 0 9 10 q-9 -3 -18 0z M-5 ${HEAD - 9} l-1 -2 M0 ${HEAD - 10} l0 -2 M5 ${HEAD - 9} l1 -2`} />;
    case "messy":
      return <path {...lead(o)} d={`${cap} M-7 ${HEAD - 7} l-4 -2 M6 ${HEAD - 8} l3 -4 M0 ${HEAD - 11} l1 -3 M9 ${HEAD} l3 1`} />;
    case "bun":
      return (
        <>
          <path {...lead(o)} d={cap} />
          <circle {...lead(o)} cx={0} cy={HEAD - 12} r={3.5} />
        </>
      );
    case "crop":
      return <path {...lead(o * 0.45)} d={`M-8.5 ${HEAD + 1} q0 -10 8.5 -10 q8.5 0 8.5 10 q-8.5 -2 -17 0z`} />;
    case "bob":
      return <path {...lead(o)} d={`M-10 ${HEAD + 7} q-1 -18 10 -18 q11 0 10 18 q-3 1 -5 -1 q-5 -2 -10 0 q-2 2 -5 1z`} />;
    default:
      return <path {...lead(o)} d={cap} />;
  }
}

function Top({ kind }: { kind: string }) {
  const torso = (hem: number, flare = 2) => `M${-SW} ${SH + 2} q${SW} -4 ${SW * 2} 0 l${flare} ${hem - SH - 2} l${-SW * 2 - flare * 2} 0z`;
  switch (kind) {
    case "coat":
      return (
        <>
          <path {...paper} d={torso(84, 3)} />
          <path {...line} d={`M0 ${SH + 3} V56 M0 70 V84 M-10 56 h20`} />
        </>
      );
    case "sweater":
      return (
        <>
          <path {...paper} d={torso(66)} />
          <path {...thin} d="M-10.5 62 h21 M-7 62 v4 M-3 62 v4 M1 62 v4 M5 62 v4" />
        </>
      );
    case "apron":
      return (
        <>
          <path {...paper} d={torso(66)} />
          <path {...line} d={`M-7 ${SH + 1} L5 54 M7 ${SH + 1} L-5 54 M-10 55 h20 M0 55 q-5 -3 -5 1 q0 4 5 -1 q5 -3 5 1 q0 4 -5 -1 M-1 56 l-3 7 M1 56 l3 7`} />
        </>
      );
    case "vest":
      return (
        <>
          <path {...paper} d={torso(66)} />
          <path {...lead(0.18)} d={`M${-SW + 2} ${SH + 3} q${SW - 2} -3 ${SW * 2 - 4} 0 l1 28 l${-SW * 2 + 2} 0z`} />
        </>
      );
    case "loose":
      return <path {...paper} d={`M${-SW} ${SH + 2} q${SW} -4 ${SW * 2} 0 l6 33 q-5 2 -10 0 q-5 2 -10 0 q-5 2 -10 0z`} />;
    case "hoodie":
      return (
        <>
          <path {...paper} d={torso(66)} />
          <path {...paper} d={`M-7 ${SH - 1} q7 10 14 0 q0 8 -7 10 q-7 -2 -7 -10z`} />
        </>
      );
    case "long":
      return (
        <>
          <path {...paper} d={torso(86, 5)} />
          <path {...line} d="M-11 56 q11 3 22 0 M3 57 l2 8 M-2 64 q1 10 -1 20" />
        </>
      );
    default:
      return <path {...paper} d={torso(66)} />;
  }
}

const DOTS = [
  [-5, 41],
  [2, 44],
  [-2, 50],
  [5, 52],
  [-6, 56],
  [1, 58],
];

function Pattern({ kind, clip }: { kind: string; clip: string }) {
  let d = "";
  if (kind === "pinstripe") d = [-6, -3, 0, 3, 6].map((x) => `M${x} 36 V66`).join(" ");
  else if (kind === "stripe") d = [42, 48, 54].map((y) => `M-12 ${y} H12`).join(" ");
  else if (kind === "check") d = "M-12 44 H12 M-12 52 H12 M-4 34 V66 M4 34 V66";
  else if (kind === "wave") d = "M-12 46 q3 -3 6 0 t6 0 t6 0 t6 0 M-12 54 q3 -3 6 0 t6 0 t6 0 t6 0";
  else if (kind === "band") d = "M-12 47 H12 M-12 49 H12";
  if (kind === "dots")
    return (
      <g clipPath={`url(#${clip})`}>
        {DOTS.map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r={0.9} fill="currentColor" fillOpacity={0.45} />
        ))}
      </g>
    );
  if (kind === "patch") return <path {...thin} d="M1 47 h6 v6 h-6z M2 46 v1 M4 46 v1 M6 46 v1 M2 53 v1 M4 53 v1 M6 53 v1" />;
  if (!d) return null;
  return <path {...thin} strokeOpacity={0.6} d={d} clipPath={`url(#${clip})`} />;
}

function Back({ kind }: { kind: string }) {
  switch (kind) {
    case "backpack":
      return <path {...paper} d="M-7 37 h14 v18 q0 3 -3 3 h-8 q-3 0 -3 -3z M-7 43 h14 M-2 47 h4" />;
    case "bigpack":
      return (
        <>
          <path {...paper} d="M-8 30 h16 v30 q0 3 -3 3 h-10 q-3 0 -3 -3z M-8 40 h16 M-3 46 h6" />
          <path {...paper} d="M-9 26 q0 -3 3 -3 h12 q3 0 3 3 q0 3 -3 3 h-12 q-3 0 -3 -3z M-3 23 v6 M3 23 v6" />
        </>
      );
    case "pouch":
      return (
        <>
          <path {...line} d={`M${SW - 1} ${SH + 1} L${-SW - 3} ${HIP - 4}`} />
          <path {...paper} d={`M${-SW - 8} ${HIP - 5} h9 v6 q0 2 -2 2 h-5 q-2 0 -2 -2z`} />
        </>
      );
    case "guitar":
      return <path {...paper} d="M-6 60 q-6 -6 -1 -12 q2 -3 1 -6 q2 -5 7 -3 L15 14 l3 2 L6 41 q5 2 3 7 q-2 3 0 6 q2 8 -7 9 q-5 1 -8 -3z" />;
    default:
      return null;
  }
}

function Neck({ kind }: { kind: string }) {
  switch (kind) {
    case "collar":
      return <path {...paper} d={`M-6 ${SH} l6 3 l6 -3 l0 -3 q-6 2 -12 0z`} />;
    case "scarf":
      return <path {...paper} d={`M${-SW + 1} ${SH - 1} q${SW - 1} 4 ${SW * 2 - 2} 0 l0 4 q-${SW - 1} 4 -${SW * 2 - 2} 0z M2 ${SH + 3} q3 7 -1 13 l4 1 q3 -7 1 -14`} />;
    case "necklace":
      return (
        <>
          <path {...thin} d={`M-6 ${SH - 1} q6 5 12 0`} />
          <circle {...paper} cx={0} cy={SH + 2} r={1.2} />
        </>
      );
    default:
      return null;
  }
}

function Shoulder({ kind }: { kind: string }) {
  if (kind === "bird") return <path {...paper} d="M-11 30 q0 -5 4 -5 q2 -3 4 -1 l2 0 l-2 1 q1 4 -3 5 l-6 3z" />;
  if (kind === "cat") return <path {...paper} d="M3 31 q2 -7 9 -6 l1 -3 l1.5 3 l1.5 -3 l1 4 q2 4 -2 6 q-4 2 -11 -1z M17 30 q4 6 1 14" />;
  return null;
}

function HeadWear({ kind }: { kind: string }) {
  if (kind === "strawhat")
    return <path {...paper} d={`M-17 ${HEAD - 3} q17 -7 34 0 q-17 6 -34 0z M-7 ${HEAD - 4} q0 -10 7 -10 q7 0 7 10 M-7 ${HEAD - 6} q7 2 14 0`} />;
  if (kind === "cap") return <path {...paper} d={`M-9 ${HEAD - 1} q0 -11 9 -11 q9 0 9 11 q-9 -3 -18 0z M-4 ${HEAD - 2} h8`} />;
  return null;
}

function HandItem({ kind, at: [hx, hy] }: { kind: string; at: readonly [number, number] }) {
  const out = hx > 0 ? 1 : -1;
  switch (kind) {
    case "lunch":
      return <path {...paper} d={`M${hx - 5} ${hy} h10 v7 h-10z M${hx - 2} ${hy} q2 -4 4 0 M${hx - 5} ${hy + 3} h10`} />;
    case "teacup":
      return <path {...paper} d={`M${hx - 4} ${hy - 2} h8 l-1 6 h-6z M${hx + 4 * out} ${hy - 1} q${3 * out} 1 0 3 M${hx - 1} ${hy - 4} q-1 -2 1 -3 q1 -2 0 -3`} />;
    case "flowerpot":
      return <path {...paper} d={`M${hx - 4} ${hy} h8 l-1 7 h-6z M${hx} ${hy} q-1 -6 -5 -8 q4 0 5 6 q1 -7 6 -7 q-5 3 -6 9 M${hx} ${hy} v-10`} />;
    case "map":
      return <path {...paper} d={`M${hx - 6} ${hy - 9} l11 -1 l1 11 l-11 1z M${hx - 2} ${hy - 9} l1 11 M${hx + 2} ${hy - 9.5} l1 11`} />;
    case "stick":
      return <path {...line} d={`M${hx + 2 * out} ${hy - 44} L${hx - out} 84 M${hx + 2 * out} ${hy - 44} l${out} -2`} strokeWidth={1.2} />;
    case "umbrella":
      return (
        <path
          {...paper}
          d={`M${hx} ${hy + 2} q1 4 -3 4 M${hx} ${hy + 2} L${hx + 5 * out} ${hy - 30} M${hx + 2.5 * out} ${hy - 15} l${out > 0 ? 0.5 : -3.5} -14 l2.5 -3 l2.5 3 l${out > 0 ? -3.5 : 0.5} 14z`}
        />
      );
    case "flower":
      return (
        <>
          <path {...line} d={`M${hx} ${hy} q${out} -7 0 -14 M${hx} ${hy - 7} q${3 * out} -2 ${4 * out} 0`} />
          <circle {...paper} cx={hx} cy={hy - 16} r={2.2} />
          <path {...thin} d={`M${hx - 3} ${hy - 16} h6 M${hx} ${hy - 19} v6`} />
        </>
      );
    case "cane":
      return <path {...line} d={`M${hx - 2} ${hy - 1} q2 -4 5 0 L${hx + 3} 84`} />;
    default:
      return null;
  }
}

/** 팔(프레임 0 서 있음, 1·2 걷기). open = 손바닥을 편 빈손, hold = 짝의 손을 잡음. */
function Arms({ look, frame }: { look: Look; frame: 0 | 1 | 2 }) {
  const arm = (side: "R" | "L") => {
    const s = side === "R" ? 1 : -1;
    const kind = side === "R" ? look.handR : look.handL;
    const [hx, hy] = HAND[side];
    const swing = frame === 0 ? 0 : (frame === 1) === (side === "R") ? -3 : 2;
    if (kind === "hold") return `M${-SW} ${SH + 2} q-5 12 ${HOLD[0] + SW} ${HOLD[1] - SH - 2}`;
    if (kind === "open") return `M${s * SW} ${SH + 2} L${s * 18} ${57 + swing} l${s * 2} -2 M${s * 18} ${57 + swing} l${s * 2.5} 0.5`;
    return `M${s * SW} ${SH + 2} L${hx} ${hy + swing}`;
  };
  return <path {...line} d={`${arm("R")} ${arm("L")}`} />;
}

/** 동행 한 명(뒷모습). 주인공보다 작고 옅게, 조금 위(소실점 쪽)에 서서 주인공 뒤로 일부 가려진다. reach = 오른손이 닿는 점(주인공 좌표). */
function Mini({ x, s, feet, hair = "short", age, reach }: { x: number; s: number; feet: number; hair?: string; age: number; reach?: [number, number] }) {
  const y = feet - 84 * s;
  const r = reach ? [(reach[0] - x) / s, (reach[1] - y) / s] : [13, HIP - 2];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path {...line} d={`M${-SW} ${SH + 2} L-13 ${HIP - 2} M${SW} ${SH + 2} L${r[0]} ${r[1]} M-4 ${HIP} V84 M4 ${HIP} V84`} />
      <path {...paper} d={`M${-SW} ${SH + 2} q${SW} -4 ${SW * 2} 0 l2 32 l${-SW * 2 - 4} 0z`} />
      <circle {...paper} cx={0} cy={HEAD} r={HR} />
      <Hair kind={hair} age={age} />
    </g>
  );
}

/** 짝과 잡은 손 자리(주인공 왼손). */
const HOLD: [number, number] = [-15, 57];

function Companion({ kind, age }: { kind: string; age: number }) {
  const partner = <Mini x={-18} s={0.78} feet={78} hair={age === 3 ? "plain" : "bob"} age={age} reach={HOLD} />;
  const friend = (x: number, s = 0.72, hair = "short") => <Mini key={x} x={x} s={s} feet={70 + s * 10} hair={hair} age={age} />;
  let body = null;
  switch (kind) {
    case "partner":
      body = partner;
      break;
    case "partner+friend":
      body = (
        <>
          {friend(27)}
          {partner}
        </>
      );
      break;
    case "friend":
      body = friend(-24);
      break;
    case "friends":
      body = (
        <>
          {friend(-24)}
          {friend(25, 0.7, "curly")}
        </>
      );
      break;
    case "group":
      // 무리는 작은 실루엣 셋으로 단순하게
      body = (
        <>
          {friend(-36, 0.6, "bun")}
          {friend(-22, 0.68)}
          {friend(25, 0.66, "curly")}
        </>
      );
      break;
  }
  // 옅게: 선은 흐린 색, 조금 얇게 → 주인공이 가운데 또렷이
  return (
    <g className="text-muted" strokeOpacity={0.85}>
      {body}
    </g>
  );
}

const SCALE = [0.8, 0.9, 1, 0.97];

/** 자세: 머리·몸 전체의 작은 변환(뒷모습에서 읽히는 정도). */
function postureOf(p: string) {
  switch (p) {
    case "upright":
      return { body: "translate(0 -1)", head: "" };
    case "loose":
      return { body: "", head: "translate(1.5 1.5) rotate(6 0 20)" };
    case "sway":
      return { body: "rotate(-5 0 84)", head: "rotate(-4 0 20)" };
    case "skyward":
      return { body: "", head: "translate(0 2.5) scale(1 0.9)" };
    case "forward":
      return { body: "", head: "translate(0 3)" };
    case "hunch":
      return { body: "", head: "translate(0 4)" };
    default:
      return { body: "", head: "" };
  }
}

export function Figure({ look, age }: { look: Look; age: number }) {
  const clip = `qc${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const pose = postureOf(look.posture);
  const s = SCALE[age];
  return (
    <>
      <defs>
        <clipPath id={clip}>
          <path d={`M${-SW} ${SH + 2} q${SW} -4 ${SW * 2} 0 l6 54 l-30 0z`} />
        </clipPath>
      </defs>
      <g transform={`translate(0 ${84 * (1 - s)}) scale(${s})`}>
        <g transform={pose.body || undefined}>
          {look.companion && <Companion kind={look.companion} age={age} />}
          <path {...line} d={`M-4 ${HIP} V84 M4 ${HIP} V84`} />
          <g className="qw-stand">
            <Arms look={look} frame={0} />
          </g>
          <g className="qw-a">
            <Arms look={look} frame={1} />
          </g>
          <g className="qw-b">
            <Arms look={look} frame={2} />
          </g>
          <Top kind={look.top} />
          {look.pattern && <Pattern kind={look.pattern} clip={clip} />}
          {look.posture === "hunch" && <path {...line} d={`M-6 ${SH + 1} q6 -4 12 0`} />}
          <Back kind={look.back} />
          <Neck kind={look.neck} />
          <g transform={pose.head || undefined}>
            <circle {...paper} cx={0} cy={HEAD} r={HR} />
            <Hair kind={look.hair} age={age} />
            <HeadWear kind={look.head} />
          </g>
          <Shoulder kind={look.shoulder} />
          <HandItem kind={look.handR} at={HAND.R} />
          <HandItem kind={look.handL} at={look.handL === "open" ? [-18, 57] : HAND.L} />
        </g>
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
  const [track, setTrack] = useState({ key, look, changed: [] as Slot[], n: 0 });
  if (track.key !== key) setTrack({ key, look, changed: changedSlots(track.look, look), n: track.n + 1 });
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
    <div ref={root} aria-hidden className={`pointer-events-none ${className}`} data-walker={key}>
      {/* 상반신 구도: 허리 아래(y 80~)는 잘림. 어깨너머로 뒤따라가는 시점 */}
      <svg viewBox="-60 4 120 76" preserveAspectRatio="xMidYMax meet" className="h-full w-auto text-ink">
        <Figure look={look} age={state.age} />
        {steps !== undefined && track.n > 0 && track.changed.length > 0 && (
          <g key={track.n} className="quick-sparkle" {...line} strokeWidth={0.7}>
            <path
              d={track.changed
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
