import { SIT, type Pose } from "./kit";

/** q15b 장면 컷(오른쪽 · 왼쪽). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q15b-right(또는 -yes) · q15b-left(-no) */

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

/* ── 왼쪽: 등받이 벤치 · 노을과 지는 잎(끝) → 아침 꽃 앞(오늘이 또렷) ── */
const BENCH =
  // 나무 벤치(앉는 판 두 줄 · 등받이 · 팔걸이 · 다리 · 아래 그늘)
  "M-20 104 H26 M-20 106.4 H26 M-18 106.4 V127 M24 106.4 V127 M-16 106.4 V127 " +
  "M-18 104 L-22 78 M-15 104 L-19 78 M-23 80 h5 M-22 86 l0 0 M-21 90 h4 M-20 96 h4 M24 104 v-8 h-6 " +
  hatch(-15.4, 108, 23.4, 126, 3.4);
const SUNSET =
  // 지평선에 걸린 큰 해(두 겹) · 햇살 · 언덕 · 수면 반사 줄
  "M38 66 a14 14 0 0 1 28 0 M40 66 a12 12 0 0 1 24 0 M30 66 H76 M52 46 v-6 M38 52 l-4 -4 M66 52 l4 -4 M30 50 l-5 -2 M72 50 l4 -2 " +
  "M32 72 h14 M56 72 h12 M40 77 h8 M54 77 h8 M30 66 q8 -6 14 0 " +
  hatch(30, 67, 76, 70, 2.2);
const TREE =
  // 왼쪽 가을 나무(가지만 남음) + 떨어지는 잎 · 바닥 잎
  "M-66 127 V44 M-64 127 V46 M-65 70 q-6 -8 -12 -10 M-65 60 q8 -10 16 -12 M-65 50 q-4 -10 -2 -16 M-56 50 q2 -6 6 -8 " +
  "M-50 47 q3 -3 6 0 q-3 3 -6 0z M-74 58 q3 -3 6 0 q-3 3 -6 0z " +
  hatch(-65.4, 90, -64.6, 126, 1.2);
const LEAF_FALL =
  "M-36 40 q3 -4 7 -1 q-3 4 -7 1z M-36 40 l7 -1 M-40 34 q-2 2 0 4 M-26 46 q-2 2 0 4";
const LEAF_DOWN = "M-40 127 q4 -4 8 0 q-4 2 -8 0z M-36 127 l-2 -1";
const MORNING =
  // 아침 해(높이) · 구름 · 새
  "M54 10 a6 6 0 1 0 0.1 0 M54 1 v-3 M63 10 h3 M45 10 h-3 M60.4 3.6 l2 -2 M47.6 3.6 l-2 -2 M60.4 16.4 l2 2 " +
  "M-50 14 q2 -6 8 -4 q4 -4 9 0 q5 0 4 5 h-21z M-22 24 q2 -2 4 0 q2 -2 4 0";
const FLOWER =
  // 또렷한 꽃: 꽃잎 다섯 · 꽃술 · 잎 · 이슬 · 나비
  "M34 127 V102 M35 127 V102 M34 118 q-8 -2 -10 -8 q8 0 10 8 M35 112 q7 -4 11 -2 q-3 5 -11 2 " +
  "M34.5 98 a2.6 2.6 0 1 0 0.1 0 M34.5 95.4 q-3 -7 0 -9 q3 2 0 9 M37 97 q5 -5 8 -3 q-2 4 -8 3 M37 100 q6 1 6 5 q-4 1 -6 -5 M32 100 q-6 1 -6 5 q4 1 6 -5 M32 97 q-5 -5 -8 -3 q2 4 8 3 " +
  "M26 108 a1 1.4 0 1 0 0.1 0 " +
  "M50 82 q-4 -6 -1 -8 q3 1 1 8 q4 -6 7 -4 q-1 4 -7 4 M50 82 l-2 -6 M50 82 l2 -7";
const CLEAR =
  // 꽃 둘레 또렷한 반짝임
  "M22 92 v4 M20 94 h4 M46 90 v3 M44.5 91.5 h3 M42 106 v3 M40.5 107.5 h3";

/* ── 오른쪽: 무서움(머리 위 먹구름 · 떨림 · 땀) → 손 내밀기 → 두 손으로 꼭 잡기 ── */
const CLOUD =
  "M-8 -2 q-6 0 -5 -6 q1 -5 6 -4 q1 -7 8 -6 q6 -1 7 5 q6 -1 6 5 q0 6 -6 6z " +
  "M-6 -4 l4 -6 M-2 -3 l6 -9 M3 -3 l6 -9 M8 -3 l4 -6 M-10 4 l-1 3 M-4 5 l-1 3 M4 5 l-1 3 M10 4 l-1 3";
const CLOUD_SMALL =
  "M-4 -6 q-4 0 -3 -4 q1 -3 4 -2 q1 -4 5 -3 q4 0 4 3 q4 0 3 4 q0 2 -3 2z M-2 -7 l3 -4 M3 -7 l3 -4";

const scenes: Record<string, Pose> = {
  /** q15b 왼쪽 → 끝이 있다는 걸 받아들이자, 오늘이 조금 더 선명해졌다: 벤치에서 지는 해와 떨어지는 잎 보기 → 가슴에 손, 깊은 숨 → 아침 꽃 앞에 몸 숙여 들여다보기 */
  sky: {
    frames: [
      {
        ...SIT,
        A: [10, 50],
        B: [-4, 52],
        head: "rotate(-14 0 22)",
        fx: "bench sunset tree leaffall",
      },
      {
        ...SIT,
        A: [6, 40],
        B: [-4, 52],
        head: "rotate(-4 0 22)",
        fx: "bench sunset tree leafdown breath closed",
      },
      {
        at: [6, 0],
        dy: 18,
        legs: "bend",
        rot: 26,
        A: [16, 50],
        B: [-4, 56],
        head: "rotate(18 0 22)",
        fx: "morning flower clear",
      },
    ],
    props: {
      line: {
        bench: BENCH,
        sunset: SUNSET,
        tree: TREE,
        leaffall: LEAF_FALL,
        leafdown: LEAF_DOWN,
        morning: MORNING,
        flower: FLOWER,
        clear: CLEAR,
      },
      body: {
        // 감은 눈
        closed: "M3.6 15.6 q1 0.8 2 0",
      },
    },
  },
  /** q15b 오른쪽 → 무서운 마음을 숨기지 않고, 곁에 있는 사람 손을 꼭 잡았다(짝이 없으면 곁의 사람이 나온다): 먹구름 아래 떨며 서 있기 → 곁의 사람에게 손 내밀기 → 두 손으로 꼭 잡기 */
  holdtight: {
    frames: [
      // 주인공은 한 걸음 왼쪽(at −10)·몸을 세워(rot −4: 노년 굽은 등 상쇄) 두 머리 사이를 머리 하나 폭 이상 띄움(12/8 통합 검수)
      {
        at: [-10, 0],
        rot: -4,
        A: [8, 42],
        B: [6, 44],
        head: "rotate(10 0 22)",
        fx: "shake fear sweat",
        mate: { dx: 6 },
        ex: { dx: 6 },
      },
      {
        at: [-10, 0],
        rot: -2,
        A: [22, 46],
        B: [-2, 60],
        head: "rotate(-6 0 22)",
        fx: "fear shake",
      },
      {
        at: [-10, 0],
        rot: -2,
        A: [22, 46],
        B: [19, 48],
        head: "rotate(0 0 22)",
        fx: "fearsmall squeeze heart",
      },
    ],
    mates: "toward",
    extra: "partner",
    props: {
      body: {
        fear: CLOUD,
        fearsmall: CLOUD_SMALL,
        sweat:
          "M-6 14 q-1.4 2 0 3 q1.4 -1 0 -3z M13 10 q-1.4 2 0 3 q1.4 -1 0 -3z",
      },
      hand: {
        // 꼭 잡은 손 둘레 힘준 선
        squeeze:
          "M-3 -5 l-1.6 -2.4 M1 -6 v-3 M5 -5 l1.6 -2.4 M-3 5 l-1.6 2.4 M1 6 v3 M5 5 l1.6 2.4",
      },
    },
  },
};

export default scenes;
