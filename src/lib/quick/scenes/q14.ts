import { SIT, DESK, type Pose } from "./kit";

/** q14 장면 컷(오른쪽 · 왼쪽). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q14-right(또는 -yes) · q14-left(-no) */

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
/** 귤 하나(꼭지·잎 포함), 가운데 (x, y), 반지름 k. */
const orange = (x: number, y: number, k = 2.8) =>
  `M${r(x)} ${r(y - k)} a${k} ${k} 0 1 0 0.1 0 M${r(x)} ${r(y - k)} l0.6 -1 M${r(x + 0.6)} ${r(y - k - 1)} q1.6 -1 2.6 0 q-1 1 -2.6 0 M${r(x - k * 0.5)} ${r(y + k * 0.3)} h0.6`;

/* ── 왼쪽: 마당 평상(나무 널빤지 · 짧은 다리 · 아래 그늘), 장독, 햇살 ── */
const PYEONG =
  // 윗면(원근) · 앞판 두 겹 · 널빤지 이음 · 다리 · 아래 그늘
  "M-30 104 l8 -5 H70 l-8 5 M-30 104 H62 M-30 109 H62 M-30 104 v5 M62 104 v5 M62 109 l8 -5 V99 " +
  "M-14 104 l8 -5 M2 104 l8 -5 M18 104 l8 -5 M34 104 l8 -5 M50 104 l8 -5 " +
  "M-27 109 V127 M-24 109 V127 M56 109 V127 M59 109 V127 M68 104 V120 " +
  hatch(-23, 110, 55, 126, 3);
const JARS =
  // 장독 둘(뚜껑 · 몸통 결 · 그늘)
  "M-72 127 q-5 -14 2 -22 h12 q7 8 2 22z M-71 105 q7 -3 14 0 M-70 103 h12 v2 h-12z M-66 101 h4 v2 h-4z M-70 114 q7 2 14 0 " +
  "M-54 127 q-3 -9 1 -14 h8 q4 5 1 14z M-53 113 q5 -2 10 0 M-52 111 h8 v2 h-8z " +
  hatch(-58, 108, -55, 126, 1.8);
const SUNRAYS =
  // 해(두 겹 테두리) + 평상 쪽으로 비스듬히 드는 햇살
  "M52 6 a7 7 0 1 0 0.1 0 M52 7.4 a5.6 5.6 0 1 0 0.1 0 M52 -4 v-4 M62 13 h4 M42 13 h-4 M59 6 l3 -3 M45 6 l-3 -3 M59 20 l3 3 " +
  "M44 22 L22 46 M40 18 L14 38 M48 26 L32 56 M30 38 l-2 2 M24 44 l-2 2";
const BASKET =
  // 평상 위 소쿠리 가득 귤
  "M30 104 q9 6 18 0 M30 104 h18 M32 106 l14 0 " +
  orange(34, 100) +
  " " +
  orange(40, 99.4) +
  " " +
  orange(45, 100.6) +
  " " +
  orange(37, 95.6);
const PEELS =
  // 평상 위 벗긴 껍질(별 모양) 둘
  "M14 103.6 l2 -3 l2 2 l2 -3 l1 3 l3 0 l-2 1z M22 103.6 q2 -3 4 -1 q2 -2 3 1z";

/* ── 오른쪽: 등 뒤 '늦었다'는 말(지워짐) · 교문과 학교 · 강의실 ── */
const LATE =
  // 등 뒤(왼쪽)에서 오는 말풍선, 안의 꼬불 글씨 위에 크게 X
  "M-70 6 q0 -9 13 -9 q13 0 13 9 q0 9 -13 9 l-2 5 l-3 -5 q-8 -1 -8 -9z M-65 3 q2 -2 4 0 q2 2 4 0 q2 -2 4 0 q2 2 4 0 M-64 9 q2 -2 4 0 q2 2 4 0 q2 -2 4 0 " +
  "M-70 -4 L-44 16 M-44 -4 L-70 16 M-71 -3 L-45 17";
const SCHOOL =
  // 학교 건물(창 두 줄 · 시계 · 깃대) + 교문 기둥 둘(이름판) + 낮은 담
  "M20 46 H76 M20 46 V100 M76 46 V100 M20 48 H76 M42 46 v-14 h12 v14 M41 32 h14 M48 36 a3 3 0 1 0 0.1 0 M48 37 v2 l1.6 1 M48 32 v-10 l6 2 l-6 2 " +
  "M26 54 h6 v8 h-6z M36 54 h6 v8 h-6z M54 54 h6 v8 h-6z M64 54 h6 v8 h-6z M26 70 h6 v8 h-6z M36 70 h6 v8 h-6z M54 70 h6 v8 h-6z M64 70 h6 v8 h-6z M44 84 h8 v16 h-8z " +
  "M16 127 V82 h8 V127 M15 82 h10 v-3 h-10z M18 90 h4 v14 h-4z M19 93 h2 M19 97 h2 M19 101 h2 " +
  "M66 127 V82 h8 V127 M65 82 h10 v-3 h-10z M24 104 H66 M24 108 H66 " +
  hatch(16.4, 106, 23.6, 126, 2) +
  " " +
  hatch(66.4, 106, 73.6, 126, 2);
const CLASS =
  // 칠판(테두리 두 겹 · 분필 받침 · 판서) + 칠판 앞에서 가르치는 사람 자리는 ex
  "M14 10 h50 v30 h-50z M13 9 h52 v32 h-52z M12 42 h54 v2 h-54z M18 16 h14 M18 22 q3 -3 6 0 q3 3 6 0 h6 M18 28 h10 M34 28 l4 4 l6 -8 M48 16 h10 M48 22 h8 M50 32 h1.6 v1 h-1.6z " +
  hatch(14.6, 34, 63.4, 39.4, 3);

const scenes: Record<string, Pose> = {
  /** q14 왼쪽 → 평상에 앉아 귤을 까먹었다. 햇볕이 따뜻했다: 귤 봉지 들고 평상으로 → 앉아 귤 까기 → 햇볕 아래 눈 감고 한 쪽 먹기 */
  peel: {
    frames: [
      {
        at: [-24, 0],
        to: [-10, 0],
        legs: "walk",
        A: [14, 52],
        B: [-12, 54],
        fx: "pyeong jars sunrays orangebag",
      },
      {
        ...SIT,
        A: [16, 46],
        B: [12, 50],
        head: "rotate(14 0 22)",
        fx: "pyeong jars sunrays gyulbasket peeling",
      },
      {
        ...SIT,
        rot: -6,
        A: [8, 22],
        B: [12, 50],
        head: "rotate(-14 0 22)",
        fx: "pyeong jars sunrays gyulbasket peels segment warm",
      },
    ],
    props: {
      line: {
        pyeong: PYEONG,
        jars: JARS,
        sunrays: SUNRAYS,
        gyulbasket: BASKET,
        peels: PEELS,
      },
      hand: {
        // 그물 귤 봉지(손잡이 고리 · 그물 · 귤 넷)
        orangebag:
          "M-2 0 q2 -3 4 0 M-2 0 l-4 6 M2 0 l4 6 M-6 6 q6 14 12 0 " +
          orange(-2.4, 10, 2.6) +
          " " +
          orange(2.6, 10.4, 2.6) +
          " " +
          orange(0, 14.6, 2.4) +
          " M-5 9 l10 6 M5 9 l-10 6",
        // 반쯤 깐 귤: 껍질 조각이 꽃잎처럼 늘어짐
        peeling:
          "M0 -6 a4.6 4.6 0 1 0 0.1 0 M0 -6 v9.2 M-3.4 -3.6 q3.4 2.6 0 6.4 M3.4 -3.6 q-3.4 2.6 0 6.4 M-4.4 1.6 q-5 3 -4 8 q2.6 -1 2.6 -5 M4.4 1.6 q5 3 4 8 q-2.6 -1 -2.6 -5 M0 4.2 q0 5 1.4 6.4 M0 -6 l0.6 -1.4 q1.6 -1.2 3 0 q-1.4 1.2 -3 0",
        // 입으로 가져가는 귤 한 쪽(초승달)
        segment: "M0 -1 q2 -2.6 4 0 q-2 1.2 -4 0z",
      },
      body: {
        // 머리 위로 오르는 따뜻한 기운 + 눈 감은 웃음
        warm: "M-4 4 q-1.6 -2 0 -4 q1.6 -2 0 -4 M2 2 q-1.6 -2 0 -4 q1.6 -2 0 -4 M8 4 q-1.6 -2 0 -4 q1.6 -2 0 -4 M4.2 15.2 q0.8 0.8 1.6 0",
      },
    },
  },
  /** q14 오른쪽 → 늦었다는 말은 듣지 않기로 했다. 예순에 새 공부를 시작했다: 등 뒤 '늦었다'는 말에 X, 가방끈 잡고 앞을 봄 → 교문으로 걸어 들어감 → 강의실에서 칠판 보며 필기 */
  bag: {
    frames: [
      {
        A: [-3, 34],
        B: [-5, 36],
        head: "rotate(-10 0 22)",
        fx: "late sparkle",
      },
      {
        at: [-28, 0],
        to: [-14, 0],
        legs: "walk",
        A: [-3, 34],
        B: [-5, 36],
        fx: "school",
      },
      {
        ...DESK("notebook pen classbd", 8),
        ex: { kind: "coworker", dx: 2, f: { A: [12, 18], B: [-2, 60] } },
      },
    ],
    props: {
      line: { late: LATE, school: SCHOOL, classbd: CLASS },
    },
  },
};

export default scenes;
