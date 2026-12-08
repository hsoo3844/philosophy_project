import { SIT, LIE, DESK, type Pose } from "./kit";

/** q3 장면 컷(맞다 · 아니다). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q3-yes */
const scenes: Record<string, Pose> = {
  /** q3 맞다 → 푹 자고 일어난 아침, 생각보다 머리가 맑았다: 하품 → 잠 → 아침에 기지개 */
  sleep: {
    frames: [
      {
        ...SIT,
        A: [8, 20],
        head: "rotate(-10 0 22)",
        fx: "chair desk openbook yawn moon",
      },
      { ...LIE, fx: "bed z moon" },
      { dy: 25, legs: "long", A: [8, 0], B: [2, 2], fx: "bedup sun" },
    ],
  },
  /** q3 아니다 → 망칠까 봐 새벽까지 남은 단원을 붙잡았다 */
  study: {
    frames: [
      DESK("lamp openbook moon"),
      {
        ...SIT,
        rot: 6,
        A: [10, 22],
        B: [18, 58],
        head: "rotate(16 0 22)",
        fx: "chair desk lamp openbook clock2",
      },
      { ...DESK("lamp openbook sunrise", 12), A: [23, 54] },
    ],
  },
};

export default scenes;
