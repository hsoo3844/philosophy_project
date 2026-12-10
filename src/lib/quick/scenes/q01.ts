import { GROUND, type Pose } from "./kit";

/** q1 장면 컷(오른쪽 · 왼쪽). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q1-right(또는 -yes) · q1-left(-no) */

/** 빗금 그늘: (x0,y0)~(x1,y1) 상자 안에 왼아래→오른위 빗금(간격 s). */
const hatch = (x0: number, y0: number, x1: number, y1: number, s = 2.4) => {
  const out: string[] = [];
  const h = y1 - y0;
  for (let x = x0 - h; x < x1; x += s) {
    const a = Math.max(x, x0);
    const b = Math.min(x + h, x1);
    if (b - a < 0.6) continue;
    out.push(
      `M${a.toFixed(1)} ${(y1 - (a - x)).toFixed(1)} L${b.toFixed(1)} ${(y1 - (b - x)).toFixed(1)}`,
    );
  }
  return out.join(" ");
};

/** 미끄럼틀(사다리 · 난간 · 발판 · 경사판). 경사 윗면 (-22,88) → (44,121), 기울기 약 1/2. */
const SLIDE = [
  // 사다리 기둥(두 겹 = 굵은 선) · 손잡이 고리 · 가로대
  "M-44 127 V70 q0 -5 4 -5 M-43.4 127 V70 M-36 127 V72 q0 -4 3 -4 M-35.4 127 V72",
  "M-44 118 h8 M-44 109 h8 M-44 100 h8 M-44 91 h8 M-44 82 h8 M-44 73 h8",
  // 발판 · 난간
  "M-36 86 H-14 M-36 89 H-14 M-36 86 V89 M-14 86 V89 M-34 86 V76 H-16 V86 M-30 76 V86 M-25 76 V86 M-20 76 V86",
  // 발판 기둥
  "M-16 89 V127 M-15.4 89 V127",
  // 경사판(윗면 · 아랫면 · 옆 턱) · 끝 받침
  "M-14 88 Q14 100 52 121 Q58 124 66 124 M-14 92 Q14 104 52 125 L66 127 M-14 84 Q14 96 52 117 Q58 120 66 120 M-14 84 V92 M66 120 V124",
  // 경사판 받침 기둥
  "M20 107 V127 M20.6 107.4 V127",
  // 모래밭 결 · 풀
  "M-66 127 q3 -1.4 6 0 M-22 127 q2 -1 4 0 M28 127 q3 -1.2 6 0 M66 127 q3 -1.4 5 0 M-54 125.6 h0.6 M2 125.8 h0.6 M42 125.6 h0.6 M71 125.8 h0.6",
  "M-62 127 l1 -4 l1 4 M-59 127 l1.4 -5 l0.6 5 M70 127 l1 -4 l1 4",
].join(" ");
const SLIDE_SHADE = [
  hatch(-35.6, 86.6, -14.4, 88.8, 2),
  // 경사판 옆면 그늘(윗면과 아랫면 사이)
  "M-10 91 l2 -2 M-5 93.6 l2 -2 M0 96 l2 -2 M5 98.6 l2 -2 M10 101 l2 -2 M15 103.6 l2 -2 M20 106.2 l2 -2 M25 109 l2 -2 M30 111.8 l2 -2 M35 114.6 l2 -2 M40 117.4 l2 -2 M45 120.2 l2 -2 M50 123 l2 -2",
].join(" ");

const scenes: Record<string, Pose> = {
  /** q1 오른쪽 → 흙 묻은 무릎 그대로, 다시 미끄럼틀 줄에 섰다: 무릎 털기 → 줄 서서 사다리 오르기 → 미끄럼틀 타고 내려오기 */
  standup: {
    frames: [
      {
        // 1 넘어진 자리(긁힌 자국)에서 허리 숙여 무릎 털기, 흙먼지
        at: [-72, 0],
        to: [-68, 0],
        dy: 10,
        legs: "bend",
        rot: 26,
        A: [14, 62],
        B: [8, 60],
        head: "rotate(14 0 22)",
        fx: "slide slideshade skid kneedust",
      },
      {
        // 2 사다리 오르기(뒤에 줄 선 아이)
        at: [-54, 0],
        to: [-46, -26],
        legs: "climb",
        rot: 4,
        A: [10, 6],
        B: [6, 14],
        head: "rotate(-8 0 22)",
        fx: "slide slideshade",
        ex: { dx: -100, dir: 1, f: { A: [6, 56], B: [-4, 58] } },
      },
      {
        // 3 경사판 따라 미끄러져 내려옴(두 팔 번쩍)
        at: [-6, -38],
        to: [36, -17],
        dy: 49,
        legs: "slide",
        rot: -14,
        A: [12, 2],
        B: [4, 6],
        head: "rotate(-10 0 22)",
        fx: "slide slideshade whoosh",
      },
    ],
    extra: "kid",
    props: {
      line: {
        slide: SLIDE,
        slideshade: SLIDE_SHADE,
        // 넘어진 자리: 미끄러진 자국 · 튄 모래
        skid: "M-75 126 q6 -1 12 0 M-74 124.4 q5 -0.8 9 0 M-60 124 l1.4 -1.6 M-57 125 l1.6 -1 M-58 121.6 h0.6",
        // 무릎 둘레 흙먼지(털어 내는 손 아래)
        kneedust:
          "M-61 108 q2 -2.4 4.4 0 q2 -2.4 4.4 0 M-62 112 q1.6 -2 3.4 0 M-56 102 l1.4 -1 M-53 105 l1.6 -0.4 M-59 103.6 h0.6 M-52 110 h0.6 M-58 115.6 h0.6",
      },
    },
  },
  /** q1 왼쪽 → 엉엉 울었고, 달려온 친구가 사탕을 반 쪼개 줬다: 주저앉아 엉엉 → 친구가 달려옴 → 반쪽 사탕을 나눠 받음 */
  cry: {
    frames: [
      {
        // 1 주저앉아 두 손으로 눈 비비며 엉엉
        ...GROUND,
        at: [-20, 0],
        rot: 10,
        A: [9, 17],
        B: [7, 19],
        head: "rotate(-14 0 22)",
        fx: "tears wail skid2",
      },
      {
        // 2 친구가 사탕을 들고 달려옴
        ...GROUND,
        at: [-20, 0],
        rot: 12,
        A: [9, 18],
        B: [7, 20],
        head: "rotate(-10 0 22)",
        fx: "tears wail skid2",
        ex: {
          dx: 36,
          to: 10,
          f: { legs: "run", rot: 6, A: [20, 40], B: [-12, 50] },
        },
      },
      {
        // 3 친구가 반 쪼갠 사탕 하나를 건넴, 나는 반쪽을 받아 듦(눈물 그침)
        ...GROUND,
        at: [-20, 0],
        rot: -6,
        A: [22, 40],
        B: [6, 58],
        head: "rotate(-8 0 22)",
        fx: "halfcandy snap skid2 tearsdry",
        ex: {
          dx: -10,
          f: { dy: 8, legs: "bend", rot: 20, A: [24, 48], B: [12, 54] },
        },
      },
    ],
    extra: "kid",
    props: {
      body: {
        // 엉엉: 크게 벌린 입 둘레 울음소리 · 굵은 눈물 줄기
        wail: "M13 19 q4 -1 6 2 M14 23 q5 0 7 3 M12 15 q4 -3 7 -2",
        tears:
          "M9 17 q-1 3 0 5 q1.4 -2 0 -5z M11 23 q-1 3 0 5 q1.4 -2 0 -5z M8 27 q-1 2.6 0 4.4 q1.2 -1.8 0 -4.4z M12 31 q-0.8 2 0 3.4 q1 -1.4 0 -3.4z",
        tearsdry: "M8 18 q-0.6 1.4 0 2.4 q0.8 -1 0 -2.4z",
      },
      hand: {
        // 반으로 쪼갠 사탕(한쪽 꼬투리 + 쪼개진 면)
        halfcandy:
          "M-1 -4 h3.4 v4 h-3.4z M-1 -2 l-3.4 -2.4 v4.8z M2.4 -4 l0.8 1 l-0.8 1 l0.8 1 l-0.8 1",
      },
      line: {
        // 친구 손의 나머지 반쪽 · 쪼갠 소리
        snap: "M1.6 88.6 h3.4 v4 h-3.4z M5 90.6 l3.4 -2.4 v4.8z M1.6 88.6 l-0.8 1 l0.8 1 l-0.8 1 l0.8 1 M-5 85 l-1.4 -2 M-2 84 v-2.4 M1 85 l1.4 -2",
        // 넘어진 자리(긁힌 자국 · 흙)
        skid2:
          "M-44 126 q6 -1 12 0 M-42 124.4 q4 -0.8 8 0 M-30 124 l1.4 -1.4 M-27 125 l1.4 -0.8",
      },
    },
  },
};

export default scenes;
