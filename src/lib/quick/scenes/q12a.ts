import { GROUND, SIT, type Pose } from "./kit";

/** q12a 장면 컷(오른쪽 · 왼쪽). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q12a-right(또는 -yes) · q12a-left(-no) */

/* 그림 도우미(이 파일 안에서만): 빗금 그늘 · 두 겹 바깥선 */
const n = (v: number) => +v.toFixed(1);
/** 사각형 안 45° 빗금(연필 그늘). */
const hatch = (x: number, y: number, w: number, h: number, g = 2) => {
  let d = "";
  for (let s = g; s < w + h; s += g) {
    const u0 = Math.max(0, s - h);
    const u1 = Math.min(s, w);
    d += ` M${n(x + u0)} ${n(y + s - u0)} L${n(x + u1)} ${n(y + s - u1)}`;
  }
  return d;
};
/** 두 겹 바깥선 사각형(굵은 선 느낌). */
const box = (x: number, y: number, w: number, h: number) =>
  ` M${x} ${y} h${w} v${h} h${-w}z M${n(x - 0.5)} ${n(y - 0.5)} h${n(w + 1)} v${n(h + 1)} h${n(-w - 1)}z`;
/** 십자 표시(병원). */
const cross = (x: number, y: number, s = 4) =>
  ` M${x} ${y} h${s} v${s} h${s} v${s} h${-s} v${s} h${-s} v${-s} h${-s} v${-s} h${s}z`;

/* ── 병실: 누워 있는 가족(베개 · 이불 · 머리) · 침대 난간 · 링거 ── */
const PATIENT_FILL =
  "M58 96 Q58 88 64 88 L71 88 Q73 92 71 96 Z" +
  " M57 85 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0" +
  " M24 96 Q24 88 32 87.5 Q44 86 55 88.5 Q60 90 60 96 Z";
const WARD =
  " M20 96 H72 M20 97.6 H72 M20 97.6 V110 H72 V97.6" +
  hatch(20, 104, 52, 6, 1.6) +
  " M24 110 V122 h3 v3 h-3 M68 110 V122 h-3 v3 h3" +
  " M26 90 H50 M26 90 V96 M50 90 V96 M32 90 V96 M38 90 V96 M44 90 V96" +
  " M32 89 q4 3 8 7 M45 88 q3 3 4 8" +
  hatch(27, 91.5, 30, 4.5, 1.8) +
  " M57 83 q3 -5 9 -2.6 M60 86 h2.2" +
  " M74 127 V32 M75 127 V32 M74 32 h-6 M64 34 h8 v12 q-4 3.4 -8 0 z" +
  hatch(64, 40, 8, 6, 1.4) +
  " M68 48 V52 Q68 70 58 92 M70 127 h9" +
  cross(36, 28) +
  box(-66, 20, 22, 28) +
  " M-55 20 V48 M-66 34 H-44";

/* ── 병원 복도: 손잡이 난간 · 걸레받이 · 병실 문(창 · 번호판 · 십자) · 천장등 ── */
const CORRIDOR =
  " M-80 118 H80 M-80 120 H80 M-80 82 H80 M-80 84 H80" +
  " M-62 84 V88 M-20 84 V88 M24 84 V88" +
  box(30, 28, 26, 90) +
  " M35 36 h16 v16 h-16z M43 36 V52" +
  hatch(52, 28, 4, 90, 1.8) +
  " M35 70 h3" +
  " M37 18 h12 v6 h-12z M40 21 h6" +
  cross(68, 30, 3) +
  " M-60 -6 h22 M-58 -4 h18 M-8 -6 h22 M-6 -4 h18 M44 -6 h22 M46 -4 h18" +
  " M-36 104 H-16 M-34 104 V127 M-18 104 V127 M-36 104 V80 M-36 82 h3" +
  " M-12 104 H8 M-10 104 V127 M6 104 V127 M-12 104 V80 M-12 82 h3";
/** 무릎 위 노트북(화면이 내 쪽으로). */
const LAPTOP =
  " M3 102 H21 V103.6 H3 Z M20 102 L24 88 L26 88.4 L22 102 M23 91 l1 -0.4";
/** 가방(옆 의자). */
const BAG =
  " M-33 104 v-10 h14 v10 M-29 94 q3 -6 6 0" + hatch(-33, 96, 14, 8, 1.8);
/** 밤: 복도 끝 창 · 달 · 시계(11시). */
const NIGHT =
  box(-74, 22, 26, 34) +
  " M-61 22 V56 M-74 39 H-48" +
  hatch(-74, 22, 26, 34, 2.4) +
  " M-58 30 a4 4 0 1 0 4 5 a3.2 3.2 0 1 1 -4 -5z" +
  " M-26 34 a6 6 0 1 0 0.1 0 M-25.95 40 v-4 M-25.95 40 l-3 -1.8";
/** 옆 의자에 쌓인 서류 · 바닥의 빈 커피 잔 셋(시간이 흐름) · 충전선. */
const OFFICE =
  " M-35 104 v-3 h18 v3 M-34 101 v-3 h16 v3 M-35 98 v-2.6 h17 v2.6 M-30 99.6 h8" +
  " M-8 127 v-6 h4 v6 M-2 127 v-6 h4 v6 M-30 127 v-6 h4 v6" +
  " M24 102 Q30 112 20 118";

/* ── 왼쪽: 집 · 매트 · 창 · 화분 · 미안함 구름 ── */
const HOME =
  box(-70, 14, 28, 36) +
  " M-56 14 V50 M-70 32 H-42" +
  " M-36 6 a5 5 0 1 0 0.1 0 M-36 -2 v-2 M-28 6 h2 M-44 6 h-2 M-30 0 l1.4 -1.4 M-42 0 l-1.4 -1.4" +
  " M46 127 h16 l-2 -14 h-12z M54 113 V96 M54 104 q-8 -4 -10 -10 q8 0 10 10 M54 100 q6 -6 12 -6 q-2 8 -12 6" +
  hatch(48, 116, 12, 10, 1.6);
const MAT2 =
  " M-34 127 h70 M-34 124.6 h70 M-34 124.6 v2.4 M36 124.6 v2.4 M-38 124 a2.6 2.6 0 1 0 0.1 0";
const SORRY =
  " M26 46 q-8 0 -7 -6 q0 -6 7 -5 q2 -6 9 -5 q7 -1 8 5 q6 0 6 6 q-1 5 -7 5 z" +
  " M34 37 q-2 3 0 4.6 q2 -1.6 0 -4.6z" +
  " M22 52 h1 M26 53 h1 M30 52 h1";
/** 짧게 들러 돕기: 벽시계(면회 시간). */
const CLOCK = " M-40 24 a6 6 0 1 0 0.1 0 M-39.95 30 v-4 M-39.95 30 l3 1.6";

/** 자판 두드림(앞손, 소지품 대신). */
const TAP = "M-2 -3 l1 -1.8 M2 -3 l-0.4 -2";
/** 무릎 위에 포갠 손(앞손, 소지품 대신). */
const REST = "M-3 0 q3 -2 6 0";

const scenes: Record<string, Pose> = {
  /** q12a 오른쪽 → 병원 복도 의자가 한동안 내 사무실이 됐다 */
  besides: {
    frames: [
      // 1 병실: 누운 가족 곁에서 이불 위 손을 잡음
      {
        at: [-2, 0],
        rot: 10,
        A: [24, 54],
        B: [-4, 60],
        head: "rotate(14 0 22)",
        fx: "pfill ward",
      },
      // 2 병실 앞 복도 의자에 노트북을 펴고 일함
      {
        ...SIT,
        A: [15, 74],
        B: [11, 75],
        head: "rotate(18 0 22)",
        fx: "corridor2 laptop2 bag tap",
      },
      // 3 밤까지: 전화하며 노트북, 옆 의자엔 서류, 바닥엔 빈 잔(정지 컷)
      {
        ...SIT,
        A: [6, 16],
        B: [12, 75],
        head: "rotate(10 0 22)",
        fx: "corridor2 laptop2 office night phoneear call",
      },
    ],
    props: {
      fill: { pfill: PATIENT_FILL },
      hand: { tap: TAP },
      line: {
        ward: WARD,
        corridor2: CORRIDOR,
        laptop2: LAPTOP,
        bag: BAG,
        office: OFFICE,
        night: NIGHT,
      },
    },
  },
  /** q12a 왼쪽 → 할 수 있는 만큼만 돕고 내 일상도 지켰다. 미안함은 가만히 바라봤다 */
  exercise: {
    frames: [
      // 1 잠깐 들러 과일 바구니만 건넴(서서, 벽시계)
      {
        at: [-2, 0],
        rot: 6,
        A: [22, 50],
        B: [-4, 60],
        head: "rotate(10 0 22)",
        fx: "pfill ward clock basket",
      },
      // 2 집에서 내 하루: 매트 위 기지개 스트레칭
      { A: [6, 0], B: [2, 0], head: "rotate(-8 0 22)", fx: "home mat2" },
      // 3 매트에 앉아 미안함(작은 구름)을 가만히 바라봄(정지 컷)
      {
        ...GROUND,
        A: [16, 50],
        B: [13, 52],
        head: "rotate(-14 0 22)",
        fx: "home mat2 sorry breath rest",
      },
    ],
    props: {
      fill: { pfill: PATIENT_FILL },
      hand: { rest: REST },
      line: { ward: WARD, clock: CLOCK, home: HOME, mat2: MAT2, sorry: SORRY },
    },
  },
};

export default scenes;
