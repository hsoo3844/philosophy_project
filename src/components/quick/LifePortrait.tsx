"use client";

import type { ReactNode } from "react";
import type { QuickResult } from "@/lib/quick/flow";
import type { Look } from "@/lib/quick/look";
import {
  portraitAlt,
  portraitKey,
  portraitPlan,
  type Accent,
  type Pose,
  type PortraitPlan,
} from "@/lib/quick/portrait";
import { HandItem, HeadWear, Neck } from "./RoadCharacter";
import { SketchFilters, SketchHatches } from "./SketchDefs";
import { sketch, SKETCH, toneFill } from "@/lib/quick/style";

/**
 * 결말 화면 맨 위 그림(사용자 12/11): 이 사람이 살아온 삶을 한눈에.
 * 그 사람의 실제 답으로 만든 여든 살 모습(look: 결말 때 남은 모자·목도리·팔·등·손의 물건, 짝·친구, 빈자리 바람)을 앞모습으로,
 * 결말의 1위 결(히든은 결말 이야기)이 정한 배경·자세에, 뚜렷한 삶이면 2위 결의 곁 소품 하나(규칙·근거: lib/quick/portrait.ts, docs/content/quick-portrait.md).
 * 길 위 캐릭터(RoadCharacter)와 같은 연필 선화: 바깥선 굵게·안쪽 가늘게, 빗금 그늘, 주인공은 본문색·배경과 곁 사람은 흐린 색.
 * 움직임 없음(동작 줄이기와 상관없이 정지 그림). 같은 결말·모습이면 같은 그림(data-portrait).
 *
 * 좌표: 사람은 길 위 캐릭터와 같은 몸 좌표(머리 위 9 · 발 84)를 y+16 해서 장면 바닥(100)에 세운다. 장면 viewBox −75…75 × 4…112.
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
/** 회색 칠: 연필 소묘(SKETCH)면 해칭·교차 해칭(이 svg 안의 lp- 무늬), 아니면 단색. */
const lead = (o: number, w = IN) => ({ ...ln(w), ...toneFill(o, "lp") }) as const;

/** 장면 바닥(몸 좌표 84 = 장면 100). */
const FLOOR = 100;
const LIFT = FLOOR - 84;

type Pt = [number, number];

/** 자세별 윗몸 내림(앉으면 엉덩이가 의자·바닥으로)과 두 손 자리(몸 좌표, R = 보는 사람 기준 오른쪽). */
const POSE: Record<Pose, { dy: number; R: Pt; L: Pt; meet: Pt }> = {
  stand: { dy: 0, R: [15, 60], L: [-15, 60], meet: [-20.6, 58.6] },
  sit: { dy: 10, R: [8.6, 65.4], L: [-8.6, 65.4], meet: [-19.4, 65.6] },
  floor: { dy: 20, R: [13.4, 76.4], L: [-13.4, 76.4], meet: [-21, 75.6] },
};

/** 소매: 어깨 a에서 손 b까지 둥근 끝 관. */
function Sleeve({ a, b, w = 5.4 }: { a: Pt; b: Pt; w?: number }) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / len, dy / len];
  const [nx, ny] = [-uy, ux];
  const h = w / 2;
  const t = h * 0.82;
  const f = (n: number) => n.toFixed(2);
  const end: Pt = [b[0] - ux * 2, b[1] - uy * 2];
  const d = `M${f(a[0] + nx * h)} ${f(a[1] + ny * h)} L${f(end[0] + nx * t)} ${f(end[1] + ny * t)} L${f(end[0] - nx * t)} ${f(end[1] - ny * t)} L${f(a[0] - nx * h)} ${f(a[1] - ny * h)} Z`;
  const cuff = `M${f(end[0] + nx * t)} ${f(end[1] + ny * t)} L${f(end[0] - nx * t)} ${f(end[1] - ny * t)}`;
  const crease = `M${f(a[0] + dx * 0.45 + nx * h * 0.3)} ${f(a[1] + dy * 0.45 + ny * h * 0.3)} l${f(ux * 2.4 - nx * 0.8)} ${f(uy * 2.4 - ny * 0.8)}`;
  return (
    <>
      <path {...pp()} d={d} />
      <path {...ln(IN)} d={`${cuff} ${crease}`} />
      <circle {...pp()} cx={b[0]} cy={b[1]} r={2.1} />
    </>
  );
}

/** 앞모습 머리카락(여든: 흰 머리라 선만). */
function FrontHair({ kind }: { kind: string }) {
  if (kind === "bob")
    return (
      <>
        <path
          {...pp()}
          d="M-7.2 21.4 Q-8.6 8.2 0 8.4 Q8.6 8.2 7.2 21.4 Q6.2 21.6 5.8 19 Q6.4 13 2.4 11.4 Q-2 12.6 -5.8 13.6 Q-6.2 19.4 -5.8 21 Q-6.6 21.8 -7.2 21.4 Z"
        />
        <path {...ln(IN)} d="M-4.4 10 q-2 3 -2.2 8 M3 9.4 q3 2 3.4 8 M0 8.6 q1.4 1.6 2.4 2.8" />
      </>
    );
  if (kind === "short")
    return (
      <>
        <path
          {...pp()}
          d="M-6.3 14.6 Q-6.8 8.4 0 8.4 Q6.8 8.4 6.3 14.6 Q5.6 11.8 3 11.4 Q0 10.4 -3 11.4 Q-5.6 11.8 -6.3 14.6 Z"
        />
        <path {...ln(IN)} d="M-3 9.4 l-0.6 1.8 M0 9 v2 M3 9.4 l0.6 1.8" />
      </>
    );
  // 여든의 주인공: 정수리 숱이 줄고 옆머리만(흰 머리)
  return (
    <>
      <path
        {...pp(IN)}
        d="M-6.1 14 Q-6.5 9 -2.8 8.6 Q0 9.4 2.8 8.6 Q6.5 9 6.1 14 Q5.4 11.4 3.4 10.8 Q0 10.2 -3.4 10.8 Q-5.4 11.4 -6.1 14 Z"
      />
      <path
        {...ln(IN)}
        d="M-6.3 12.6 q-1 2.2 -0.3 4.4 M6.3 12.6 q1 2.2 0.3 4.4 M-1.4 9.2 q1.4 -0.8 2.8 0 M-4.4 9.6 q-0.6 1 -0.4 2"
      />
    </>
  );
}

/** 얼굴: 웃는 듯 감은 눈·주름(주인공), 곁 사람은 간단히. */
function Face({ plain }: { plain: boolean }) {
  if (plain)
    return (
      <path
        {...ln(IN)}
        d="M-3.6 15.6 q1 -0.8 2 0 M1.6 15.6 q1 -0.8 2 0 M-0.2 16.4 q-0.6 1.6 0.4 2 M-1.4 20 q1.4 0.8 2.8 0"
      />
    );
  return (
    <>
      <path
        {...ln(IN)}
        d="M-4.4 12.7 q1.5 -0.8 3 -0.1 M4.4 12.7 q-1.5 -0.8 -3 -0.1 M-4.2 15.5 q1.4 -1.2 2.8 0 M1.4 15.5 q1.4 -1.2 2.8 0 M-0.2 15.6 q-0.9 2.2 0 2.8 q0.6 0.2 1 -0.2 M-1.9 20.1 q1.9 1.1 3.8 0"
      />
      <path
        {...ln(0.3)}
        d="M-5.2 15.2 l-0.7 -0.5 M-5.2 16 l-0.8 0.2 M5.2 15.2 l0.7 -0.5 M5.2 16 l0.8 0.2 M-2.7 18 q-0.5 1.3 -0.1 2.5 M2.7 18 q0.5 1.3 0.1 2.5 M-2.2 11 q2.2 -0.5 4.4 0"
      />
    </>
  );
}

const TORSO_F =
  "M-11.2 30 Q-13.4 31.6 -13 37 L-11.6 56.4 L11.6 56.4 L13 37 Q13.4 31.6 11.2 30 Q6.4 27.4 3.4 26.6 Q0 28.2 -3.4 26.6 Q-6.4 27.4 -11.2 30 Z";

function Legs({ pose }: { pose: Pose }) {
  const shoes = (y: number) => (
    <path
      {...pp()}
      d={`M-10.6 ${y} Q-11.2 ${y + 2.6} -6 ${y + 2.6} Q-1 ${y + 2.6} -1.4 ${y} Z M10.6 ${y} Q11.2 ${y + 2.6} 6 ${y + 2.6} Q1 ${y + 2.6} 1.4 ${y} Z`}
    />
  );
  if (pose === "stand")
    return (
      <>
        <path
          {...pp()}
          d="M-11.4 55.8 L-10 82.6 L-1.4 82.6 L-0.6 61 L0.6 61 L1.4 82.6 L10 82.6 L11.4 55.8 Z"
        />
        <path {...ln(IN)} d="M-6 64 l0.4 9 M6 64 l-0.4 9" />
        {shoes(82.4)}
      </>
    );
  if (pose === "sit")
    return (
      <>
        <path
          {...pp()}
          d="M-11.6 64.6 Q-12.8 70 -11 71.6 L-10 82.6 L-2 82.6 L-1.6 72.2 Q-0.8 70.6 0 70.6 Q0.8 70.6 1.6 72.2 L2 82.6 L10 82.6 L11 71.6 Q12.8 70 11.6 64.6 Z"
        />
        <path
          {...lead(0.1, 0.01)}
          d="M-11.6 64.6 Q-12.8 70 -11 71.6 Q-6 72.8 -1.6 72.2 Q-0.8 70.6 0 70.6 Q0.8 70.6 1.6 72.2 Q6 72.8 11 71.6 Q12.8 70 11.6 64.6 Z"
        />
        <path
          {...ln(IN)}
          d="M-11 71.6 Q-6 72.8 -1.6 72.2 M11 71.6 Q6 72.8 1.6 72.2 M-6 75 l0.2 5 M6 75 l-0.2 5 M-9 68.4 q2.6 -1 5 0 M9 68.4 q-2.6 -1 -5 0"
        />
        {shoes(82.4)}
      </>
    );
  // 바닥에 책상다리
  return (
    <>
      <path
        {...pp()}
        d="M-11.6 74.4 Q-20.4 76 -21.4 80.6 Q-20.4 84.4 -10 83.6 Q0 82 10 83.6 Q20.4 84.4 21.4 80.6 Q20.4 76 11.6 74.4 Z"
      />
      <path
        {...ln(IN)}
        d="M-15 81.4 Q-4 77.4 6 80.6 M15 81.4 Q6 79 0 81.8 M-19 80 q1.4 -1.6 3.4 -1.2 M19 80 q-1.4 -1.6 -3.4 -1.2"
      />
    </>
  );
}

/** 등에 멘 것: 앞에서는 어깨끈과 옆으로 삐져나온 가장자리만. */
function BackFront({ kind, under }: { kind: string; under: boolean }) {
  if (kind === "schoolbag")
    return under ? (
      <>
        <path {...pp()} d="M-15.6 33.6 h3.6 v17 h-3.6 q-0.8 0 -0.8 -0.8 v-15.4 q0 -0.8 0.8 -0.8z" />
        <path {...pp()} d="M15.6 33.6 h-3.6 v17 h3.6 q0.8 0 0.8 -0.8 v-15.4 q0 -0.8 -0.8 -0.8z" />
      </>
    ) : (
      <path
        {...lead(0.35, 0.6)}
        d="M-9.2 29.4 Q-10.6 38 -9.8 47 L-8 47 Q-8.6 38 -7.4 28.6 Z M9.2 29.4 Q10.6 38 9.8 47 L8 47 Q8.6 38 7.4 28.6 Z"
      />
    );
  if (kind === "mat")
    return under ? (
      <>
        <path {...pp()} d="M7.6 31.6 L15.6 21 L19.2 23.6 L11.2 34.2 Z" />
        <ellipse
          {...pp()}
          cx={17.4}
          cy={22.3}
          rx={1.6}
          ry={2.4}
          transform="rotate(37 17.4 22.3)"
        />
        <path {...ln(IN)} d="M17.4 22.3 a0.7 0.7 0 1 1 -0.6 -0.8" />
      </>
    ) : (
      <path {...ln(1)} d="M-9.6 30.6 L10 54" />
    );
  return null;
}

/** 팔에 찬 것: 손목시계(오른손목)·봉사 이름표(왼팔 위). */
function ArmFront({ kind, R, L, dy }: { kind: string; R: Pt; L: Pt; dy: number }) {
  if (kind === "watch") {
    const [x, y] = [R[0] - 0.6, R[1] - 3.4];
    return (
      <>
        <rect {...lead(0.3, 0.5)} x={x - 2.8} y={y - 1} width={5.6} height={2.2} rx={0.6} />
        <circle {...pp(0.5)} cx={x} cy={y} r={1.7} />
        <path {...ln(0.35)} d={`M${x} ${y} v-1 M${x} ${y} l0.8 0.5`} />
      </>
    );
  }
  if (kind === "nametag") {
    const sx = -11.6;
    const sy = 31.5 + dy;
    const [x, y] = [sx + (L[0] - sx) * 0.3, sy + (L[1] - sy) * 0.3];
    return (
      <>
        <path {...pp(0.55)} d={`M${x - 3} ${y - 2.6} h5 v5.6 h-5z`} />
        <path {...ln(0.35)} d={`M${x - 2.2} ${y - 1} h3.4 M${x - 2.2} ${y + 0.6} h2.4 M${x - 2.2} ${y + 2} h3`} />
      </>
    );
  }
  return null;
}

/** 자리(의자·방석). 긴 의자(처마 밑)는 장면이 그린다. */
function Seat({ pose, kind }: { pose: Pose; kind: "chair" | "none" }) {
  if (pose === "floor")
    return <ellipse {...pp()} cx={0} cy={84.4} rx={23} ry={2.6} />;
  if (pose !== "sit" || kind === "none") return null;
  return (
    <>
      <path {...ln()} d="M-15.6 40 V66 M15.6 40 V66" />
      <path {...pp()} d="M-16.6 38.4 h33.2 v2.6 h-33.2z" />
      <path {...pp()} d="M-16.6 65.4 h33.2 v2.6 h-33.2z" />
      <path {...ln()} d="M-15.6 68 v16 M15.6 68 v16" />
    </>
  );
}

type PersonProps = {
  look: Look;
  pose: Pose;
  plain?: boolean;
  hair?: string;
  /** 손 자리 바꾸기(손 잡기·손 흔들기). */
  handR?: Pt;
  handL?: Pt;
  seat?: "chair" | "none";
  /** 곁 사람: 노년이면 바깥손에 지팡이. */
  cane?: boolean;
};

/** 앞모습 여든 살(조끼·셔츠, 굽은 어깨). */
function FrontPerson({
  look,
  pose,
  plain = false,
  hair = "thin",
  handR,
  handL,
  seat = "chair",
  cane = false,
}: PersonProps) {
  const P = POSE[pose];
  const dy = P.dy;
  const R = handR ?? P.R;
  const holding = look.handL === "hold";
  const L = handL ?? (holding ? P.meet : P.L);
  const caneStand = !plain && look.handL === "cane" && pose === "stand";
  const caneLean = !plain && look.handL === "cane" && pose !== "stand";
  return (
    <g>
      <Seat pose={pose} kind={seat} />
      {caneLean && (
        <g>
          <path
            {...ln(1.1)}
            d={`M-22.8 ${58 + dy * 0.6} q2.4 -4 4.6 -0.4 L-21.4 84`}
          />
        </g>
      )}
      <Legs pose={pose} />
      <g transform={`translate(0 ${dy})`}>
        {!plain && <BackFront kind={look.back} under />}
        <path {...pp()} d={TORSO_F} />
        {/* 조끼 + 셔츠 깃 + 단추 + 그늘 */}
        <path
          {...lead(0.12, 0.5)}
          d="M-10.4 30.6 Q-11.8 40 -11.2 56.2 L11.2 56.2 Q11.8 40 10.4 30.6 Q7 29 4.2 28 L0 43 L-4.2 28 Q-7 29 -10.4 30.6 Z"
        />
        <path {...ln(IN)} d="M-3.4 26.8 L-1.6 30.6 L0 28.6 L1.6 30.6 L3.4 26.8 M0 43 V56" />
        {[46, 50, 53.6].map((y) => (
          <circle key={y} {...ln(0.35)} cx={0.9} cy={y} r={0.45} />
        ))}
        <path
          fill="url(#lp-ink)"
          opacity={0.45}
          d="M8.4 31 Q12.2 33 12.6 37.4 L11.4 56.2 L9 56.2 Q10.2 42 8.4 31z"
        />
        {/* 굽은 등: 어깨선이 목 앞으로 둥글게 */}
        <path {...ln(IN)} d="M-9 30.4 q9 -3.4 18 0" opacity={0.6} />
        {!plain && <BackFront kind={look.back} under={false} />}
      </g>
      <Sleeve a={[11.6, 31.6 + dy]} b={R} />
      <Sleeve a={[-11.6, 31.6 + dy]} b={L} />
      <g transform={`translate(0 ${dy + 1.4})`}>
        <path {...pp()} d="M-3 20.6 L-3.3 27.2 Q0 28.4 3.3 27.2 L3 20.6z" />
        <path {...ln(0.3)} d="M-2.4 23.6 q2.4 0.9 4.8 0 M-2.2 25.2 q2.2 0.7 4.4 0" />
        <ellipse {...pp(IN)} cx={-6.3} cy={16.8} rx={1.3} ry={2.2} />
        <ellipse {...pp(IN)} cx={6.3} cy={16.8} rx={1.3} ry={2.2} />
        <ellipse {...pp()} cx={0} cy={16} rx={6.1} ry={7.1} />
        <Face plain={plain} />
        <FrontHair kind={hair} />
        {!plain && look.head && (
          <g transform={look.head === "strawhat" ? "translate(0 -4.6)" : undefined}>
            <HeadWear kind={look.head} />
          </g>
        )}
      </g>
      {!plain && (
        <g transform={`translate(0 ${dy})`}>
          <Neck kind={look.neck} />
        </g>
      )}
      {!plain && <ArmFront kind={look.arm} R={R} L={L} dy={dy} />}
      {!plain && look.handR && <HandItem kind={look.handR} at={R} />}
      {caneStand && <HandItem kind="cane" at={L} />}
      {cane && pose === "stand" && <HandItem kind="cane" at={L} />}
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

/** 곁 사람·이웃(흐린 색). x·s: 장면 안 자리·크기, feet: 발 높이(장면 좌표, 멀수록 위). */
function Other({
  x,
  s,
  feet = FLOOR,
  pose,
  hair,
  handR,
  handL,
  cane = false,
  seat = "chair",
}: {
  x: number;
  s: number;
  feet?: number;
  pose: Pose;
  hair: string;
  handR?: Pt;
  handL?: Pt;
  cane?: boolean;
  seat?: "chair" | "none";
}) {
  return (
    <g transform={`translate(${x} ${feet - 84 * s}) scale(${s})`} className="text-muted">
      <FrontPerson
        look={PLAIN}
        pose={pose}
        plain
        hair={hair}
        handR={handR}
        handL={handL}
        cane={cane}
        seat={seat}
      />
    </g>
  );
}

/** 짝·친구(주인공 몸 좌표 안에서). 짝은 왼쪽에서 손을 잡고, 친구는 오른쪽에. */
function Companion({ kind, pose, seat }: { kind: string; pose: Pose; seat: "chair" | "none" }) {
  if (kind.startsWith("partner")) {
    const close = kind === "partner-close";
    const s = 0.9;
    const x = close ? -27.4 : -30.4;
    const meet = POSE[pose].meet;
    // 짝의 오른손(보는 사람 기준)이 주인공 왼손에 닿게: 짝 좌표로 바꿈
    const hand: Pt = [(meet[0] - x) / s, (meet[1] - 84 * (1 - s)) / s];
    return (
      <Other
        x={x}
        s={s}
        feet={84}
        pose={pose}
        hair="bob"
        handR={hand}
        cane
        seat={seat}
      />
    );
  }
  if (kind === "friend")
    return <Other x={31} s={0.88} feet={84} pose={pose} hair="short" seat={seat} />;
  if (kind === "friends")
    return (
      <>
        <Other x={31} s={0.86} feet={84} pose={pose} hair="short" seat={seat} />
        <Other x={-31} s={0.84} feet={84} pose={pose} hair="bob" seat={seat} />
      </>
    );
  return null;
}

/* ───────── 배경(흐린 색) ───────── */

type SceneProps = { plan: PortraitPlan };

const rain = (n: number, seed: number, x0 = -75, x1 = 75, y0 = 8, y1 = 96) =>
  Array.from({ length: n }, (_, i) => {
    const r = (Math.sin((i + 1) * 12.9898 + seed) * 43758.5453) % 1;
    const q = (Math.sin((i + 1) * 78.233 + seed) * 12345.678) % 1;
    const x = x0 + Math.abs(r) * (x1 - x0);
    const y = y0 + Math.abs(q) * (y1 - y0);
    return `M${x.toFixed(1)} ${y.toFixed(1)} l-1.6 5`;
  }).join(" ");

function Ground({ faint = false }: { faint?: boolean }) {
  return <path {...ln(IN)} opacity={faint ? 0.6 : 1} d="M-75 100.4 Q-30 99 0 100.4 Q36 101.8 75 100" />;
}

function SceneBack({ plan }: SceneProps) {
  const faint = plan.strength === "faint";
  const full = plan.strength === "full";
  switch (plan.setting) {
    case "wind":
      return (
        <>
          {full && (
            <>
              {/* 폭풍 바다 너머 등대 */}
              <path {...ln(IN)} d={rain(26, 3, -75, 75, 8, 90)} opacity={0.55} />
              <path {...pp()} d="M51 95 L53.4 56 L60.6 56 L63 95 Z" />
              <path {...pp()} d="M52.4 48 h9.2 v8 h-9.2z M51.4 48 L57 42.6 L62.6 48 Z" />
              <path {...ln(IN)} d="M53 64 h7.4 M52.6 74 h8.4 M52 84 h9.6 M55 50 v4 M59 50 v4" />
              <path {...ln(IN)} strokeDasharray="1.4 1.6" d="M51.4 50.6 L30 43 M51.4 53 L30 60" />
              <path {...ln(IN)} d="M34 96 q3 -2.4 6 0 q3 2.4 6 0 q3 -2.4 6 0 q3 2.4 6 0 q3 -2.4 6 0 q3 2.4 6 0 M30 99.6 q3 -1.6 6 0 q3 1.6 6 0" />
            </>
          )}
          <path
            {...ln(IN)}
            opacity={faint ? 0.6 : 1}
            d={`M-70 36 q10 -3 20 0 q4 2 1 4 M-66 52 q12 -2.4 24 0.6 M-72 66 q8 -2 15 0 q3 1.4 0.6 3 ${faint ? "" : "M-58 80 q9 -2 18 0.4 M26 30 q8 -2.6 16 0 q3 1.6 0.6 3.2 M22 46 q10 -2 18 0.4"}`}
          />
          <Ground faint={faint} />
          <path
            {...ln(IN)}
            opacity={faint ? 0.6 : 1}
            d="M-60 100 q1 -3 3.4 -4.4 M-56 100 q0.6 -2.4 2.6 -3.6 M-38 100.4 q1 -3 3.4 -4.4 M-34 100.4 q0.6 -2.4 2.6 -3.6 M22 100.8 q1 -3 3.4 -4.4 M26 100.8 q0.6 -2.4 2.6 -3.6"
          />
        </>
      );
    case "table":
      return <Ground faint={faint} />;
    case "crossroad":
      return (
        <>
          <path {...ln(IN)} opacity={0.7} d="M-75 72 H75" />
          {full ? (
            <>
              {/* 길 없는 풀밭에 제 발자국으로 낸 길 */}
              <path
                {...ln(IN)}
                d="M-66 80 q1 -2 2.4 -3 M-48 88 q1 -2 2.4 -3 M-30 76 q1 -2 2.4 -3 M28 84 q1 -2 2.4 -3 M46 78 q1 -2 2.4 -3 M60 92 q1 -2 2.4 -3 M-58 96 q1 -2 2.4 -3"
              />
              {[
                [3, 74, 0.5],
                [-2, 78, 0.6],
                [4, 82, 0.7],
                [-3, 87, 0.8],
                [5, 92, 0.9],
              ].map(([x, y, k]) => (
                <ellipse key={y} {...lead(0.25, 0.3)} cx={x} cy={y} rx={1.2 * k} ry={0.7 * k} />
              ))}
            </>
          ) : (
            <>
              <path
                {...ln(IN)}
                opacity={faint ? 0.6 : 1}
                d="M-14 100.4 Q-26 86 -46 72 M-4 100.4 Q-14 86 -38 72 M4 100.4 Q16 86 30 72 M14 100.4 Q28 86 40 72"
              />
              {!faint && <path fill="url(#lp-muted)" opacity={0.4} d="M4 100.4 Q16 86 30 72 L40 72 Q28 86 14 100.4 Z" />}
              <path {...pp()} d="M-36 100.4 V60" />
              <path {...pp()} d="M-36 62 h-14 l-3 3 l3 3 h14 z M-36 70 h13 l3 3 l-3 3 h-13 z" />
              <path {...ln(0.3)} d="M-47 65 h8 M-33 73 h8" />
            </>
          )}
          <Ground faint={faint} />
        </>
      );
    case "eaves":
      return (
        <>
          <path {...ln(IN)} d={rain(full ? 44 : faint ? 10 : 24, 7, -75, 75, 18, 96)} opacity={0.7} />
          <path {...pp()} d="M-75 10 L75 10 L75 15 L-75 15 Z" />
          <path
            {...ln(IN)}
            d={Array.from({ length: 16 }, (_, i) => `M${-75 + i * 10} 15 q5 3 10 0`).join(" ")}
          />
          <path {...ln()} d="M-62 15 V100.4 M62 15 V100.4" />
          {/* 긴 의자 */}
          <path {...pp()} d="M-44 81.4 h88 v2.8 h-88z" />
          <path {...ln()} d="M-40 84.2 v16 M40 84.2 v16 M-44 60 h88 M-42 60 v21.4 M42 60 v21.4" />
          <Ground faint={faint} />
          <path {...ln(IN)} d="M-70 104 q3 -1 6 0 M-62 106 q2.4 -0.8 4.8 0 M54 105 q3 -1 6 0" />
        </>
      );
    case "river":
      return (
        <>
          <path {...ln(IN)} opacity={0.7} d="M-75 56 Q-50 50 -30 56 Q-12 61 10 55 Q40 48 75 56" />
          <path
            {...ln(IN)}
            opacity={faint ? 0.6 : 1}
            d="M-75 70 Q-40 64 -16 72 Q12 82 75 78 M-75 78 Q-44 72 -22 82 Q6 94 75 90"
          />
          {!faint && (
            <path
              {...ln(0.3)}
              d="M-60 74 q3 -1 6 0 M-40 77 q3 -1 6 0 M-8 82 q3 -1 6 0 M24 86 q3 -1 6 0 M50 84 q3 -1 6 0 M36 82 q2 -0.8 4 0"
            />
          )}
          <path {...pp(IN)} d="M-56 98 q2 -3.4 6 -2.6 q3 1 2.6 3 z M44 99 q1.6 -2.6 4.6 -2 q2.4 0.8 2 2.4 z" />
          {full && (
            <path
              {...ln(IN)}
              d="M-72 30 q14 -4 28 0 q5 2 1.6 4.4 M-70 44 q18 -3 34 0.6 M18 26 q12 -3 22 0 q4 2 1 4 M20 40 q14 -2.4 26 0.4 q3 1.4 0.6 3 M-30 36 q4 -0.4 6 1"
            />
          )}
          <Ground faint={faint} />
        </>
      );
    case "cushion":
      return (
        <>
          <path {...ln(IN)} opacity={0.7} d="M-75 88 H75" />
          <path {...ln(IN)} opacity={faint ? 0.5 : 1} d="M30 30 h28 v34 h-28z M44 30 v34 M30 47 h28" />
          {!faint && <path fill="url(#lp-muted)" opacity={0.3} d="M30 30 h28 v34 h-28z" />}
          <Ground faint={faint} />
        </>
      );
    case "neighbors":
      return (
        <>
          <path
            {...ln(IN)}
            opacity={0.8}
            d="M-75 74 H-60 V62 L-52 55 L-44 62 V74 H-30 V64 L-24 58 L-18 64 V74 H20 V62 L28 55 L36 62 V74 H48 V66 L54 60 L60 66 V74 H75"
          />
          <path {...ln(0.3)} d="M-55 66 h5 v5 h-5z M24 66 h5 v5 h-5z M-26 67 h4 v4 h-4z" />
          <Ground faint={faint} />
        </>
      );
    case "doors":
      return (
        <>
          {[
            [-50, 0.62],
            [50, 0.62],
            [0, 1],
          ].map(([cx, k]) => {
            const w = 22 * k;
            const h = 70 * k;
            const x0 = cx - w / 2;
            const y0 = 100.4 - h;
            const dir = cx < 0 ? -1 : 1;
            const edge = cx === 0 ? x0 : dir > 0 ? x0 + w : x0;
            const sw = cx === 0 ? -11 * k : dir * 9 * k;
            return (
              <g key={cx}>
                <path {...pp()} d={`M${x0 - 2 * k} 100.4 V${y0 - 2 * k} H${x0 + w + 2 * k} V100.4`} />
                <path fill="url(#lp-muted)" opacity={0.18} d={`M${x0} 100.4 V${y0} H${x0 + w} V100.4 Z`} />
                <path
                  {...pp()}
                  d={`M${edge} 100.4 V${y0} L${edge + sw} ${y0 + 5 * k} V${100.4 + 2 * k} Z`}
                />
                <circle {...ln(IN)} cx={edge + sw * 0.8} cy={y0 + h * 0.55} r={0.9} />
              </g>
            );
          })}
          <Ground />
        </>
      );
    case "tree":
      return (
        <>
          <path {...pp()} d="M-50 100.4 Q-48 80 -49 62 L-44 62 Q-45 80 -42 100.4 Z" />
          <path
            {...pp()}
            d="M-66 60 q-6 -8 2 -14 q-2 -10 9 -12 q4 -9 14 -5 q10 -3 13 6 q9 3 5 12 q5 7 -3 12 q-4 6 -13 3 q-6 4 -13 0 q-9 3 -14 -2z"
          />
          <path {...ln(IN)} d="M-46.5 62 l-4 -8 M-46 62 l5 -10 M-46 58 l-1 -10" />
          {[
            [-30, 50, 20],
            [-22, 66, -30],
            [-36, 80, 50],
            [-14, 40, -10],
            [24, 58, 30],
            [-58, 90, 70],
          ].map(([x, y, r]) => (
            <path
              key={`${x}${y}`}
              {...pp(IN)}
              transform={`rotate(${r} ${x} ${y})`}
              d={`M${x - 2} ${y} q2 -1.6 4 0 q-2 1.6 -4 0z M${x - 2} ${y} h4`}
            />
          ))}
          <Ground />
        </>
      );
    case "window":
      return (
        <>
          <path {...pp()} d="M-40 14 h80 v58 h-80z" />
          <path
            {...ln(IN)}
            d="M-30 30 q2 -5 7 -4 q3 -5 9 -2 q5 -1 6 4 q4 1 2 4 h-23 q-3 -1 -1 -2z M12 22 q2 -4 6 -3 q3 -4 7 -1 q4 0 4 3 q3 1 1 3 h-17 q-2 -1 -1 -2z M-6 48 q2 -3 5 -2 q2 -3 6 -1 q3 0 3 2 h-13z"
          />
          <path {...ln()} d="M0 14 V72 M-40 43 H40" />
          <path {...pp()} d="M-44 72 h88 v3 h-88z" />
          {/* 창턱의 찻잔과 김 */}
          <path {...pp()} d="M26 66.6 h7 q-0.4 5 -3.5 5.4 q-3.1 -0.4 -3.5 -5.4z" />
          <path {...ln(IN)} d="M33 67.6 q2 0.4 0.4 2.6 M28.4 65 q-1 -1.6 0.4 -3 M30.6 65 q-1 -1.6 0.4 -3" />
          <Ground />
        </>
      );
    case "desk":
      return <Ground />;
    case "seven":
      return (
        <>
          <path {...ln(IN)} opacity={0.7} d="M-75 70 H75" />
          {[-75, -50, -25, 0, 25, 50, 75].map((x) => (
            <path key={x} {...ln(IN)} d={`M${x * 0.06 - 1.6} 100.4 L${x - 2} 70 M${x * 0.06 + 1.6} 100.4 L${x + 2} 70`} />
          ))}
          <Ground />
        </>
      );
  }
}

/** 사람 앞에 놓이는 것(식탁·책상). */
function SceneFront({ plan }: SceneProps) {
  if (plan.setting === "table") {
    const full = plan.strength === "full";
    return (
      <>
        <path {...pp()} d="M16 73 h58 v3 h-58z" />
        <path {...ln()} d="M21 76 V100.4 M68 76 V100.4" />
        <path {...pp()} d="M27 73 q5.6 5.6 11.2 0z" />
        <path {...ln(IN)} d="M30 70.6 q-1 -2 0 -4 M33 70.6 q-1 -2 0 -4 M36 70.6 q-1 -2 0 -4 M42 72.4 l9 -3 M42 71.4 l9 -3" />
        {full && (
          <>
            <ellipse {...pp()} cx={56} cy={72.4} rx={5} ry={1.3} />
            <path {...ln(IN)} d="M53.6 71.6 q2.4 -2.4 4.8 0" />
            <ellipse {...pp()} cx={66} cy={72.4} rx={4} ry={1.1} />
            <path {...ln(IN)} d="M64 71.8 q1 -1.4 2 0 q1 -1.4 2 0" />
            <path {...pp()} d="M47 73 q3.2 3.6 6.4 0z" />
            <path {...pp()} d="M58 66.8 h4 v6.2 h-4z" />
          </>
        )}
      </>
    );
  }
  if (plan.setting === "desk")
    return (
      <>
        <path {...pp()} d="M16 72 h58 v3 h-58z" />
        <path {...ln()} d="M21 75 V100.4 M68 75 V100.4 M21 86 h20 v14.4" />
        {/* 펼친 책 */}
        <path {...pp()} d="M26 71.6 q6 -2.6 12 0 q6 -2.6 12 0 v-0.4 l-1 -6 q-5 -1.6 -11 0.6 q-6 -2.2 -11 -0.6z" />
        <path {...ln(0.3)} d="M38 71.2 v-6 M29 66.8 h6 M29 68.4 h6 M41 66.8 h6 M41 68.4 h5" />
        {/* 등불(스탠드)과 빛 */}
        <path {...pp()} d="M52 72 h10 v-1.6 h-10z" />
        <path {...ln()} d="M57 70.4 L54 54 L60 46" />
        <path {...pp()} d="M56 42 l8 2 l-2 6 q-6 0 -8 -3z" />
        <path {...ln(IN)} strokeDasharray="1.2 1.6" d="M55 48 L42 64 M60 50 L50 66" />
      </>
    );
  return null;
}

function AccentProp({ kind }: { kind: Accent }) {
  switch (kind) {
    case "rock":
      return (
        <>
          <path {...pp()} d="M43 100.6 Q41.6 93 47 90.6 Q54 88.6 57.6 93 Q60.4 97 59 100.6 Z" />
          <path fill="url(#lp-muted)" opacity={0.55} d="M53 91 Q57.6 93 59 100.6 L54 100.6 Q55 95 53 91z" />
        </>
      );
    case "bowl":
    case "emptybowl":
      return (
        <>
          <path {...pp()} d="M42 90 h18 v2 h-18z" />
          <path {...ln()} d="M44 92 v8.6 M58 92 v8.6" />
          <path {...pp()} d="M45 90 q6 6 12 0z" />
          {kind === "bowl" && <path {...ln(IN)} d="M48.6 87.6 q-1 -2 0 -4 M51.6 87.6 q-1 -2 0 -4 M54.4 87.6 q-1 -2 0 -4" />}
        </>
      );
    case "sign":
      return (
        <>
          <path {...ln()} d="M50 100.6 V80" />
          <path {...pp()} d="M50 81 h9 l2.4 2.6 l-2.4 2.6 h-9z" />
        </>
      );
    case "umbrella":
      return (
        <>
          <path {...ln()} d="M45 100.4 L54 74.6" />
          <path {...ln()} d="M54 74.6 q2 -3 -0.4 -4.4 q-1.6 -0.6 -2.2 1" />
          <path {...pp()} d="M46.4 96 L49 88 Q53 87 55.4 79.6 Q51.6 84.6 48 86.4 Q47 92 46.4 96 Z" />
          <path {...ln(0.3)} d="M48.6 89 q2 -1 3.4 -4" />
        </>
      );
    case "stream":
      return <path {...ln(IN)} d="M14 106 Q30 103 46 106 T75 105 M20 109.6 Q36 107 52 109.6 T75 109" />;
    case "waver":
      return (
        <Other
          x={56}
          s={0.5}
          feet={90}
          pose="stand"
          hair="short"
          handR={[17, 8]}
        />
      );
  }
}

/** 이웃(배경): 흐린 앞모습 여럿. 짙은 삶·히든 '모두의 이름'은 더 많이. */
function Neighbors({ n }: { n: number }) {
  const spots: [number, number, number, Pt | undefined][] = [
    [-46, 0.5, 90, [16, 12]],
    [58, 0.48, 89, undefined],
    [-60, 0.46, 88, undefined],
    [44, 0.46, 88, [16, 12]],
  ];
  return (
    <>
      {spots.slice(0, n).map(([x, s, feet, hand], i) => (
        <Other
          key={x}
          x={x}
          s={s}
          feet={feet}
          pose="stand"
          hair={i % 2 ? "short" : "bob"}
          handR={hand}
        />
      ))}
    </>
  );
}

/** 빈자리로 드는 바람(곁이 빈 사람). */
function EmptyWind() {
  return (
    <path
      {...ln(IN)}
      d="M-46 36 q8 -3 14 0 q3 2 1 3.6 M-50 46 q10 -2 18 1 M-44 56 q6 -2 11 0 q2.6 1.4 0.6 3"
    />
  );
}

type Props = {
  result: QuickResult;
  look: Look;
  nickname: string | null;
  className?: string;
};

export function LifePortrait({ result, look, nickname, className = "" }: Props) {
  const plan = portraitPlan(result);
  const alt = portraitAlt(result, look, nickname);
  const seat: "chair" | "none" = plan.setting === "eaves" ? "none" : "chair";
  const neighbors =
    plan.setting === "neighbors"
      ? result.ending.id === "h-village" || plan.strength === "full"
        ? 4
        : 2
      : 0;
  const body: ReactNode = (
    <g transform={`translate(0 ${LIFT})`}>
      {look.companion && <Companion kind={look.companion} pose={plan.pose} seat={seat} />}
      <g className="text-ink">
        <FrontPerson look={look} pose={plan.pose} seat={seat} />
      </g>
    </g>
  );
  return (
    // 모바일은 헤더 바로 아래에 붙으므로 위 테두리 없음(헤더 아래 선과 두 겹이 되지 않게, 12/11), 넓은 화면은 둥근 상자 테두리
    <figure
      className={`quick-paper relative -mx-4 overflow-hidden border-b border-line bg-bg sm:mx-0 sm:rounded-2xl sm:border ${className}`}
      data-portrait={portraitKey(result, look)}
      data-setting={plan.setting}
    >
      <svg
        role="img"
        aria-label={alt}
        viewBox="-68 10 136 100"
        preserveAspectRatio="xMidYMid meet"
        className="mx-auto block aspect-[136/100] max-h-[22rem] w-full text-muted"
      >
        <title>{alt}</title>
        <defs>
          <pattern id="lp-ink" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
            <path d="M0 0 V1.6" stroke="var(--ink)" strokeWidth="0.35" />
          </pattern>
          <pattern id="lp-muted" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
            <path d="M0 0 V2.4" stroke="var(--muted)" strokeWidth="0.4" />
          </pattern>
          {SKETCH && (
            <>
              <SketchFilters prefix="lp" kinds={["fig"]} />
              <SketchHatches prefix="lp" />
            </>
          )}
        </defs>
        <g {...sketch("fig", "lp")}>
          <SceneBack plan={plan} />
          {neighbors > 0 && <Neighbors n={neighbors} />}
          {plan.accent && <AccentProp kind={plan.accent} />}
          {plan.deep === "buddhist" && (
            <path {...pp()} d="M30 95.4 h14 q-1 5 -7 5 q-6 0 -7 -5z" />
          )}
          {(look.fx === "wind" || plan.deep === "taoist") && <EmptyWind />}
          {body}
          <SceneFront plan={plan} />
        </g>
      </svg>
    </figure>
  );
}
