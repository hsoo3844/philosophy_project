import { SIT, DESK, type Pose } from "./kit";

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

/* 진로 희망 칸 확대 그림(책상 위 종이에서 꼬리로 이어짐): 머리글 · 이름 칸 · 큰 '희망' 칸 */
const INSET =
  "M24 2 h44 v50 h-44z M24.6 52.6 h44 M68.6 2.6 v50 M36 52 L28 85 M46 52 L32 85" +
  " M28 7 h22 M28 10 h14 M28 15 h8 v7 h-8z M38 15 h26 v7 h-26z M28 26 h8 v20 h-8z M38 26 h26 v20 h-26z" +
  " M29.6 31 h4.8 M29.6 34 h4.8";
/* 지우개로 지운 자국(옅은 빗금 얼룩 + 부스러기) */
const SMUDGE =
  hatch(40, 29, 22, 6, 1.6) +
  " M40.4 29 q11 -1.6 21.4 0.4 M40.4 35.4 q10 1.4 21.4 -0.4 M44 40 h0.8 M50 41.4 h0.6 M57 40.4 h0.8";
/* 또박또박 적은 굵은 글자(겹선으로 진하게) 셋 */
const G1 = " M41 30 h5 v5 M41.4 30.4 h4.2 v4.6 M42 37 v5 h5 M42.4 37 v4.6 h4.6";
const G2 =
  " M49.6 30 h5 v5 h-5z M50 30.4 h4.2 v4.2 h-4.2z M52 37 v6 M52.4 37 v6 M49.6 40 h5";

/* 책상 서랍과 상판 아래 그늘 */
const DRAWER =
  "M30 90 v12 h18 M36 96 h6" + hatch(16, 90, 13, 4, 1.8) + " M48.6 90 V127";

const scenes: Record<string, Pose> = {
  /** q5 오른쪽 → 지우개 자국 위에 내 글씨로 또박또박 적었다: 권하는 과를 지움 → 꾹꾹 눌러 씀 → 완성된 종이를 들어 봄 */
  write: {
    frames: [
      {
        ...DESK("", 16),
        A: [22, 56],
        fx: "chair desk drawer form inset smudge rubs eraser",
      },
      {
        ...DESK("drawer form inset smudge g12 taps", 18),
        A: [21, 57],
      },
      {
        ...SIT,
        rot: -4,
        A: [16, 20],
        B: [12, 58],
        head: "rotate(-6 0 22)",
        fx: "chair desk drawer formbig sparkle",
      },
    ],
    props: {
      line: {
        drawer: DRAWER,
        inset: INSET,
        smudge: SMUDGE,
        g12: G1 + G2,
        rubs: "M17 80 q4 -3 8 0 M18 76 q4 -3 8 0 M33 84 h1 M35.6 83.6 h0.8 M37 85 h1",
        taps: "M24 76 l2.4 -2.4 M27 79 l3 -1 M22 73 l0.6 -3",
      },
      hand: {
        eraser:
          "M-4 -4 h8 v5 h-8z M0 -4 v5 M-4.4 1.4 h8 M-3 -3 l1.6 -1 M-1 -3 l1 -1",
        /* 다 쓴 진로 희망서: 지운 얼룩 위 굵은 글자 셋 */
        formbig:
          "M-9 -26 h18 v24 h-18z M-8.4 -1.4 h18 M9.6 -25.4 v24 M-6 -22 h9 M-6 -19.6 h6" +
          hatch(-6, -16, 12, 4, 1.4) +
          " M-6 -15 h3 v3 M-5.6 -15 h2.6 v2.6 M-1 -15 h3 v3 h-3z M-0.6 -14.6 h2.2 v2.2 M4 -15.4 v6 M4.4 -15.4 v6 M4 -12.4 h2" +
          " M-6 -6 h12 M-6 -4 h8",
      },
    },
  },
  /** q5 왼쪽 → 무난한 과를 적었다. 살다 보면 뭐든 되겠지(권하는 목록 → 시큰둥하게 그대로 베낌 → 뒤로 기대 느긋) */
  shrug: {
    frames: [
      {
        ...SIT,
        A: [18, 58],
        B: [12, 60],
        head: "rotate(-12 0 22)",
        fx: "chair desk drawer form list pen",
        ex: { f: { A: [22, 34], B: [-6, 56] } },
      },
      {
        ...DESK("drawer form plainline yawnsmall", 22),
        rot: 4,
        B: [7, 24],
        ex: { f: { A: [4, 62] } },
      },
      {
        ...SIT,
        rot: -16,
        A: [-7, 12],
        B: [-9, 15],
        head: "rotate(-14 0 22)",
        fx: "chair desk drawer form plainline drift nohand",
        ex: { hide: true },
      },
    ],
    extra: "coworker",
    props: {
      line: {
        drawer: DRAWER,
        /* 선생님 말풍선: 무난한 과 목록, 가운데 줄에 동그라미 */
        list:
          "M30 -16 q0 -8 12 -8 h12 q12 0 12 8 v10 q0 8 -12 8 h-2 l2 6 l-6 -6 h-6 q-12 0 -12 -8z" +
          " M36 -16 h3 M42 -16 h16 M36 -10 h3 M42 -10 h18 M36 -4 h3 M42 -4 h12 M51 -14 a10 3.6 0 1 0 0.1 0",
        /* 책상 위 종이에 대충 그은 한 줄 */
        plainline: "M21 86.4 h9",
        /* 떠가는 구름과 물결: '뭐든 되겠지' */
        drift:
          "M18 4 q0 -7 8 -6 q2 -6 9 -4 q7 -2 8 5 q6 1 4 6 q-1 4 -6 3 h-18 q-6 0 -5 -4z" +
          " M22 6 q3 -2 6 0 q3 2 6 0 q3 -2 6 0 M9 16 a1.4 1.4 0 1 0 0.1 0 M13 11 a1 1 0 1 0 0.1 0",
      },
      hand: { nohand: "M0 0" },
      body: {
        yawnsmall: "M12 12 q3 -2 5 0 M13 8 q2 -1.4 4 0",
      },
    },
  },
};

export default scenes;
