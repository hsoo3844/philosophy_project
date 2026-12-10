import type { Pose } from "./kit";

/** q4a 장면 컷(오른쪽 · 왼쪽). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q4a-right(또는 -yes) · q4a-left(-no) */

/** 바를 정(正) 한 자(표 다섯 장), 크기 s. */
const jeong = (x: number, y: number, s = 4) =>
  `M${x} ${y} h${s} M${x + s / 2} ${y} v${s} M${x + s / 2} ${y + s / 2} h${s * 0.4} M${x + s * 0.12} ${y + s / 2} v${s / 2} M${x - 0.3} ${y + s} h${s + 0.6}`;

/** 교실 칠판(테두리 두 겹 · 분필 받침 · 후보 이름 줄 둘). x 오프셋 ox. */
const board = (ox: number) =>
  `M${ox} 22 h56 v34 h-56z M${ox + 1} 23 h54 v32 h-54z M${ox - 2} 56 h60 v2 h-60z M${ox + 6} 57 h4 M${ox + 4} 28 h10 M${ox + 4} 31 h6 M${ox + 4} 42 h10 M${ox + 4} 45 h6 M${ox + 2} 36.4 h52`;
const BOARD_SHADE = (ox: number) =>
  `M${ox + 46} 54 l6 -6 M${ox + 49} 54 l5 -5 M${ox + 43} 54 l9 -9 M${ox + 2} 26 l2 -2 M${ox + 2} 29 l5 -5`;

/** 연단(앞판 · 윗판 · 빗금 그늘 · 마이크). 왼쪽 끝 x. */
const podium = (x: number, mic = true) =>
  `M${x} 84 h22 l-3 43 h-16z M${x - 1} 84 l3 -4 h18 l3 4 M${x + 4} 92 h14 M${x + 5} 96 l3 -3 M${x + 5} 101 l5 -5 M${x + 5} 106 l7 -7 M${x + 6} 111 l8 -8 M${x + 6} 116 l9 -9 M${x + 7} 121 l9 -9 M${x + 7} 126 l9 -9 ${mic ? `M${x + 3} 80 l-3 -12 M${x - 1} 66 a2 2.6 0 1 0 0.1 0` : ""}`;

/** 앉아서 듣는 반 아이들(머리 · 어깨 · 책상, 왼쪽을 봄). */
const seated = (x: number) =>
  `M${x} 92 a4.4 4.8 0 1 0 0.1 0 M${x - 3} 92.6 q3 -3.4 7 -1 M${x - 5} 108 q0 -10 5 -10 q5 0 6 10 M${x - 12} 108 h20 M${x - 10} 108 v19 M${x + 6} 108 v19 M${x - 3.6} 94 h1`;

const scenes: Record<string, Pose> = {
  /** q4a 오른쪽 → 떨리는 목소리로 연설을 마쳤다. 표는 절반쯤 나왔다: 연설문 들고 앞으로 → 연단에서 떨며 연설 → 칠판 개표(절반) 앞 꾸벅 */
  raise: {
    frames: [
      {
        // 1 이름이 불려 연설문을 쥐고 교단으로 걸어 나감(진땀)
        at: [-60, 0],
        to: [-44, 0],
        legs: "walk",
        A: [14, 44],
        B: [-8, 56],
        head: "rotate(4 0 22)",
        fx: "boardA boardS podiumA kids sweat2",
      },
      {
        // 2 연단에서 연설문을 읽음: 손·목소리가 떨림
        at: [-44, 0],
        A: [18, 40],
        B: [12, 44],
        head: "rotate(6 0 22)",
        fx: "boardA boardS podiumA kids shake wobble",
      },
      {
        // 3 칠판 개표: 내 이름 正正 · 상대 正正(절반), 꾸벅 인사
        at: [-44, 0],
        rot: 32,
        A: [8, 60],
        B: [2, 60],
        head: "rotate(10 0 22)",
        fx: "boardA boardS tally podiumA kids clapkids",
      },
    ],
    props: {
      line: {
        boardA: board(2),
        boardS: BOARD_SHADE(2),
        podiumA: podium(-28),
        kids: `${seated(34)} ${seated(60)}`,
        // 개표: 위(나) 正正 + 동그라미 · 아래(상대) 正正 — 반반
        tally: `${jeong(20, 26)} ${jeong(26, 26)} ${jeong(20, 40)} ${jeong(26, 40)} M8 28 a6.4 4 0 1 0 0.1 0`,
        clapkids: "M24 88 l-2 -2 M24 92 h-3 M50 88 l-2 -2 M50 92 h-3",
      },
      body: {
        // 떨리는 목소리: 지그재그 소리 · 떨리는 손
        wobble:
          "M12 16 l2 -1.4 l1 2 l2 -1.4 l1 2 l2 -1.4 M13 21 l2.4 -1.4 l1.2 2.2 l2.4 -1.4 l1.2 2.2 l2.4 -1.4 M13 26 l2 -1 l1 1.6 l2 -1",
        sweat2: "M-7 14 q-1.4 2.4 0 3.4 q1.4 -1 0 -3.4z M11 12 q-1 2 0 3 q1 -1 0 -3z",
      },
    },
  },
  /** q4a 왼쪽 → 친한 친구를 밀어 주고, 뒤에서 제일 크게 박수를 쳤다(내 손은 어깨 위로 안 감, 친구도 손 안 듦) */
  push: {
    frames: [
      {
        // 1 친구 등을 두 손으로 떠밀어 앞으로 내보냄
        at: [-30, 0],
        to: [-20, 0],
        rot: 12,
        legs: "walk",
        A: [22, 44],
        B: [20, 46],
        fx: "boardN push",
        mate: { dir: 1, dx: -40, to: -30, f: { legs: "walk", rot: -4 } },
      },
      {
        // 2 연단의 친구(연설), 나는 맨 뒤에서 박수
        at: [-62, 0],
        A: [14, 42],
        B: [12, 43],
        fx: "boardN podiumN kidsN clapsmall",
        mate: { dx: 22, f: { A: [14, 46], B: [10, 48] } },
      },
      {
        // 3 친구가 꾸벅, 나는 뒤에서 제일 크게 박수(다른 아이들은 작게)
        at: [-62, 0],
        rot: -4,
        A: [12, 38],
        B: [10, 40],
        head: "rotate(-8 0 22)",
        fx: "boardN podiumN kidsN clapbig2 clapkids2",
        mate: { dx: 22, f: { rot: 24, A: [12, 58], B: [6, 58] } },
      },
    ],
    mates: "toward",
    props: {
      line: {
        boardN: board(-20),
        podiumN: podium(38, false),
        kidsN: `${seated(-36)} ${seated(-12)}`,
        clapkids2: "M-42 86 l-1.6 -1.6 M-42 90 h-2.4 M-18 86 l-1.6 -1.6 M-18 90 h-2.4",
      },
      body: {
        // 제일 큰 박수: 크게 터지는 선 + 소리
        clapbig2:
          "M17 30 l4 -4 M17 50 l4 4 M20 40 h7 M15 26 l1 -5 M15 54 l1 5 M24 33 l3 -1.4 M24 47 l3 1.4 M26 22 q3 2 0 4 M29 19 q4 4 0 8",
      },
    },
  },
};

export default scenes;
