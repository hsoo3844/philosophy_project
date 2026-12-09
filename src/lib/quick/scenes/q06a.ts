import { SIT, LIE, type Pose } from "./kit";

/** 오른쪽 위로 기운 빗금(그늘)을 사각형 안에 채운다. */
const hatch = (x: number, y: number, w: number, h: number, gap = 2.2) => {
  let d = "";
  for (let s = gap; s < w + h; s += gap) {
    const x0 = x + Math.max(0, s - h);
    const y0 = y + Math.min(s, h);
    const x1 = x + Math.min(s, w);
    const y1 = y + Math.max(0, s - w);
    d += ` M${x0.toFixed(1)} ${y0.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d;
};

/* 작은 다락방: 양쪽 벽 + 머리 바로 위로 기운 낮은 천장(두께 빗금) + 전구 하나 */
const ROOM =
  "M-74 127 V18 L72 -4 V127 M-74 14 L72 -8 M-73.4 18.6 V127 M71.4 -3.4 V127" +
  " M-60 13.4 l2 -3 M-52 12.2 l2 -3 M-44 11 l2 -3 M-36 9.8 l2 -3 M-28 8.6 l2 -3 M-20 7.4 l2 -3 M-12 6.2 l2 -3" +
  " M-4 5 l2 -3 M4 3.8 l2 -3 M12 2.6 l2 -3 M20 1.4 l2 -3 M28 0.2 l2 -3 M36 -1 l2 -3 M44 -2.2 l2 -3 M52 -3.4 l2 -3 M60 -4.6 l2 -3" +
  " M-34 12 v10 M-37 22 h6 M-36.4 22 q-1 5 2.4 6 q3.4 -1 2.4 -6";
/* 오른쪽 벽 가까이 작은 창 */
const WIN =
  "M44 30 h20 v20 h-20z M54 30 v20 M44 40 h20 M44.6 50.6 h20 M42 51 h24";
const NIGHT =
  " M57 34 a3.4 3.4 0 1 0 3.4 4.4 a2.8 2.8 0 1 1 -3.4 -4.4z" +
  hatch(44, 30, 9, 9, 2.6);
const DAY =
  " M49 46 a4 4 0 0 1 8 0 M53 39.6 v-2 M47.6 42 l-1.4 -1.4 M58.4 42 l1.4 -1.4" +
  " M44 48 L18 96 M44 42 L6 100 M44 36 L-6 104";

const scenes: Record<string, Pose> = {
  /** q6a 오른쪽 → 작은 방, 적은 월급. 그래도 아침이 기다려졌다: 얇은 월급봉투(동전 둘) → 누워 아침을 기다림 → 해 뜨자 기지개 */
  cheer: {
    frames: [
      {
        ...SIT,
        rot: 6,
        A: [20, 44],
        B: [14, 58],
        head: "rotate(8 0 22)",
        fx: "room win night chair workbench envelope twocoins",
      },
      {
        ...LIE,
        A: [14, 40],
        fx: "room win night bed alarm dream nohand",
      },
      {
        A: [22, 22],
        B: [-15, 24],
        head: "rotate(-8 0 22)",
        fx: "room win day workbench ring nohand",
      },
    ],
    props: {
      line: {
        room: ROOM,
        win: WIN,
        night: NIGHT,
        day: DAY,
        /* 작업대 위로 떨어진 동전 두 닢 */
        twocoins:
          "M36 87 a2.6 1.2 0 1 0 0.1 0 M42 86.4 a2.6 1.2 0 1 0 0.1 0 M39 80 v2 M44 80 v2",
        /* 머리맡 상자 위 자명종 */
        alarm:
          "M61 127 V108 h10 V127 M61.6 108.6 V127" +
          " M62 103 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M66 103 v-2.4 M66 103 l2 1 M62.4 98.6 l-1.4 -1.4 M69.6 98.6 l1.4 -1.4 M63 107 l-1 1 M69 107 l1 1",
        /* 누워서 떠올리는 아침(해 + 작업대) */
        dream:
          "M-50 86 a1.4 1.4 0 1 0 0.1 0 M-44 78 a2 2 0 1 0 0.1 0" +
          " M-40 66 q-2 -12 10 -12 q4 -6 12 -2 q10 -2 10 8 q4 6 -4 9 h-24 q-6 0 -4 -3z" +
          " M-30 66 a5 5 0 0 1 10 0 M-25 58 v-2 M-31 60 l-1.4 -1.4 M-19 60 l1.4 -1.4 M-34 66 h18",
        /* 자명종이 울림 */
        ring: "M61 127 V108 h10 V127 M62 103 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M66 103 v-2.4 M66 103 l2 1 M58 98 l-3 -2 M58 103 h-3 M74 98 l3 -2 M74 103 h3",
      },
      hand: {
        /* 얇은 월급봉투 */
        envelope: "M-7 -9 h12 v8 h-12z M-7 -9 l6 4.6 l6 -4.6 M-5 -3 h4",
        nohand: "M0 0",
      },
    },
  },
  /** q6a 왼쪽 → 안정적인 회사에 들어갔다. 좋아하는 일은 주말에 하기로 했다: 사원증 찍고 입장 → 달력의 주말에 표시 → 주말에 붓을 듦 */
  badge: {
    frames: [
      {
        at: [-34, 0],
        to: [-8, 0],
        legs: "walk",
        A: [20, 44],
        B: [-12, 52],
        fx: "tower gate idcard",
      },
      {
        ...SIT,
        A: [20, 58],
        B: [14, 60],
        head: "rotate(-20 0 22)",
        fx: "chair desk monitor cal weekend",
      },
      {
        A: [22, 36],
        B: [-2, 58],
        head: "rotate(4 0 22)",
        fx: "easel cal weekend weekenddone sun brush",
      },
    ],
    props: {
      line: {
        /* 크고 반듯한 회사 건물(창 격자 + 그늘 빗금) + 유리문 */
        tower:
          "M36 -20 h36 V127 M36 -20 V127 M36.6 -20 V127 M40 -14 h28 M40 -6 h28 M40 2 h28 M40 10 h28 M40 18 h28 M40 26 h28 M40 34 h28 M40 42 h28 M40 50 h28 M40 58 h28 M40 66 h28 M40 74 h28" +
          " M47 -14 V80 M54 -14 V80 M61 -14 V80" +
          hatch(62, -14, 6, 94, 2.4) +
          " M42 127 V90 h20 V127 M52 90 V127 M40 86 h24",
        /* 그리던 그림(산 · 해 · 빗금 그늘)이 걸린 이젤 */
        easel:
          "M24 40 h22 v24 h-22z M24.6 64.6 h22 M26 60 l6 -9 l4 5 l4 -7 l5 11 M40 48 a2.4 2.4 0 1 0 0.1 0" +
          hatch(26, 54, 18, 6, 2) +
          " M35 64 l-6 63 M35 64 l6 63 M35 64 v20 M28 64 h14",
        /* 출입 게이트(카드 찍는 기둥) */
        gate: "M22 127 V72 h6 V127 M22.6 72 V127 M23 76 h4 v4 h-4z M30 70 l2 -2 M31 74 h3",
        /* 벽 달력: 평일 칸은 줄, 주말 두 칸은 동그라미 */
        cal:
          "M52 24 h22 v26 h-22z M52 29 h22 M56 22 v4 M70 22 v4 M52.6 50.6 h22" +
          " M54 34 h1.4 M57 34 h1.4 M60 34 h1.4 M63 34 h1.4 M54 39 h1.4 M57 39 h1.4 M60 39 h1.4 M63 39 h1.4 M54 44 h1.4 M57 44 h1.4 M60 44 h1.4 M63 44 h1.4",
        weekend:
          "M66 31.4 h7 v15 h-7z M67 34 h1.4 M70.6 34 h1.4 M67 39 h1.4 M70.6 39 h1.4 M67 44 h1.4 M70.6 44 h1.4 M65 30.4 q5 -2.4 9 1",
        /* 평일 칸은 지움(사선), 주말 칸에 붓 표시 */
        weekenddone:
          "M54 32 l10 14 M64 32 l-10 14 M67 36 l5 -3 M67 40 l5 -3 M67 44 l5 -3",
      },
      hand: {
        /* 사원증 카드 */
        idcard: "M-3 -10 h7 v10 h-7z M-1 -8 h3 v3 h-3z M-1.6 -3 h4",
        /* 붓 */
        brush:
          "M0 0 l7 -11 M6 -12 l2.6 -3 q1.6 -0.6 0.6 1.6 l-2 2.6z M-1 1.4 l2 -3",
      },
    },
  },
};

export default scenes;
