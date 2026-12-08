import { SIT, DESK, type Pose } from "./kit";

/** q14 장면 컷(맞다 · 아니다). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q14-yes */
const scenes: Record<string, Pose> = {
  /** q14 맞다 → 평상에 앉아 귤을 까먹었다. 햇볕이 따뜻했다 */
  peel: {
    frames: [
      {
        at: [-34, 0],
        to: [-6, 0],
        legs: "walk",
        A: [14, 50],
        B: [-12, 52],
        fx: "bench sun",
      },
      { ...SIT, A: [16, 46], B: [12, 48], fx: "bench sun peel" },
      { ...SIT, A: [8, 21], B: [12, 48], fx: "bench sun peel peels heart" },
    ],
  },
  /** q14 아니다 → 늦었다는 말은 듣지 않기로 했다. 예순에 새 공부를 시작했다 */
  bag: {
    frames: [
      { A: [-3, 34], B: [-5, 36], head: "rotate(-8 0 22)", fx: "sparkle" },
      {
        at: [-30, 0],
        to: [-2, 0],
        legs: "walk",
        A: [-3, 34],
        B: [-5, 36],
        fx: "schoolgate",
      },
      DESK("notebook pen classboard", 16),
    ],
  },
};

export default scenes;
