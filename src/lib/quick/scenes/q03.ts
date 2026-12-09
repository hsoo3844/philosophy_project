import { SIT, LIE, type Pose } from "./kit";

/** q3 장면 컷(오른쪽 · 왼쪽). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q3-right(또는 -yes) · q3-left(-no) */

/** 책상(두꺼운 상판 · 서랍 · 다리 · 상판 아래 그늘). 상판 윗면 y 88. */
const DESK_D =
  "M10 88 H54 M10 91 H54 M10 88 V91 M54 88 V91 M14 91 V127 M14.6 91 V127 M50 91 V127 M50.6 91 V127 M30 91 V102 H50 M30 102 V91 M38 96.4 h4 M15 93 l2 -2 M18 93 l2 -2 M21 93 l2 -2 M24 93 l2 -2 M27 93 l2 -2";
/** 의자(등받이 살 · 다리). */
const CHAIR_D =
  "M-13 104 H8 M-13 106.4 H8 M-11 106.4 V127 M6 106.4 V127 M-13 104 V78 M-12.4 104 V78 M-13 80 h3 M-13 88 h2 M-13 96 h2";
/** 방 창문(창틀 두 겹 · 십자 살 · 커튼). 밤·아침 공용 틀. */
const WIN =
  "M-66 22 h30 v38 h-30z M-65 23 h28 v36 h-28z M-51 23 v36 M-65 41 h28 M-70 18 h38 M-70 18 v2 h38 v-2 M-68 20 q2 14 -1 40 M-34 20 q-2 14 1 40 M-68 61 h34";
/** 밤 창: 달 · 별 · 창 안 빗금(어둠). */
const NIGHT =
  "M-58 28 a5 5 0 1 0 5 6 a4 4 0 1 1 -5 -6z M-44 30 l0.5 1 l1 0.2 l-0.8 0.7 l0.2 1 l-0.9 -0.5 l-0.9 0.5 l0.2 -1 l-0.8 -0.7 l1 -0.2z M-62 44 l3 -3 M-62 48 l7 -7 M-62 52 l11 -11 M-62 56 l15 -15 M-58 58 l13 -13 M-53 58 l8 -8 M-48 58 l3 -3 M-48 26 l2.4 -2.4 M-48 30 l7 -7 M-44 34 l6 -6";
/** 아침 창: 해 · 햇살 · 새. */
const MORNING =
  "M-56 36 a4.6 4.6 0 1 0 0.1 0 M-56 28 v-2.4 M-49 35 h2.4 M-61 31 l-1.6 -1.6 M-51 31 l1.6 -1.6 M-44 48 q1.4 -1.4 2.8 0 q1.4 -1.4 2.8 0 M-34 40 L-10 70 M-34 50 L-14 80 M-34 58 L-22 82";

/** 책 더미(아래 y 88부터 위로 n권, 책등 결). */
const stack = (x: number, n: number, base = 88) =>
  Array.from({ length: n }, (_, i) => {
    const y = base - i * 4;
    const w = i % 2 ? 13 : 14;
    const dx = i % 2 ? 1 : 0;
    return `M${x + dx} ${y} v-4 h${w} v4 M${x + dx + 2} ${y - 2} h${w - 6}`;
  }).join(" ");
/** 스탠드(켜짐: 빛 빗금). */
const LAMP =
  "M52 88 v-16 l-6 -6 M44 64 l6 -2 l2 5z M48 88 h8 M43 68 l-2 4 M45 70 l-1 4 M42 70 l-4 6 M40 72 l-5 8";

const scenes: Record<string, Pose> = {
  /** q3 왼쪽 → 푹 자고 일어난 아침, 생각보다 머리가 맑았다: 밤에 책 덮고 하품 → 침대에서 푹 → 아침 창가에서 기지개 */
  sleep: {
    frames: [
      {
        // 1 밤, 책상에서 하품하며 책을 덮음(남은 쪽은 그대로)
        ...SIT,
        at: [-4, 0],
        rot: 2,
        A: [20, 52],
        B: [8, 20],
        head: "rotate(-14 0 22)",
        fx: "chairD deskD shutbook win night yawn",
      },
      {
        // 2 이불 덮고 푹 잠(밤 창 · Z)
        ...LIE,
        fx: "bed win night zz3",
      },
      {
        // 3 아침, 햇살 드는 창 앞에서 기지개 · 맑은 머리(반짝)
        at: [10, 0],
        A: [6, -2],
        B: [-2, 0],
        head: "rotate(-12 0 22)",
        fx: "win morning messybed clear",
      },
    ],
    props: {
      line: {
        deskD: DESK_D,
        chairD: CHAIR_D,
        win: WIN,
        night: NIGHT,
        morning: MORNING,
        // 덮은 책(책갈피가 앞쪽에 꽂힘 = 남은 범위) · 펜
        shutbook: "M20 88 v-3 h14 v3 M22 86.4 h10 M24 85 v-3 l1 1 l1 -1 v3 M40 87.6 l8 -1.6",
        zz3: "M-40 74 h4 l-4 4 h4 M-32 66 h3 l-3 3 h3 M-25 59 h2.4 l-2.4 2.4 h2.4",
        // 걷힌 이불 · 베개(뒤쪽 침대)
        messybed:
          "M-74 108 H-20 M-74 111 H-20 M-74 108 V127 M-21 108 V127 M-73 108 v-10 q0 -2 2 -2 M-72 104 q5 -4 11 0 q1 3 -2 4 h-7 q-3 -1 -2 -4z M-50 108 q4 -8 12 -6 q8 2 16 6 M-46 106 l2 -2 M-42 106 l2 -2 M-38 106 l2 -2 M-34 106.4 l2 -2",
        // 맑은 머리: 머리 둘레 반짝
        clear: "M24 30 v5 M21.6 32.5 h5 M30 42 v3 M28.5 43.5 h3 M2 24 v3 M0.5 25.5 h3 M20 50 l2 -1 M18 22 l2 2",
      },
    },
  },
  /** q3 오른쪽 → 망칠까 봐 새벽까지 남은 단원을 붙잡았다: 밤 책 더미 앞 → 새벽 2시 머리 짚고 버팀 → 해 뜰 때 마지막 권 */
  study: {
    frames: [
      {
        // 1 밤, 스탠드 아래 책 더미(남은 단원)를 펼치고 필기, 진땀
        ...SIT,
        at: [-4, 0],
        rot: 12,
        A: [20, 56],
        B: [14, 60],
        head: "rotate(16 0 22)",
        fx: "chairD deskD lampD win night pileL6 openbk sweat",
      },
      {
        // 2 새벽 2시, 한 손으로 이마 짚고 계속 읽음(더미 절반 넘어감)
        ...SIT,
        at: [-4, 0],
        rot: 8,
        A: [20, 56],
        B: [9, 20],
        head: "rotate(20 0 22)",
        fx: "chairD deskD lampD win night pileL3 pileR3 openbk clock2am cupD",
      },
      {
        // 3 창밖이 밝아올 때까지 마지막 권 붙잡고 필기(다 넘긴 더미)
        ...SIT,
        at: [-4, 0],
        rot: 14,
        A: [21, 57],
        B: [14, 60],
        head: "rotate(18 0 22)",
        fx: "chairD deskD lampD win dawn pileR6 openbk cupD",
      },
    ],
    props: {
      line: {
        deskD: DESK_D,
        chairD: CHAIR_D,
        win: WIN,
        night: NIGHT,
        lampD: LAMP,
        // 펼친 책
        openbk: "M16 88 q4 -3 8 0 q4 -3 8 0 M24 85.6 v2.4 M18 86.6 h3 M26 86.6 h3",
        pileL6: stack(28, 6),
        pileL3: stack(28, 3),
        // 다 본 책(의자 뒤 바닥에 옮겨 쌓음)
        pileR3: stack(-34, 3, 127),
        pileR6: stack(-34, 6, 127),
        // 새벽 2시 시계(벽)
        clock2am:
          "M28 26 a8 8 0 1 0 -16 0 a8 8 0 1 0 16 0 M20 26 v-5.4 M20 26 l3.6 -2 M20 18.4 v1.2 M27.4 26 h-1.2 M20 33.6 v-1.2 M12.6 26 h1.2",
        cupD: "M40 88 v-6 h6 v6 M46 84 q2.4 0 2 2 q-0.4 1.4 -2 1 M41 80 q-1 -2 1 -3.4 M44 80 q-1 -2 1 -3.4",
        // 새벽빛: 지평선 위로 반쯤 뜬 해 · 창 안 옅은 빛살
        dawn: "M-60 60 a8 8 0 0 1 16 0 M-52 48 v-3 M-60 52 l-2 -2 M-44 52 l2 -2 M-65 55 h28 M-34 44 L-12 64 M-34 52 L-16 72",
      },
      body: {
        sweat: "M12 12 q-1.4 2.4 0 3.4 q1.4 -1 0 -3.4z M15 18 q-1 1.8 0 2.6 q1 -0.8 0 -2.6z",
      },
    },
  },
};

export default scenes;
