import { SIT, type Pose } from "./kit";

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

/* 공원 긴 의자(둘이 앉는 길이, 등받이 · 다리 · 그늘) + 왼쪽 나무 */
const BENCH =
  "M-14 104 H66 M-14 106.4 H66 M-12 106 V127 M64 106 V127 M-11.4 106 V127 M26 106 V127" +
  " M-14 88 H66 M-14 92 H66 M-12 92 v12 M64 92 v12" +
  hatch(-12, 107, 76, 3, 2.6) +
  " M-62 127 V50 M-57 127 V54 M-62 70 l-6 -8 M-57 64 l6 -6" +
  " M-60 50 q-12 2 -14 -6 q-6 -8 2 -14 q-2 -10 8 -12 q6 -8 14 -2 q10 -2 12 8 q8 4 4 12 q2 10 -8 12 q-4 4 -12 2z" +
  " M-66 40 q3 2 6 0 M-56 34 q3 2 6 0 M-62 24 q3 2 5 0 M-50 46 q3 -1 5 1 M-71 33 l2 2 M-46 30 l2 2" +
  " M-61.4 60 v10 M-60.6 80 v12 M-61.4 100 v14";

const scenes: Record<string, Pose> = {
  /** q9 왼쪽 → 잘 지내라고 웃으며 말했다. 빈자리로 바람이 들었다: 나란히 앉아 '달라졌다'는 말 → 웃으며 손 흔들고 그 사람은 떠남 → 빈자리에 바람 · 낙엽 */
  bye: {
    frames: [
      {
        ...SIT,
        A: [16, 60],
        B: [10, 62],
        head: "rotate(6 0 22)",
        fx: "bench changed",
        ex: { dx: 0, dir: -1, f: { ...SIT, rot: 8, A: [16, 58], B: [10, 60] } },
      },
      {
        ...SIT,
        A: [12, 2],
        B: [10, 62],
        head: "rotate(-6 0 22)",
        fx: "bench wave smile",
        ex: {
          dx: 4,
          to: 26,
          dir: 1,
          f: { legs: "walk", rot: 4, A: [12, 56], B: [-10, 58] },
        },
      },
      {
        ...SIT,
        A: [24, 74],
        B: [10, 62],
        head: "rotate(4 0 22)",
        fx: "bench gust leaves2 nohand",
        ex: { hide: true },
      },
    ],
    extra: "leaver",
    props: {
      line: {
        bench: BENCH,
        /* '우리 좀 달라진 것 같아': 서로 엇갈린 두 화살표 말풍선 */
        changed:
          "M30 30 q0 -10 14 -10 q14 0 14 10 q0 10 -14 10 l-2 6 l-4 -6.6 q-8 -1.6 -8 -9.4z" +
          " M36 30 L52 23 M48 22.4 l4 0.6 l-2 3.4 M36 30 L52 37 M50 33.6 l2 3.4 l-4 0.6",
        /* 손 흔드는 말풍선(웃는 입) */
        wave:
          "M18 2 q0 -10 14 -10 q14 0 14 10 q0 10 -14 10 h-4 l-6 6 l1 -6.6 q-5 -2 -5 -9.4z" +
          " M26 0 q6 6 12 0 M27 -4 h0.6 M37 -4 h0.6",
        /* 빈자리로 지나가는 바람(긴 결 셋) */
        gust: "M-30 70 q30 -10 60 0 q18 6 30 -2 q6 -6 0 -10 q-6 -2 -6 4 M-34 82 q36 -8 70 2 q14 4 26 -2 M-26 94 q30 -6 56 0 q10 2 20 -2",
        leaves2:
          "M44 72 q4 -5 9 -1 q-4 5 -9 1z M44 72 l9 -1 M58 84 q3 -4 7 -1 q-3 4 -7 1z M30 96 q3 -4 7 -1 q-3 4 -7 1z M52 98 h1",
      },
      body: {
        smile: "M6.6 23.4 q1.4 1 2.6 -0.4",
      },
      hand: { nohand: "M0 0" },
    },
  },
  /** q9 오른쪽 → 밤새 이야기했다. 서툴러도 다시 맞춰 가기로 했다: 밤 식탁 대화 → 새벽까지 엉킨 말풍선을 맞춰 감 → 해 뜰 때 두 손을 맞잡음 */
  grab: {
    frames: [
      {
        ...SIT,
        A: [18, 56],
        B: [12, 58],
        fx: "window9 night9 chair chair2 table tableshade cups talk",
        mate: { dx: 30, f: { ...SIT, A: [18, 56], B: [12, 58] } },
      },
      {
        ...SIT,
        rot: 8,
        A: [22, 46],
        B: [12, 58],
        fx: "window9 night9 clock4 chair chair2 table tableshade cups cups2 tangle",
        mate: { dx: 30, f: { ...SIT, rot: 8, A: [22, 46], B: [12, 58] } },
      },
      {
        ...SIT,
        rot: 10,
        A: [32, 54],
        B: [12, 58],
        head: "rotate(-4 0 22)",
        fx: "window9 dawn9 chair chair2 table tableshade cups cups2 heart",
        mate: { dx: 30, f: { ...SIT, rot: 10, A: [32, 54], B: [12, 58] } },
      },
    ],
    mates: "toward",
    props: {
      line: {
        window9:
          "M-70 10 h32 v36 h-32z M-54 10 v36 M-70.6 46.6 h33 M-72 48 h36",
        night9:
          hatch(-70, 10, 16, 36, 2.4) +
          " M-46 16 a3.4 3.4 0 1 0 3.4 4.4 a2.8 2.8 0 1 1 -3.4 -4.4z",
        dawn9:
          " M-62 40 a8 8 0 0 1 16 0 M-54 28 v-3 M-63 32 l-2 -2 M-45 32 l2 -2 M-70 40 h32",
        clock4:
          "M-14 4 a6 6 0 1 0 -12 0 a6 6 0 1 0 12 0 M-20 4 v-4.6 M-20 4 l3 1.8",
        tableshade: hatch(18, 90, 28, 4, 1.8) + " M48.6 90 V127",
        /* 밤새 비운 잔 더 */
        cups2: "M31 88 v-5 h4 v5 M33 83 v-1",
        /* 엉킨 실타래 같은 두 말풍선이 가운데서 만남 */
        tangle:
          "M6 -4 q0 -8 10 -8 q10 0 10 8 q0 8 -10 8 l-2 4 l-1 -4 q-7 -1 -7 -8z M10 -4 q3 -4 5 0 q2 4 5 0 q2 -4 3 0" +
          " M38 2 q0 -8 10 -8 q10 0 10 8 q0 8 -10 8 l3 4 l-6 -4 q-7 -1 -7 -8z M42 2 q3 4 5 0 q2 -4 5 0 q2 4 3 0" +
          " M28 0 q4 -2 8 0",
      },
    },
  },
};

export default scenes;
