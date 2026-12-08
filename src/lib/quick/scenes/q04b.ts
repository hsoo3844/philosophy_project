import { SIT, type Pose } from "./kit";

/** q4b 장면 컷(맞다 · 아니다). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q4b-yes */
const scenes: Record<string, Pose> = {
  /** q4b 맞다 → 창가 햇빛 아래서 책 한 권을 다 읽었다 */
  read: {
    frames: [
      { at: [12, 0], A: [16, 8], head: "rotate(-10 0 22)", fx: "shelfR" },
      {
        ...SIT,
        A: [16, 44],
        B: [12, 46],
        head: "rotate(16 0 22)",
        fx: "chair window rays book",
      },
      {
        ...SIT,
        A: [14, 48],
        B: [10, 50],
        head: "rotate(-6 0 22)",
        fx: "chair window rays done sparkle",
      },
    ],
  },
  /** q4b 아니다 → 용기 내 옆자리 아이에게 말을 걸었다. 오래 갈 친구가 생겼다 */
  reach: {
    frames: [
      { A: [3, 63], head: "rotate(8 0 22)", fx: "shy" },
      {
        at: [-6, 0],
        to: [2, 0],
        rot: 4,
        legs: "walk",
        A: [22, 38],
        fx: "bubble",
      },
      { A: [20, 46], fx: "heart laugh", mate: { f: { A: [18, 46] } } },
    ],
    mates: "toward",
  },
};

export default scenes;
