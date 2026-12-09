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

const scenes: Record<string, Pose> = {
  /** q8 오른쪽 → 단골 식당 창가에서 천천히 먹었다. 그거면 충분했다: 월급봉투 들고 단골집 문 앞 → 창가에서 김 나는 국수를 천천히 → 빈 그릇, 배 두드리며 만족 */
  savor: {
    frames: [
      {
        at: [-38, 0],
        to: [-14, 0],
        legs: "walk",
        A: [16, 46],
        B: [-12, 52],
        fx: "shopfront paycheck",
        ex: { dx: -14, f: { A: [20, 14], B: [-4, 56] } },
      },
      {
        ...SIT,
        rot: 6,
        A: [9, 22],
        B: [16, 58],
        head: "rotate(6 0 22)",
        fx: "streetwin chair table bowl tableshade steam spoon",
        ex: { hide: true },
      },
      {
        ...SIT,
        rot: -10,
        A: [10, 52],
        B: [6, 50],
        head: "rotate(-10 0 22)",
        fx: "streetwin chair table emptybowl tableshade heart nohand",
        ex: { hide: true },
      },
    ],
    extra: "coworker",
    props: {
      line: {
        /* 단골 식당 앞: 간판 · 반쯤 걷힌 천 가림막 · 등 하나 · 유리문 */
        shopfront:
          "M30 14 h40 v10 h-40z M30.6 24.6 h40 M36 19 h4 M43 19 h8 M54 19 h10" +
          " M32 24 V127 M68 24 V127 M68.6 24 V127" +
          " M32 28 h36 M34 28 v14 l3 2 l3 -2 v-14 M44 28 v14 l3 2 l3 -2 v-14 M54 28 v12 l3 2 l3 -2 v-12" +
          " M40 58 h20 v69 M40 58 V127 M56 92 h2" +
          hatch(60, 58, 8, 69, 2.6) +
          " M24 30 v4 M21 34 h6 l-1 8 h-4z M22 38 h4",
        /* 저녁 창: 가로등 · 건너편 지붕 */
        streetwin:
          "M28 4 h40 v40 h-40z M48 4 v40 M28.6 44.6 h40 M26 46 h44" +
          " M32 44 v-16 l6 -5 l6 5 v16 M36 36 h4 M56 44 V18 q0 -4 4 -4 h4 M62 14 v3 M60 17 h6" +
          hatch(28, 4, 20, 14, 2.8),
        tableshade: hatch(18, 90, 28, 4, 1.8) + " M48.6 90 V127",
        /* 다 비운 그릇 + 젓가락 */
        emptybowl:
          "M24 88 q4 -7 12 0 M22 88 h16 M38 84 l10 -3 M38 85.4 l10 -2.4",
      },
      hand: {
        /* 월급봉투 */
        paycheck: "M-7 -8 h13 v9 h-13z M-7 -8 l6.4 5 l6.6 -5 M-5 -1 h5",
        nohand: "M0 0",
      },
    },
  },
  /** q8 왼쪽 → 통장에 꼬박꼬박 모았다. 언제 무슨 일이 생길지 모르니까: 저금통에 동전 → 통장 칸이 다달이 차오름 → 비 오는 날 우산 아래 통장을 꼭 쥠 */
  coin: {
    frames: [
      {
        at: [6, 0],
        rot: 10,
        A: [18, 36],
        B: [-4, 56],
        head: "rotate(14 0 22)",
        fx: "piggy coinfall coin",
      },
      {
        ...SIT,
        A: [16, 50],
        B: [12, 56],
        head: "rotate(16 0 22)",
        fx: "chair table tableshade monthly bookopen",
      },
      {
        A: [14, 44],
        B: [2, 4],
        head: "rotate(-6 0 22)",
        fx: "raincloud umbrella passbook",
      },
    ],
    props: {
      line: {
        /* 동전이 저금통 구멍으로(움직임 선) */
        coinfall: "M33 40 v-4 M36 41 l1.4 -3 M30 41 l-1.4 -3",
        tableshade: hatch(18, 90, 28, 4, 1.8) + " M48.6 90 V127",
        /* 펼친 통장: 줄마다 금액이 늘어남(계단 막대) */
        bookopen:
          "M20 88 l2 -4 h12 l2 4 M36 88 l2 -4 h12 l2 4 M36 84 v4" +
          " M23 86.6 h2 M26 86.6 h5 M39 86.6 h2 M42 86.6 h5",
        /* 벽 달력: 달마다 동그라미 + 늘어나는 막대 */
        monthly:
          "M26 20 h40 v34 h-40z M26.6 54.6 h40 M30 16 v6 M62 16 v6 M26 26 h40" +
          " M30 52 v-4 h4 v4 M36 52 v-8 h4 v8 M42 52 v-12 h4 v12 M48 52 v-16 h4 v16 M54 52 v-20 h4 v20" +
          hatch(54, 32, 4, 20, 1.6) +
          " M60 34 l2 -2 l2 2 M62 32 v8",
        /* 먹구름과 비 */
        raincloud:
          "M-34 -18 q-2 -12 12 -12 q6 -10 20 -6 q16 -4 18 10 q10 2 6 10 h-52 q-8 0 -4 -2z" +
          hatch(-30, -16, 50, 3, 3) +
          " M-40 4 l-2 6 M-28 10 l-2 6 M-50 14 l-2 6 M30 8 l-2 6 M40 20 l-2 6 M50 12 l-2 6 M-44 30 l-2 6 M-56 18 l-2 6 M58 40 l-2 6 M-60 50 l-2 6",
      },
      body: {
        /* 우산(뒷손으로 받침) */
        umbrella:
          "M-22 0 q22 -22 44 0 q-5.6 -3.6 -11 0 q-5.6 -3.6 -11 0 q-5.6 -3.6 -11 0 q-5.6 -3.6 -11 0z M0 -11 v-3 M0 0 V5",
      },
      hand: {
        /* 동전 */
        coin: "M0 -6 a3 3 0 1 0 0.1 0 M0 -4.6 v2.8",
      },
    },
  },
};

export default scenes;
