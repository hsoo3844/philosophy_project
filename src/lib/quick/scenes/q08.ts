import { SIT, type Pose } from "./kit";

/** q8 장면 컷(맞다 · 아니다). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q8-yes */
const scenes: Record<string, Pose> = {
  /** q8 맞다 → 단골 식당 창가에서 천천히 먹었다 */
  savor: {
    frames: [
      {
        at: [-36, 0],
        to: [-12, 0],
        legs: "walk",
        A: [14, 50],
        B: [-12, 52],
        fx: "shopsign",
      },
      { ...SIT, A: [8, 21], fx: "chair table bowl window2 steam spoon" },
      {
        ...SIT,
        A: [22, 54],
        head: "rotate(-4 0 22)",
        fx: "chair table bowl window2 heart spoon",
      },
    ],
  },
  /** q8 아니다 → 통장에 꼬박꼬박 모았다(돼지저금통에 동전 → 통장) */
  coin: {
    frames: [
      { at: [8, 0], A: [16, 36], head: "rotate(10 0 22)", fx: "piggy coin" },
      {
        at: [8, 0],
        A: [22, 44],
        head: "rotate(14 0 22)",
        fx: "piggy coin sound",
      },
      { at: [8, 0], A: [14, 30], fx: "piggy coins passbook heart" },
    ],
  },
};

export default scenes;
