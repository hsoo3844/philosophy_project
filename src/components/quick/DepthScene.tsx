"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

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
const WALK_MS = 1150;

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
  | "dash";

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
  dash: [0.12, 0.02],
};

/** 단계마다 [왼쪽, 오른쪽] 소품 차례(걸음마다 돌아가며). 마지막(결말)은 들판. */
const SETS: [Kind[], Kind[]][] = [
  [["tree", "slide", "bush"], ["swing", "tree", "bush"]],
  [["school", "fence", "tree"], ["flag", "school", "fence"]],
  [["tower", "lamp", "tower"], ["bus", "tower", "lamp"]],
  [["house", "lamp", "house"], ["bench", "house", "lamp"]],
  [["sign", "rock"], ["rock", "pine"]],
  [["bigtree", "pine"], ["pine", "bench"]],
  [["grass", "grass"], ["grass", "grass"]],
];

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", vectorEffect: "non-scaling-stroke" } as const;
const solid = { ...stroke, fill: "var(--bg)" } as const;

/** 소품 그림(viewBox = 크기 × 100, 아래 가운데가 땅에 닿는 점). */
function Art({ kind }: { kind: Kind }) {
  switch (kind) {
    case "tree":
      return (
        <>
          <path {...stroke} d="M80 300 L80 170 M80 210 L55 185 M80 195 L102 170" />
          <path {...solid} d="M25 150 q-20 -50 25 -70 q15 -50 60 -30 q45 0 35 50 q25 35 -15 55 q-30 25 -60 5 q-40 5 -45 -10z" />
        </>
      );
    case "bush":
      return <path {...solid} d="M5 80 q0 -40 35 -40 q15 -35 50 -20 q40 -10 45 30 q10 15 0 30z" />;
    case "slide":
      return (
        <>
          <path {...stroke} d="M20 160 L20 30 L50 30 L180 160 M8 160 L8 30 M8 70 L20 70 M8 110 L20 110" />
        </>
      );
    case "swing":
      return <path {...stroke} d="M10 200 L40 10 L160 10 L190 200 M80 10 L80 140 M120 10 L120 140 M70 140 L130 140" />;
    case "school":
      return (
        <>
          <path {...solid} d="M10 280 L10 90 L170 20 L330 90 L330 280z" />
          <circle {...stroke} cx={170} cy={75} r={18} />
          <path {...stroke} d="M40 130 h40 v40 h-40z M260 130 h40 v40 h-40z M40 200 h40 v40 h-40z M260 200 h40 v40 h-40z M145 280 v-70 h50 v70" />
        </>
      );
    case "flag":
      return <path {...stroke} d="M20 340 L20 10 M20 12 q35 12 65 0 l0 45 q-30 12 -65 0" />;
    case "fence":
      return <path {...stroke} d="M10 80 L10 10 M60 80 L60 10 M110 80 L110 10 M160 80 L160 10 M210 80 L210 10 M0 30 L220 30 M0 60 L220 60" />;
    case "tower":
      return (
        <>
          <path {...solid} d="M10 600 L10 20 L230 20 L230 600z" />
          <path {...stroke} d={Array.from({ length: 11 }, (_, r) => `M40 ${70 + r * 50} h40 M160 ${70 + r * 50} h40`).join(" ")} />
        </>
      );
    case "lamp":
      return <path {...stroke} d="M30 320 L30 40 q0 -30 25 -30 M45 10 l20 0 l-6 18 l-8 0z" />;
    case "bus":
      return <path {...solid} d="M20 220 L20 20 L120 20 L120 70 L20 70 M70 70 L70 220" />;
    case "house":
      return (
        <>
          <path {...solid} d="M20 250 L20 110 L130 20 L240 110 L240 250z" />
          <path {...stroke} d="M110 250 v-80 h45 v80 M50 140 h40 v40 h-40z M180 140 h40 v40 h-40z" />
        </>
      );
    case "bench":
      return <path {...stroke} d="M10 40 L150 40 M10 15 L150 15 M25 80 L25 40 M135 80 L135 40" />;
    case "sign":
      return (
        <>
          <path {...stroke} d="M80 240 L80 20" />
          <path {...solid} d="M80 40 h65 l14 16 l-14 16 h-65z M80 100 h-65 l-14 16 l14 16 h65z" />
        </>
      );
    case "rock":
      return <path {...solid} d="M5 70 q5 -45 45 -55 q45 -15 60 25 q15 20 5 30z" />;
    case "pine":
      return <path {...solid} d="M70 10 L20 140 L45 140 L10 260 L130 260 L95 140 L120 140z M70 260 L70 320" />;
    case "bigtree":
      return (
        <>
          <path {...stroke} d="M140 400 L135 220 M135 270 L95 220 M138 250 L180 210" />
          <path {...solid} d="M25 200 q-30 -70 40 -100 q20 -80 100 -60 q80 -10 80 70 q40 50 -10 90 q-40 40 -110 20 q-70 20 -100 -20z" />
        </>
      );
    case "grass":
      return <path {...stroke} d="M20 40 l10 -30 l8 30 M45 40 l12 -36 l6 36 M70 40 l8 -24 l10 24" />;
    case "dash":
      return <path {...stroke} d="M0 1 L12 1" />;
  }
}

type Prop = { key: string; kind: Kind; x: number; z: number };

/** 먼 배경(지평선 위·아래 얇은 띠): 단계마다 하나, 바뀔 때 겹쳐 바뀐다. */
function Far({ i, w, hy }: { i: number; w: number; hy: number }) {
  const c = w / 2;
  const g = (d: string) => <path {...stroke} d={d} />;
  switch (i) {
    case 0:
      return (
        <>
          {g(`M0 ${hy} q${w * 0.2} -26 ${w * 0.4} -6 q${w * 0.2} -24 ${w * 0.6} 4`)}
          <circle {...stroke} cx={w * 0.8} cy={hy - 60} r={14} />
          {g(`M${w * 0.18} ${hy - 70} q4 -10 16 -6 q8 -8 18 0 q10 2 4 8z`)}
        </>
      );
    case 1:
      return (
        <>
          {g(`M0 ${hy} q${w * 0.25} -14 ${w * 0.5} 0 q${w * 0.25} -14 ${w * 0.5} 0`)}
          {g(`M${c - 34} ${hy} v-26 l34 -16 l34 16 v26 M${c - 4} ${hy - 30} h8`)}
        </>
      );
    case 2:
      return g(
        [0.05, 0.13, 0.2, 0.3, 0.62, 0.7, 0.8, 0.9]
          .map((p, k) => `M${w * p} ${hy} v-${18 + ((k * 7) % 22)} h${w * 0.06} v${18 + ((k * 7) % 22)}`)
          .join(" "),
      );
    case 3:
      return g([0.08, 0.2, 0.68, 0.82].map((p) => `M${w * p} ${hy} v-10 l12 -10 l12 10 v10`).join(" "));
    case 4:
      return (
        <>
          {g(`M${c} ${hy} q-${w * 0.15} -4 -${w * 0.42} -10 M${c} ${hy} q${w * 0.15} -4 ${w * 0.42} -10`)}
          {g(`M${w * 0.66} ${hy - 44} q-3 -14 12 -14 q8 -12 22 -2 q14 0 10 14z M${w * 0.7} ${hy - 38} l-3 8 M${w * 0.74} ${hy - 38} l-3 8 M${w * 0.78} ${hy - 38} l-3 8`)}
        </>
      );
    case 5:
      return g(`M0 ${hy} L${w * 0.18} ${hy - 50} L${w * 0.3} ${hy - 26} L${w * 0.5} ${hy - 70} L${w * 0.72} ${hy - 30} L${w * 0.84} ${hy - 46} L${w} ${hy - 10}`);
    default:
      return (
        <>
          <path {...stroke} d={`M${c - 40} ${hy} a40 40 0 0 1 80 0`} />
          {g(`M${c} ${hy - 56} v-12 M${c - 52} ${hy - 26} l-12 -6 M${c + 52} ${hy - 26} l12 -6 M${c - 38} ${hy - 46} l-8 -9 M${c + 38} ${hy - 46} l8 -9`)}
          {g(`M${w * 0.2} ${hy - 80} q5 -6 10 0 q5 -6 10 0 M${w * 0.75} ${hy - 96} q4 -5 8 0 q4 -5 8 0`)}
        </>
      );
  }
}

type Props = {
  /** 걸음(카드)마다 단계 번호. */
  stageOf: number[];
  /** 지금까지 넘긴 카드 수. */
  steps: number;
};

export function DepthScene({ stageOf, steps }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const els = useRef<(HTMLDivElement | null)[]>([]);
  const cam = useRef(steps * STEP_Z);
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
      out.push({ key: `l${i}`, kind: l, x: -(ROAD + 0.5 + SIZE[l][0] / 2), z: at + 3 });
      out.push({ key: `r${i}`, kind: r, x: ROAD + 0.5 + SIZE[r][0] / 2, z: at + 4.5 });
      out.push({ key: `d${i}a`, kind: "dash", x: 0, z: at + 1.5 });
      out.push({ key: `d${i}b`, kind: "dash", x: 0, z: at + 4.5 });
    }
    // 먼 것부터 그려 가까운 것이 위에 오게
    return out.sort((a, b) => b.z - a.z);
  }, [stageOf, total]);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const view = size && { ...size, f: Math.min(size.w, size.h) * 0.56, hy: size.h * 0.36 };

  /** 카메라 깊이 camZ에서 소품 하나의 transform·opacity. */
  const place = (p: Prop, camZ: number, el: HTMLDivElement) => {
    if (!view) return;
    const d = p.z - camZ;
    if (d < NEAR || d > FAR) {
      if (el.style.display !== "none") el.style.display = "none";
      return;
    }
    if (el.style.display === "none") el.style.display = "";
    const s = view.f / d;
    const x = view.w / 2 + p.x * s;
    const y = view.hy + EYE * s;
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%) scale(${(s / 100).toFixed(4)})`;
    el.style.opacity = String(Math.min(1, (FAR - d) / 8));
  };

  // 크기가 정해지면 지금 자리로 놓기
  useLayoutEffect(() => {
    props.forEach((p, i) => els.current[i] && place(p, cam.current, els.current[i]!));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view?.w, view?.h, props]);

  // 걸음: 카메라를 한 걸음 안쪽으로(1.15초 ease-in-out) + 아주 약한 위아래 흔들림 두 번
  useEffect(() => {
    const target = steps * STEP_Z;
    const from = cam.current;
    if (from === target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !view) {
      cam.current = target;
      props.forEach((p, i) => els.current[i] && place(p, target, els.current[i]!));
      return;
    }
    const r = root.current!;
    r.classList.remove("quick-step");
    void r.offsetWidth;
    r.classList.add("quick-step");
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / WALK_MS);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      cam.current = from + (target - from) * e;
      props.forEach((p, i) => els.current[i] && place(p, cam.current, els.current[i]!));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps]);

  const stage = steps < total ? stageOf[steps] : SETS.length - 1;
  const roadBottom = view ? (view.f * EYE) / (view.h - view.hy) : 1;

  return (
    <div ref={root} aria-hidden className="absolute inset-0 overflow-hidden text-muted" data-stage={stage}>
      {view && (
        <div className="quick-world absolute inset-0">
          <svg className="absolute inset-0" width={view.w} height={view.h}>
            {SETS.map((_, i) => (
              <g key={i} className="quick-far" style={{ opacity: i === stage ? 1 : 0 }}>
                <Far i={i} w={view.w} hy={view.hy} />
              </g>
            ))}
            {/* 지평선과 길(소실점으로 모이는 두 선) */}
            <path {...stroke} d={`M0 ${view.hy} L${view.w} ${view.hy}`} strokeDasharray="2 6" />
            <path
              {...stroke}
              d={`M${view.w / 2 - (ROAD * view.f) / roadBottom} ${view.h} L${view.w / 2} ${view.hy} L${view.w / 2 + (ROAD * view.f) / roadBottom} ${view.h}`}
            />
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
                <svg width={w * 100} height={h * 100} viewBox={`0 0 ${w * 100} ${h * 100}`} overflow="visible">
                  <Art kind={p.kind} />
                </svg>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
