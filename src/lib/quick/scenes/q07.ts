import { SIT, LIE, DESK, type Pose } from "./kit";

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

/* 크게 X 표시가 그어진 기획안(벽에 붙인 종이) */
const REJECTED =
  "M28 22 h24 v30 h-24z M28.6 52.6 h24 M52.6 22.6 v30 M31 27 h12 M31 31 h18 M31 35 h16 M31 39 h18 M31 43 h10" +
  " M27 20 L54 54 M27.6 20 L54.6 54 M54 20 L27 54 M54.6 20 L27.6 54";
/* 밤 창(달 + 빗금 어둠) */
const NIGHTWIN =
  "M-70 14 h30 v34 h-30z M-55 14 v34 M-70.6 48.6 h31" +
  hatch(-70, 14, 15, 34, 2.4) +
  " M-50 20 a3.4 3.4 0 1 0 3.4 4.4 a2.8 2.8 0 1 1 -3.4 -4.4z";

const scenes: Record<string, Pose> = {
  /** q7 오른쪽 → 다음 날 아침, 적어 둔 대로 고친 안이 통과됐다: 밤에 고칠 것 목록만 적음 → 푹 잠 → 아침 회의에서 도장 쾅 */
  fixsleep: {
    frames: [
      {
        ...DESK("nightwin rejected fixlist deskshade", 18),
        A: [22, 57],
      },
      { ...LIE, fx: "nightwin bed z nightstand" },
      {
        A: [18, 40],
        B: [-4, 58],
        head: "rotate(-4 0 22)",
        fx: "morningwin passed",
        ex: { f: { A: [22, 50], B: [-4, 56] } },
      },
    ],
    extra: "coworker",
    props: {
      line: {
        nightwin: NIGHTWIN,
        rejected: REJECTED,
        deskshade: hatch(16, 90, 30, 4, 1.8) + " M48.6 90 V127",
        /* 책상 위 수첩: 체크 칸 세 줄(고칠 것) */
        fixlist:
          "M18 88 l3 -4 h18 l-3 4z M22 86.4 h1.4 M25 86.4 h8 M27 85 h1.2",
        /* 머리맡 탁자 위 덮은 수첩 */
        nightstand:
          "M62 127 V102 h12 V127 M62.6 102.6 V127 M63 101 h10 v-2.6 h-10z",
        /* 아침 창(해) */
        morningwin:
          "M-70 14 h30 v34 h-30z M-55 14 v34 M-70.6 48.6 h31 M-58 26 a4 4 0 1 0 -8 0 a4 4 0 1 0 8 0 M-62 19.4 v-2.4 M-62 32.6 v2.4 M-68.6 26 h-0.6 M-55.4 26 h1.4 M-57.4 21.4 l1.4 -1.4 M-66.6 21.4 l-1.4 -1.4 M-57.4 30.6 l1.4 1.4 M-66.6 30.6 l-1.4 1.4",
        /* 고친 안(줄마다 체크) + 큰 '통과' 동그라미 도장 */
        passed:
          "M22 30 h26 v34 h-26z M22.6 64.6 h26 M48.6 30.6 v34 M34 64 V127 M34.6 64 V127 M28 127 l6 -10 l6 10" +
          " M25 36 l1.4 1.4 l2.4 -3 M30 36 h14 M25 42 l1.4 1.4 l2.4 -3 M30 42 h12 M25 48 l1.4 1.4 l2.4 -3 M30 48 h14" +
          " M44 54 a7 7 0 1 0 0.1 0 M44 55.4 a5.6 5.6 0 1 0 0.1 0 M40.6 54 l2.4 2.4 l4.4 -5" +
          " M52 18 l3 -3 M54 24 h4 M50 14 v-4",
      },
    },
  },
  /** q7 왼쪽 → 그날 밤 생각했다. 일은 원래 대부분 뜻대로 안 되는구나: X 친 기획안 앞 머리 감싸기 → 새벽 창가 한숨 → '대부분 X' 생각 */
  sigh: {
    frames: [
      {
        ...SIT,
        rot: 20,
        A: [7, 13],
        B: [5, 15],
        head: "rotate(26 0 22)",
        fx: "nightwin rejected chair desk deskshade",
      },
      {
        rot: 6,
        A: [12, 54],
        B: [-6, 56],
        head: "rotate(-14 0 22)",
        fx: "nightwinR clock2L sigh",
      },
      {
        ...SIT,
        rot: 14,
        A: [10, 56],
        B: [6, 58],
        head: "rotate(18 0 22)",
        fx: "nightwin chair desk deskshade mostlyx",
      },
    ],
    props: {
      line: {
        nightwin: NIGHTWIN,
        rejected: REJECTED,
        deskshade: hatch(16, 90, 30, 4, 1.8) + " M48.6 90 V127",
        /* 오른쪽 밤 창(창밖을 보며 한숨) */
        nightwinR:
          "M22 14 h30 v34 h-30z M37 14 v34 M21.4 48.6 h31 M20 50 h34" +
          hatch(22, 14, 15, 34, 2.4) +
          " M44 20 a3.4 3.4 0 1 0 3.4 4.4 a2.8 2.8 0 1 1 -3.4 -4.4z",
        clock2L:
          "M-30 8 a7 7 0 1 0 -14 0 a7 7 0 1 0 14 0 M-29.4 8 a7.6 7.6 0 0 1 -3 6 M-37 8 v-5.4 M-37 8 l3.4 -2 M-37 2 v1.4 M-37 14 v-1.4 M-43 8 h1.4 M-31 8 h-1.4",
        /* 새벽 2시 벽시계 */
        clock2:
          "M60 8 a7 7 0 1 0 -14 0 a7 7 0 1 0 14 0 M60.6 8 a7.6 7.6 0 0 1 -3 6 M53 8 v-5.4 M53 8 l3.4 -2 M53 2 v1.4 M53 14 v-1.4 M47 8 h1.4 M59 8 h-1.4",
        /* 생각 풍선: 칸 넷 중 셋은 X, 하나만 V */
        mostlyx:
          "M14 26 a1.4 1.4 0 1 0 0.1 0 M18 18 a2 2 0 1 0 0.1 0" +
          " M14 8 q-2 -10 10 -10 q4 -6 14 -4 q12 -2 12 8 q4 8 -6 10 h-24 q-8 0 -6 -4z" +
          " M18 0 h6 v6 h-6z M27 0 h6 v6 h-6z M36 0 h6 v6 h-6z M45 0 h4 v6 h-4z" +
          " M19 1 l4 4 M23 1 l-4 4 M28 1 l4 4 M32 1 l-4 4 M37 1 l4 4 M41 1 l-4 4 M45.6 3 l1.2 1.6 l2 -3",
      },
    },
  },
};

export default scenes;
