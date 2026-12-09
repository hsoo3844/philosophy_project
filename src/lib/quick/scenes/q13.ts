import { GROUND, LIE_FLOOR, DESK, type Pose } from "./kit";

/** q13 장면 컷(오른쪽 · 왼쪽). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q13-right(또는 -yes) · q13-left(-no) */

const r = (n: number) => Math.round(n * 10) / 10;
/** 사각형 안 빗금(/ 방향), 간격 s: 연필 그늘. */
const hatch = (x0: number, y0: number, x1: number, y1: number, s = 2.4) => {
  const out: string[] = [];
  for (let c = x0 + y0 + s; c < x1 + y1; c += s) {
    const ax = Math.max(x0, c - y1);
    const bx = Math.min(x1, c - y0);
    if (bx - ax > 0.4)
      out.push(`M${r(ax)} ${r(c - ax)} L${r(bx)} ${r(c - bx)}`);
  }
  return out.join(" ");
};

/** 절대 좌표(M·L·H·V)만 옮기기: 소품 묶음 자리 조정용. */
const shift = (d: string, dx: number, dy: number) =>
  d.replace(/([MLHV])\s*(-?[\d.]+)(?:\s+(-?[\d.]+))?/g, (_, c, a, b) =>
    c === "H"
      ? `H${r(+a + dx)}`
      : c === "V"
        ? `V${r(+a + dy)}`
        : `${c}${r(+a + dx)} ${r(+b + dy)}`,
  );

/* 오른쪽 위 방 창문(밤 → 아침이 같은 자리에서 바뀜). 바깥틀은 두 겹(굵게), 창살·커튼은 한 겹. */
const WIN =
  "M24 12 h36 v42 h-36z M23 11 h38 v44 h-38z M42 12 v42 M24 33 h36 M21 55 h42 v2.6 h-42z " +
  "M20 8 q2 12 0 24 q-2 12 1 24 M18 8 q2 12 0 24 q-2 12 1 24 M16 8 h48";
/** 밤: 달·별 칸만 비우고 나머지 창은 빗금. */
const NIGHT = [
  hatch(24.6, 12.6, 41.4, 32.4, 2.2),
  hatch(24.6, 33.6, 41.4, 53.4, 2.2),
  hatch(42.6, 33.6, 59.4, 53.4, 2.2),
  "M51 16 a6 6 0 1 0 6 8 a4.6 4.6 0 1 1 -6 -8z M46 28 l0.5 1.2 l1.2 0.2 l-0.9 0.8 l0.3 1.2 l-1.1 -0.6 l-1.1 0.6 l0.3 -1.2 l-0.9 -0.8 l1.2 -0.2z",
].join(" ");
/** 아침: 창 안에 떠오르는 해와 새, 창에서 바닥으로 드는 햇살 띠. */
const MORNING =
  "M44 33 a8 8 0 0 1 16 0 M52 22 v-4 M45 26 l-2.4 -2.4 M59 26 l2.4 -2.4 M26 20 q3 -2 6 0 q3 -2 6 0 " +
  "M24 22 L-14 112 M24 34 L-6 118 M24 46 L2 122 M24 54 L8 124 M-14 112 L8 124";
/** 바닥에 구겨진 휴지. */
const TISSUES =
  "M-60 127 q-3 -5 1 -6 q2 -3 5 0 q3 1 1 6 M-58 123 l2 1 l1 -2 M-46 127 q-2 -4 1 -5 q3 -1 4 2 q1 2 -1 3 M-45 124 l2 0 " +
  "M40 127 q-2 -5 2 -6 q4 -2 5 2 q2 3 -1 4 M42 123 l2 1";

/* 오른쪽: 벽에 붙은 짧은 목록(네모 셋 + 줄). 체크가 하나씩 늘어난다. */
const LIST =
  "M14 24 h24 v34 h-24z M13 23.4 h26 M26 20 a1.4 1.4 0 1 0 0.1 0 M14 58 l3 -2 " +
  "M17 30 h4 v4 h-4z M23 32 h12 M17 39 h4 v4 h-4z M23 41 h10 M17 48 h4 v4 h-4z M23 50 h12 " +
  hatch(14, 56, 38, 58.6, 1.6);
const TICK = (y: number) => `M17.4 ${y + 2} l1.6 1.8 l3.4 -4.6`;
const ROOMWIN =
  "M-64 14 h26 v30 h-26z M-65 13 h28 v32 h-28z M-51 14 v30 M-64 29 h26 M-67 45 h32 v2 h-32z";

const scenes: Record<string, Pose> = {
  /** q13 왼쪽 → 울다 지쳐 잠들었다. 그래도 아침은 왔다: 밤에 주저앉아 울기 → 바닥에 웅크려 잠 → 같은 창으로 아침 햇살, 일어나 앉아 바라봄 */
  wipe: {
    frames: [
      {
        ...GROUND,
        rot: 14,
        A: [8, 16],
        B: [6, 20],
        head: "rotate(16 0 22)",
        fx: "win night tissues tears sob",
      },
      { ...LIE_FLOOR, fx: "win night tissues zhead" },
      {
        ...GROUND,
        rot: -6,
        A: [12, 50],
        B: [-14, 74],
        head: "rotate(-16 0 22)",
        fx: "win morning tissues glow",
      },
    ],
    props: {
      line: {
        win: shift(WIN, 4, -6),
        night: shift(NIGHT, 4, -6),
        morning: shift(MORNING, 4, -6),
        tissues: TISSUES,
        zhead:
          "M-40 96 h4 l-4 4 h4 M-33 88 h3 l-3 3 h3 M-27 81 h2.4 l-2.4 2.4 h2.4",
      },
      body: {
        sob: "M-10 24 q-2 2 0 4 q2 2 0 4 M14 8 q2 -2 4 0 M15 4 q2 -2 4 0",
        glow: "M14 6 l3 -3 M18 12 l4 -1 M12 1 l1 -4",
      },
    },
  },
  /** q13 오른쪽 → 할 수 있는 일부터 하나씩 적었다. 짧은 목록이 시작이 됐다: 밤 책상에서 목록 적기 → 첫 일(화분 물 주기), 한 칸 체크 → 아침, 목록에 체크 */
  list: {
    frames: [
      DESK("lamp list nightw pen", 18),
      {
        at: [-20, 0],
        rot: 22,
        A: [22, 56],
        B: [-4, 62],
        head: "rotate(10 0 22)",
        fx: "list tick1 pot2 pour",
      },
      {
        at: [-6, 0],
        A: [20, 42],
        B: [-3, 62],
        head: "rotate(-4 0 22)",
        fx: "list tick1 tick2 tick3 pot2 bloom dayw pen",
      },
    ],
    props: {
      hand: {
        // 기울인 물뿌리개(손잡이 = 손), 주둥이에서 물방울
        pour: "M-2 -3 q-3 2 -1 6 M0 -2 h9 l1 8 h-11z M1 0 h7 M9 2 l9 7 M17 7 l2 3 M20 13 l0.6 2 M22 18 l0.6 2 M19 20 l0.6 2 M23 24 l0.6 2 M20 27 l0.6 2",
      },
      line: {
        list: LIST,
        tick1: TICK(30),
        tick2: TICK(39),
        tick3: TICK(48),
        nightw: [
          ROOMWIN,
          hatch(-63.4, 14.6, -51.6, 28.4, 2.2),
          hatch(-63.4, 29.6, -51.6, 43.4, 2.2),
          hatch(-50.4, 29.6, -38.6, 43.4, 2.2),
          "M-44 17 a4 4 0 1 0 4 5 a3 3 0 1 1 -4 -5z",
        ].join(" "),
        dayw:
          ROOMWIN +
          " M-49 29 a6 6 0 0 1 12 0 M-43 21 v-3 M-48 24 l-2 -2 M-38 24 l2 -2",
        bloom: shift(
          "M52 96 v-6 M52 86 a2.4 2.4 0 1 0 0.1 0 M49 85 q-3 -3 0 -5 q2 2 1 3 M55 85 q3 -3 0 -5 q-2 2 -1 3 M52 82 q-1 -3 0 -4 q1 1 0 4 M51 92 q-3 -1 -4 -3",
          -30,
          0,
        ),
        pot2: shift(
          "M44 110 h16 l-2 17 h-12z M43 108 h18 v2 h-18z M52 108 v-12 M52 100 q-9 -3 -11 -10 q9 0 11 10 M52 96 q6 -7 13 -6 q-2 8 -13 6 M52 104 q5 -3 8 -1 " +
            hatch(46, 112, 50, 126, 1.8),
          -30,
          0,
        ),
      },
    },
  },
};

export default scenes;
