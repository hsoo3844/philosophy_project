import { DESK, LIE_FLOOR, type Pose } from "./kit";

/** q12b 장면 컷(오른쪽 · 왼쪽). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q12b-right(또는 -yes) · q12b-left(-no) */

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

/* ── 왼쪽: 풀밭 · 나무 · 구름 · 계절 조각 · 저절로 드러나는 길 ── */
const MEADOW =
  " M-74 127 l2 -5 l2 5 M-56 127 l2 -6 l2 6 M-30 127 l1.6 -4 l1.6 4 M-6 127 l2 -5 l2 5 M22 127 l2 -6 l2 6 M44 127 l1.6 -4 l1.6 4 M70 127 l1.6 -5 l1.6 5";
/** 잎 무성한 나무(오른쪽, 그늘 빗금) · 구름. */
const TREE =
  " M58 127 V70 M62 127 V72 M58 84 l-6 -6 M62 78 l6 -6" +
  " M60 72 q-22 0 -20 -16 q-2 -18 16 -20 q8 -12 20 -2 q8 6 2 18 q4 14 -10 18 q-4 2 -8 2 Z" +
  hatch(64, 48, 8, 20, 1.8) +
  " M-60 4 q2 -6 9 -4 q4 -5 10 0 q6 0 5 5 q-1 3 -5 3 h-16 q-4 -1 -3 -4z" +
  " M44 92 q2 -2 4 0 q-2 2 -4 0 M30 76 q2 -2 4 0 q-2 2 -4 0 M48 108 q2 -2 4 0 q-2 2 -4 0";
/** 계절이 지나감: 앙상한 가지 · 낙엽 · 눈송이 · 꽃잎. */
const SEASONS =
  " M58 127 V70 M62 127 V72 M60 72 l-10 -16 M60 72 l10 -18 M55 64 l-6 -2 M66 62 l6 -4 M51 58 l-2 -6 M69 56 l3 -6" +
  " M30 40 q2 -2 4 0 q-2 2 -4 0 M18 62 q2 -2 4 0 q-2 2 -4 0" +
  " M-36 30 v6 M-39 33 h6 M-38 31 l4 4 M-34 31 l-4 4" +
  " M-20 12 v5 M-22.5 14.5 h5 M-21.6 12.9 l3.2 3.2 M-18.4 12.9 l-3.2 3.2" +
  " M40 20 a1.6 1.6 0 1 0 0.1 0 M38 18.6 a1 1 0 1 0 0.1 0 M42 18.6 a1 1 0 1 0 0.1 0" +
  " M-50 60 q-4 2 -2 6 M-48 58 q2 4 6 2";
/** 앞에 길이 열림: 원근 길(가운데 점선) · 언덕 · 떠오르는 해 · 반짝임 · 이정표. */
const ROAD =
  " M-80 92 Q-40 78 0 88 Q40 78 80 90" +
  " M48 86 a10 10 0 0 1 20 0 M58 72 v-4 M48 76 l-3 -3 M68 76 l3 -3" +
  " M-4 127 L40 88 M62 127 L44 88 M30 127 L42 88" +
  " M29 122 l1 -6 M33 108 l1 -5 M36.6 98 l0.8 -4" +
  " M12 104 v4 M10 106 h4 M54 104 v3 M52.5 105.5 h3 M22 96 v3 M20.5 97.5 h3" +
  " M-62 127 V82 M-61 127 V82 M-61 84 h18 l4 4 l-4 4 h-18";

/* ── 오른쪽: 아침 책상 · 우체통 · 새 길 ── */
/** 아침 창(해 뜸) · 자명종 · 머그 · 구겨진 종이 · 휴지통. */
const MORNING =
  box(-70, 10, 28, 34) +
  " M-56 10 V44 M-70 27 H-42 M-66 40 a6 6 0 0 1 12 0" +
  " M44 88 v-6 a4 4 0 1 1 0.1 0 M44 82 v-2 M42 79 l-2 -2 M46 79 l2 -2" +
  " M24 88 v-6 h6 v6 M30 83.4 q2.4 0 2 2.4 M26 80 q-1 -2 0 -4" +
  " M56 127 l-2 -14 h12 l-2 14z" +
  hatch(54, 113, 12, 14, 1.8) +
  " M58 111 q2 -3 5 -1 q1 3 -2 4 q-3 0 -3 -3 M66 124 q2 -3 5 -1 q1 3 -2 4 q-3 0 -3 -3";
/** 고친 자국이 가득한 이력서(책상 위, 줄 긋고 새로 씀). */
const REDO = " M18 88 l4 -3 h14 l-4 3 M22 86.6 h5 M27 86.4 l4 -0.4 M23 86 l3 1";
/** 우체통(둥근 지붕 · 투입구 · 다리 · 옆 그늘). */
const POSTBOX =
  " M20 54 Q20 42 31 42 Q42 42 42 54 V98 H20 Z M19.4 54 Q19.4 41.4 31 41.4 Q42.6 41.4 42.6 54" +
  " M24 52 H38 M24 54 H38 M25 64 h12 v8 h-12z M27 67 h8" +
  hatch(36, 56, 6, 42, 1.8) +
  " M24 98 V127 M38 98 V127 M22 127 h18";
/** 봉투(앞손). */
const ENV = "M-5 -4 h10 v7 h-10z M-5 -4 l5 4 l5 -4";
/** 가방(앞손). */
const CASE = "M-6 0 h12 v9 h-12z M-2 0 v-2 h4 v2 M-6 4 h12";
/** 새 길: 발자국 뒤로 · 앞으로 뻗은 길 · 건물 · 아침 해. */
const NEWROAD =
  " M-80 127 H80" +
  // 지나온 발자국 길: 짧은 점선을 두 겹(진하게)·길게(12/8 통합 검수)
  [-76, -66, -56, -46, -36]
    .map((x) => ` M${x} 124 h5 M${x} 124.9 h5`)
    .join("") +
  " M6 123.6 H54 M6 125.4 H54 M14 124.5 l2 0 M24 124.5 l2 0 M34 124.5 l2 0 M44 124.5 l2 0" +
  box(46, 30, 24, 97) +
  " M50 36 h6 v6 h-6z M60 36 h6 v6 h-6z M50 48 h6 v6 h-6z M60 48 h6 v6 h-6z M50 60 h6 v6 h-6z M60 60 h6 v6 h-6z M50 72 h6 v6 h-6z M60 72 h6 v6 h-6z M54 108 h8 v19" +
  hatch(66, 30, 4, 97, 1.8) +
  " M24 26 a8 8 0 0 1 16 0 M20 26 H44 M32 14 v-4 M24 18 l-3 -3 M40 18 l3 -3";

const scenes: Record<string, Pose> = {
  /** q12b 왼쪽 → 계획 없는 계절을 보냈다. 그사이 길이 저절로 보였다 */
  relax: {
    frames: [
      // 1 나무 그늘 풀밭에 누워 구름 구경
      {
        ...LIE_FLOOR,
        dy: 36, // 머리를 돌리면 바닥선 아래로 1px 나가서 한 칸 올림
        at: [-10, 0],
        head: "rotate(-6 0 22)",
        fx: "meadow tree",
      },
      // 2 뒷짐 지고 느릿느릿: 잎 지고 눈 오고 꽃 핌(계절이 감)
      {
        at: [-22, 0],
        to: [-12, 0],
        legs: "walk",
        A: [-6, 60],
        B: [-9, 58],
        head: "rotate(-4 0 22)",
        fx: "meadow seasons",
      },
      // 3 멈춰 손차양: 앞에 길이 저절로 열림(정지 컷)
      {
        at: [-30, 0],
        A: [10, 12],
        B: [-4, 60],
        head: "rotate(-6 0 22)",
        fx: "meadow road",
      },
    ],
    props: {
      line: { meadow: MEADOW, tree: TREE, seasons: SEASONS, road: ROAD },
    },
  },
  /** q12b 오른쪽 → 다음 날부터 이력서를 고쳤다. 길은 내가 다시 내면 된다 */
  resume: {
    frames: [
      // 1 다음 날 아침: 책상에서 이력서를 고쳐 씀(구겨진 초안이 휴지통에)
      DESK("resume redo morning pen", 18),
      // 2 우체통에 봉투를 넣음
      {
        at: [-8, 0],
        A: [24, 48],
        B: [-4, 60],
        head: "rotate(4 0 22)",
        fx: "postbox env",
      },
      // 3 가방 들고 성큼: 발자국 뒤로, 앞엔 새 건물과 아침 해(정지 컷)
      {
        at: [-22, 0],
        to: [-10, 0],
        legs: "walk",
        rot: 4,
        A: [12, 58],
        B: [-14, 50],
        head: "rotate(-6 0 22)",
        fx: "newroad case",
      },
    ],
    props: {
      line: {
        redo: REDO,
        morning: MORNING,
        postbox: POSTBOX,
        newroad: NEWROAD,
      },
      hand: { env: ENV, case: CASE },
    },
  },
};

export default scenes;
