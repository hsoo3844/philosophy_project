import { SIT, DESK, type Pose } from "./kit";

/** q5 장면 컷(맞다 · 아니다). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q5-yes */
const scenes: Record<string, Pose> = {
  /** q5 맞다 → 지우개 자국 위에 내 글씨로 또박또박 적었다 */
  write: {
    frames: [
      { ...DESK("form crumbs"), A: [23, 58] },
      { ...DESK("form pen", 18) },
      {
        ...SIT,
        A: [14, 22],
        B: [13, 60],
        head: "rotate(-4 0 22)",
        fx: "chair desk formhand sparkle",
      },
    ],
  },
  /** q5 아니다 → 무난한 과를 적었다. 살다 보면 뭐든 되겠지(내가 고르지 않고 권하는 대로) */
  shrug: {
    frames: [
      { A: [3, 63], fx: "advice" },
      {
        A: [12, 40],
        B: [-10, 40],
        head: "rotate(-10 0 22)",
        fx: "advice question",
      },
      { A: [20, 46], head: "rotate(10 0 22)", fx: "formhand advice" },
    ],
    extra: "listener",
  },
};

export default scenes;
