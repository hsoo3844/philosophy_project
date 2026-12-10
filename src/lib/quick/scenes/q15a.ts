import { SIT, type Pose } from "./kit";

/** q15a 장면 컷(오른쪽 · 왼쪽). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q15a-right(또는 -yes) · q15a-left(-no) */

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

/* ── 왼쪽: 아침 창가(같은 창 · 같은 시계, 해와 시곗바늘만 움직여 '오래'를 보임) ── */
const WIN =
  // 창틀 두 겹 · 십자 창살 · 창턱 · 커튼 · 창 밖 먼 산 두 겹과 나뭇가지
  "M28 6 h40 v46 h-40z M27 5 h42 v48 h-42z M48 6 v46 M28 29 h40 M25 53 h46 v2.6 h-46z " +
  "M24 2 q2 13 0 26 q-2 13 1 26 M22 2 q2 13 0 26 q-2 13 1 26 M20 2 h52 " +
  "M28 44 q8 -6 14 -2 q6 -5 12 -1 q8 -6 14 0 M28 48 q10 -3 18 0 q10 -3 22 -1 " +
  "M68 14 q-8 2 -12 8 M60 17 q-2 -3 1 -5 q2 2 -1 5 M57 21 q-3 -1 -2 -4 q2 1 2 4 " +
  hatch(25.4, 53.6, 70.6, 55.4, 1.6);
const POTPLANT =
  // 창턱 위 작은 화분
  "M32 53 h7 l-1 -5 h-5z M35.5 48 v-4 M35.5 45 q-3 -2 -3 -4 q3 0 3 4 M35.5 44 q3 -3 4 -3 q-1 3 -4 3";
const SUN_LOW =
  "M50 44 a5 5 0 0 1 10 0 M55 37 v-2.6 M50 39 l-1.6 -1.6 M60 39 l1.6 -1.6";
const SUN_HIGH =
  "M56 16 a4.4 4.4 0 1 0 0.1 0 M56 9 v-2 M62 16 h2 M50 16 h-2 M60.4 11.6 l1.4 -1.4 M51.6 11.6 l-1.4 -1.4 " +
  "M32 14 q2 -2 4 0 q2 -2 4 0 M38 22 q1.6 -1.6 3 0 q1.6 -1.6 3 0";
/** 벽시계: 시침 h(시) · 분침 12시. */
const CLOCK = (h: number) => {
  const a = (h / 12) * Math.PI * 2;
  return `M-52 14 a8 8 0 1 0 0.1 0 M-52 15.4 a6.6 6.6 0 1 0 0.1 0 M-52 22 v-5 M-52 22 L${r(-52 + Math.sin(a) * 3.6)} ${r(22 - Math.cos(a) * 3.6)} M-52 14 v1.4 M-52 30 v-1.4 M-60 22 h1.4 M-44 22 h-1.4`;
};
const TABLE =
  // 식탁(두께 · 다리 · 식탁보 주름) + 찻잔 받침
  "M14 88 H54 M14 91 H54 M18 91 V127 M50 91 V127 M14 88 v3 M54 88 v3 M16 91 q2 4 0 8 M52 91 q-2 4 0 8 M22 88 h10";
const TEACUP = "M23 88 h8 l-1 -6 h-6z M31 83 q2.6 0 2 2.6 q-0.6 1.4 -2.4 1";
const TEAPOT =
  // 식탁 위 찻주전자(뚜껑 · 손잡이 · 주둥이)
  "M38 88 q-3 -9 6 -10 q9 1 6 10z M41 78 q3 -3 6 0 M44 76 v-1.4 M50 81 q4 0 3 5 M38 82 q-4 -1 -5 -4";

/* ── 오른쪽: 동네 도서관(책꽂이 · 이름표) ── */
const books = (x0: number, y: number, n: number, seed: number) => {
  let x = x0;
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const w = 2.4 + ((i * 7 + seed) % 3);
    const h = 13 + ((i * 5 + seed) % 5);
    out.push(
      `M${r(x)} ${y} v-${h} h${w} v${h} M${r(x + 0.8)} ${y - h + 3} h${r(w - 1.6)}`,
    );
    x += w + 0.4;
  }
  return out.join(" ");
};
const SHELF = (x0: number) =>
  // 책꽂이(옆판 두 겹 · 칸 넷 · 책 · 칸 안 그늘)
  [
    `M${x0} 22 h32 v105 h-32z M${x0 - 1} 21 h34 v106 M${x0 - 1} 21 v106`,
    `M${x0} 46 h32 M${x0} 72 h32 M${x0} 98 h32 M${x0} 124 h32`,
    books(x0 + 1.4, 46, 6, 1),
    books(x0 + 1.4, 72, 5, 2),
    `M${x0 + 22} 72 l6 -14 l2.4 1 l-6 14`,
    books(x0 + 1.4, 98, 7, 3),
    hatch(x0 + 0.6, 22.6, x0 + 31.4, 27, 1.8),
  ].join(" ");
const SIGN =
  // 천장에 매단 '책' 그림 안내판
  "M-30 -8 v6 M-10 -8 v6 M-36 -2 h32 v12 h-32z M-28 6 q4 -3 8 0 q4 -3 8 0 v-6 q-4 -3 -8 0 q-4 -3 -8 0z M-20 0 v6";
/** 이름을 부르는 말풍선 안에 주인공 이름표와 같은 모양(집게 · 두 줄). */
const NAMEBUBBLE = (x: number, y: number) =>
  `M${x} ${y} q0 -7 10 -7 q10 0 10 7 q0 7 -10 7 l-2 4 l-2 -4.4 q-6 -1 -6 -6.6z M${x + 5} ${y - 3} h10 v6 h-10z M${x + 9} ${y - 4.4} h2 v1.4 M${x + 7} ${y - 1} h6 M${x + 7} ${y + 1.4} h4`;

const scenes: Record<string, Pose> = {
  /** q15a 왼쪽 → 아침마다 차 한 잔을 우리며 창밖을 오래 보았다: 주전자로 찻잔에 차 따르기 → 창가에 앉아 한 모금 → 해가 높이 뜨고 시계가 지나도록 창밖 바라보기 */
  sip: {
    frames: [
      {
        at: [-6, 0],
        rot: 6,
        A: [20, 46],
        B: [-2, 60],
        head: "rotate(14 0 22)",
        fx: "win potplant sunlow clock7 table teacup pour",
      },
      {
        ...SIT,
        A: [8, 21],
        head: "rotate(-4 0 22)",
        fx: "chair win potplant sunlow clock7 table teapot cup steam",
      },
      {
        ...SIT,
        A: [14, 44],
        B: [11, 47],
        head: "rotate(-12 0 22)",
        fx: "chair win potplant sunhigh clock9 table teapot cup calm",
      },
    ],
    props: {
      line: {
        win: WIN,
        potplant: POTPLANT,
        sunlow: SUN_LOW,
        sunhigh: SUN_HIGH,
        clock7: CLOCK(7),
        clock9: CLOCK(9),
        table: TABLE,
        teacup: TEACUP,
        teapot: TEAPOT,
      },
      hand: {
        // 기울여 따르는 찻주전자(손잡이 = 손), 주둥이에서 찻잔까지 찻물 줄기
        pour: "M0 -2 q-4 0 -3 5 q1 2 3 1 M2 -5 q8 -3 12 4 q1 6 -6 8 q-7 0 -7 -6 q0 -4 1 -6z M5 -6 q3 -2 6 0 M8 -8 v-1.4 M13 2 q4 1 6 7 M14 5 q3 0 4 4 M18.6 10 q0.4 10 -1 22 M4 2 q4 2 8 0",
      },
      body: {
        // 찻김 + 편안히 내쉰 숨
        calm: "M18 38 q-1.6 -2 0 -4 q1.6 -2 0 -4 M21 37 q-1.6 -2 0 -4 q1.6 -2 0 -4 M11 20 q4 -1 7 0",
      },
    },
  },
  /** q15a 오른쪽 → 동네 도서관 봉사를 시작했다. 내 이름을 불러 주는 사람이 늘었다: 책꽂이에 책 꽂기 → 아이에게 그림책 건네기 → 이름표 말풍선으로 부르는 사람들에게 손 흔들기 */
  greet: {
    frames: [
      {
        at: [4, 0],
        A: [24, 14],
        B: [-2, 60],
        head: "rotate(-10 0 22)",
        fx: "shelf1 sign book",
      },
      {
        A: [20, 46],
        head: "rotate(14 0 22)",
        fx: "shelf2 sign book",
        ex: { kind: "kid", dx: 4, f: { A: [14, 40], head: "rotate(-8 0 22)" } },
      },
      {
        A: [16, 8],
        B: [-2, 60],
        head: "rotate(-6 0 22)",
        fx: "shelf2 sign calls wave",
        ex: { kind: "crowd" },
      },
    ],
    props: {
      line: {
        shelf1: SHELF(28),
        shelf2: SHELF(-74),
        sign: SIGN,
        calls: `${NAMEBUBBLE(30, -10)} ${NAMEBUBBLE(54, -2)}`,
      },
      body: {
        wave: "M20 0 q3 2 2 6 M24 -2 q4 3 2 9",
      },
    },
  },
};

export default scenes;
