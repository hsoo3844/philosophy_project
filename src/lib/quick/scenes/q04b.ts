import { SIT, type Pose } from "./kit";

/** q4b 장면 컷(오른쪽 · 왼쪽). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q4b-right(또는 -yes) · q4b-left(-no) */

/** 도서관 책장(칸 · 높낮이 다른 책등 · 기운 책 · 빈 자리 · 옆판 그늘). 왼쪽 x. */
const shelf = (x: number) => {
  const spines = [
    [3, 18], [6, 16], [9, 18], [12, 14], [16, 18], [19, 17], [23, 15],
  ];
  const rows = [46, 70, 94, 118];
  const books = rows
    .map((y, r) =>
      spines
        .filter((_, i) => !(r === 1 && i === 3))
        .map(([dx, h]) => `M${x + dx + (r % 2)} ${y} v-${h - (r === 2 ? 2 : 0)}`)
        .join(" "),
    )
    .join(" ");
  return `M${x} 24 h28 v103 M${x} 24 v103 M${x + 0.6} 24 v103 M${x} 46 h28 M${x} 70 h28 M${x} 94 h28 M${x} 118 h28 M${x - 2} 22 h32 v2 h-32z ${books} M${x + 26} 118 l-4 -14 M${x + 27} 46 l-1 -1 M${x + 27} 52 l-1 -1 M${x + 27} 58 l-1 -1 M${x + 27} 76 l-1 -1 M${x + 27} 82 l-1 -1 M${x + 27} 100 l-1 -1 M${x + 27} 106 l-1 -1`;
};

/** 창가(창틀 · 십자 살 · 창턱) + 햇살 빗금. 해 높이에 따라 빛살 각도. */
const WIN =
  "M-70 20 h30 v40 h-30z M-69 21 h28 v38 h-28z M-55 21 v38 M-69 40 h28 M-72 60 h34 v2.4 h-34z";
const RAYS_NOON =
  "M-40 26 L-6 74 M-40 36 L-2 88 M-40 48 L-10 92 M-40 56 L-18 90 M-36 30 L-30 38";
const RAYS_LATE =
  "M-40 30 L4 66 M-40 40 L8 80 M-40 50 L0 86 M-40 58 L-12 82";

/** 교실 책상(왼쪽 x, 오른쪽을 보고 앉는 자리). */
const desk = (x: number) =>
  `M${x} 88 h22 M${x} 90.4 h22 M${x + 2} 90.4 V127 M${x + 20} 90.4 V127 M${x + 2} 96 h18 M${x + 3} 93 l2 -2 M${x + 7} 93 l2 -2 M${x + 11} 93 l2 -2 M${x + 15} 93 l2 -2`;
const chair = (x: number) =>
  `M${x} 104 h18 M${x} 106.4 h18 M${x + 2} 106.4 V127 M${x + 16} 106.4 V127 M${x} 104 V80 M${x + 0.6} 104 V80`;

const scenes: Record<string, Pose> = {
  /** q4b 왼쪽 → 창가 햇빛 아래서 책 한 권을 다 읽었다: 책장에서 한 권 꺼냄 → 창가 햇살 속 읽기 → 다 읽고 덮음 */
  read: {
    frames: [
      {
        // 1 조용한 도서관 구석, 책장 빈자리에서 한 권 꺼냄
        at: [-4, 0],
        to: [0, 0],
        A: [18, 36],
        B: [-4, 58],
        head: "rotate(-4 0 22)",
        fx: "shelfL libsign",
      },
      {
        // 2 창가 의자, 햇살 아래 펼쳐 읽음(앞쪽 장)
        ...SIT,
        at: [-14, 0],
        A: [16, 44],
        B: [12, 46],
        head: "rotate(18 0 22)",
        fx: "chairW win raysnoon book",
      },
      {
        // 3 해가 기울 때 마지막 장 덮음, 뿌듯한 숨
        ...SIT,
        at: [-14, 0],
        rot: -4,
        A: [16, 50],
        B: [12, 52],
        head: "rotate(-10 0 22)",
        fx: "chairW win rayslate done breath",
      },
    ],
    props: {
      line: {
        shelfL: shelf(22),
        // 도서관 표지(조용히: 입에 손가락) · 바닥 결
        libsign: "M-72 60 h20 v67 M-72 60 v67 M-72 76 h20 M-72 92 h20 M-72 108 h20 M-70 76 v-12 M-67 76 v-14 M-64 76 v-11 M-60 76 v-13 M-56 76 v-12 M-70 92 v-13 M-66 92 v-11 M-62 92 v-14 M-58 92 v-12 M-70 108 v-12 M-65 108 v-14 M-61 108 v-12 M-57 108 v-13 M-53 108 l-3 -12 M-52.6 62 l-1 -1 M-52.6 70 l-1 -1 M-52.6 80 l-1 -1 M-52.6 88 l-1 -1 M-52.6 98 l-1 -1",
        win: WIN,
        raysnoon: RAYS_NOON,
        rayslate: RAYS_LATE,
        chairW: "M-28 104 H-6 M-28 106.4 H-6 M-26 106.4 V127 M-8 106.4 V127 M-28 104 V76 M-27.4 104 V76 M-28 80 h3",
        // 책 옆의 남은 쪽수(왼쪽 얇고 오른쪽 두꺼움)
      },
    },
  },
  /** q4b 오른쪽 → 용기 내 옆자리 아이에게 말을 걸었다. 오래 갈 친구가 생겼다(교실, 책·도서관 없음) */
  reach: {
    frames: [
      {
        // 1 교실 내 자리, 옆자리 아이를 힐끔(쭈뼛, 손은 목뒤)
        ...SIT,
        at: [-42, 0],
        A: [4, 26],
        B: [12, 56],
        head: "rotate(-4 0 22)",
        fx: "chairA deskA chairB deskB boardB shy2",
        mate: { dir: 1, dx: 4, f: { dy: 26, legs: "sit", A: [18, 56], B: [14, 58] } },
      },
      {
        // 2 일어나 다가가 "안녕" 말 걸기(친구가 돌아봄)
        at: [-22, 0],
        to: [-8, 0],
        legs: "walk",
        rot: 4,
        A: [20, 40],
        B: [-6, 56],
        fx: "chairA deskA chairB deskB boardB hello",
        mate: { dx: 4, f: { dy: 26, legs: "sit", A: [10, 56], B: [6, 58] } },
      },
      {
        // 3 둘이 마주 보고 웃음, 손 맞잡음(팔찌)
        at: [-6, 0],
        A: [22, 44],
        B: [-2, 58],
        head: "rotate(-6 0 22)",
        fx: "chairA deskA boardB laugh laughF",
        mate: { dx: 4, f: { A: [25, 44] } },
      },
    ],
    mates: "toward",
    props: {
      line: {
        chairA: chair(-62),
        deskA: desk(-30),
        chairB: chair(22),
        deskB: desk(54),
        // 칠판 · 시간표(교실)
        boardB: "M-40 14 h60 v26 h-60z M-39 15 h58 v24 h-58z M-42 40 h64 v2 h-64z M-34 22 h10 M-34 27 h14 M-6 22 h8 M-6 27 h12 M12 20 l2 -2 M12 24 l5 -5 M14 28 l4 -4",
        // 말풍선 "안녕" + 손짓
        hello: "M2 0 q0 -7 10 -7 q10 0 10 7 q0 7 -10 7 l-5 5 l1 -5 q-6 -1 -6 -7z M7 -1 q2 -2 4 0 M14 -1 q2 -2 4 0",
        // 친구 쪽 웃음
        laughF: "M28 18 l3 -2 M30 22 l3 0 M27 14 l2 -3 M14 6 q-3 -4 -6 -1 q-2 3 6 8 q8 -5 6 -8 q-3 -3 -6 1z",
      },
      body: {
        shy2: "M7 18 l1.4 -1 M9 18.6 l1.4 -1 M14 10 q2 -2 0 -4",
      },
    },
  },
};

export default scenes;
