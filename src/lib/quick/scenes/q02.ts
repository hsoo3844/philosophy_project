import { CROUCH, type Pose } from "./kit";

/** q2 장면 컷(오른쪽 · 왼쪽). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q2-right(또는 -yes) · q2-left(-no) */

/** 개미 한 마리(오른쪽으로 감): 머리 · 가슴 · 배 + 다리 두 쌍. */
const ant = (x: number, y: number) =>
  `M${x + 2.2} ${y - 0.8} a0.6 0.6 0 1 0 0.1 0 M${x + 0.8} ${y - 0.9} a0.7 0.55 0 1 0 0.1 0 M${x - 1} ${y - 1} a1 0.8 0 1 0 0.1 0 M${x} ${y - 0.4} l-0.8 0.8 M${x + 1.2} ${y - 0.4} l0.6 0.8 M${x + 2.6} ${y - 1.4} l1 -0.8`;
const ants = (xs: number[], y = 126.4) => xs.map((x) => ant(x, y)).join(" ");

/** 먼 언덕(지평선) · 모래 결. 세 장면 같은 자리. */
const HILLS =
  "M-80 106 q14 -5 28 -2 q14 3 26 -1 q16 -5 30 -1 q14 4 28 0 q14 -4 28 0 q10 2 20 0 M-80 108.4 q20 1 40 0 M10 108 q16 1 30 0 M-64 104 l1.4 -2 l1.4 2 M-60 104.6 l1 -1.4 l1 1.4";
/** 개미집(흙 둔덕 · 구멍 · 빗금 그늘). */
const NEST =
  "M-70 127 q4 -9 11 -9 q7 0 11 9 M-61.4 118.6 a1.6 0.8 0 1 0 3 0 M-66 124 l2 -2 M-64 125.4 l3 -3 M-61 126 l3 -3 M-58 126 l2.4 -2.4 M-55 126 l1.6 -1.6 M-67 126.4 h0.6 M-52 126.4 h0.6";
/** 줄 끝 작은 구멍. */
const HOLE = "M50 127 q4 -4 8 0 M52.4 126 a1.4 0.6 0 1 0 2.8 0";
/** 사람 그림자(해 질 녘, 뒤로 길게). */
const LONG_SHADOW =
  "M-6 127 Q-40 123 -70 125.6 M-70 125.6 Q-40 129 -6 127 M-62 126 l2 -1.2 M-54 126 l2 -1.4 M-46 126 l2 -1.6 M-38 126 l2 -1.6 M-30 126 l2 -1.6 M-22 126.2 l2 -1.4 M-14 126.4 l2 -1";

/** 동네(먼 지붕 · 창 · 담) — 오른쪽 컷 배경. */
const TOWN =
  "M-80 108 v-12 l8 -6 l8 6 v12 M-77 102 h3 v3 h-3z M-69 101 h3 v3 h-3z M-80 94.7 l8 -5.9 l10 7.4 M-62 108 v-9 h10 v9 M-64 99.4 l7 -5 l7 5 M-59 103 h3 v3 h-3z M-80 108.4 H-50 M-50 108.4 q8 0 14 0";
const TOWN_SHADE =
  "M-79.4 107 l2 -2 M-77 107 l2 -2 M-61.4 107 l2 -2 M-59 107 l2 -2 M-76.6 104.4 l1.6 -1.6 M-58.6 105.4 l1.6 -1.6";
/** 골목 노을(왼쪽 지평선). */
const TOWN_SUNSET =
  "M-46 108.4 a10 10 0 0 1 20 0 M-36 94 v-4 M-46 99 l-3 -3 M-26 99 l3 -3 M-50 104 h-3 M-22 104 h3 M-44 105 h16";

const SUN_HIGH =
  "M46 4 a6 6 0 1 0 0.1 0 M46 -5 v-3 M55 10 h3 M37 10 h-3 M52.6 3.4 l2 -2 M39.4 3.4 l-2 -2 M52.6 16.6 l2 2 M39.4 16.6 l-2 2";
const SUN_MID =
  "M58 40 a6 6 0 1 0 0.1 0 M58 31 v-3 M67 46 h3 M49 46 h-3 M64.6 39.4 l2 -2 M51.4 39.4 l-2 -2";
/** 지평선에 반쯤 잠긴 해 · 긴 햇살 · 새. */
const SUNSET =
  "M44 106 a12 12 0 0 1 24 0 M56 89 v-5 M44 94 l-3 -3 M68 94 l3 -3 M38 101 h-4 M74 101 h4 M46 99 h20 M48 102.6 h16 M20 70 q2 -2 4 0 q2 -2 4 0 M30 62 q1.6 -1.6 3.2 0 q1.6 -1.6 3.2 0";

const scenes: Record<string, Pose> = {
  /** q2 왼쪽 → 개미 줄을 따라가다 보니 해가 졌다: 개미집 앞 쪼그려 보기 → 줄 따라 쪼그려 가기 → 고개 드니 해 질 녘 */
  crouch: {
    frames: [
      {
        // 1 개미집 앞에 쪼그려 돋보기로 들여다봄(해는 높이)
        at: [-46, 0],
        ...CROUCH,
        rot: 26,
        A: [20, 60],
        B: [10, 62],
        head: "rotate(20 0 22)",
        fx: "hills nest antsA sunhigh",
      },
      {
        // 2 개미 줄을 따라 쪼그린 채 옆으로(해가 기욺)
        at: [-40, 0],
        to: [-6, 0],
        ...CROUCH,
        rot: 30,
        A: [22, 62],
        B: [12, 62],
        head: "rotate(22 0 22)",
        fx: "hills nest antsB sunmid",
      },
      {
        // 3 줄 끝에서 고개를 드니 해가 짐(긴 그림자)
        at: [4, 0],
        ...CROUCH,
        rot: 6,
        A: [16, 58],
        B: [8, 62],
        head: "rotate(-14 0 22)",
        fx: "hills antsC hole sunset2 longshadow",
      },
    ],
    props: {
      line: {
        hills: HILLS,
        nest: NEST,
        hole: HOLE,
        antsA: ants([-46, -40, -34, -27, -21, -14, -8]),
        antsB: ants([-30, -23, -16, -9, -2, 5, 12, 19]),
        antsC: ants([22, 28, 34, 40, 46]),
        sunhigh: SUN_HIGH,
        sunmid: SUN_MID,
        sunset2: SUNSET,
        longshadow: LONG_SHADOW,
      },
    },
  },
  /** q2 오른쪽 → 동네 아이들을 모아 해 질 때까지 술래잡기를 했다: 손 흔들어 아이들 부르기 → 달아나는 아이들 쫓기 → 노을 속 터치 */
  call: {
    frames: [
      {
        // 1 동네 골목에서 손 흔들며 부름, 아이들이 뛰어옴(해는 높이)
        at: [-44, 0],
        A: [12, 0],
        B: [-4, 58],
        head: "rotate(-8 0 22)",
        fx: "town townshade call sunhigh",
        mate: {
          dx: 14,
          to: 4,
          f: { legs: "run", rot: 6, A: [16, 42], B: [-12, 50] },
        },
      },
      {
        // 2 술래: 팔 뻗어 쫓고, 아이들은 웃으며 달아남(해가 기욺)
        at: [-52, 0],
        to: [-30, 0],
        legs: "run",
        rot: 14,
        A: [26, 38],
        B: [-12, 50],
        fx: "town townshade speed sunmid",
        mate: {
          dir: 1,
          dx: 2,
          to: 10,
          f: { legs: "run", rot: 10, A: [14, 40], B: [-12, 48] },
        },
      },
      {
        // 3 노을 아래 마지막 아이 등에 손이 닿음(잡았다)
        at: [-12, 0],
        to: [-4, 0],
        legs: "run",
        rot: 12,
        A: [28, 36],
        B: [-12, 50],
        fx: "town townshade tag townsunset",
        mate: {
          dir: 1,
          dx: 4,
          f: { legs: "run", rot: 8, A: [14, 40], B: [-12, 48] },
        },
      },
    ],
    mates: "toward",
    props: {
      line: {
        town: TOWN,
        townshade: TOWN_SHADE,
        sunhigh: SUN_HIGH,
        sunmid: SUN_MID,
        sunset2: SUNSET,
        // 손이 닿은 자리 · 잡았다 터짐
        tag: "M17 54 l-2 -3 M21 52.6 v-4 M25 54 l2 -3 M27 58 h3",
        townsunset: TOWN_SUNSET,
      },
    },
  },
};

export default scenes;
