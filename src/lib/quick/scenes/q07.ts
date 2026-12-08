import { SIT, LIE, DESK, type Pose } from "./kit";

/** q7 장면 컷(맞다 · 아니다). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q7-yes */
const scenes: Record<string, Pose> = {
  /** q7 맞다 → 다음 날 아침, 적어 둔 대로 고친 안이 통과됐다 */
  fixsleep: {
    frames: [
      DESK("notebook pen moon", 18),
      { ...LIE, fx: "bed z moon" },
      { A: [22, 40], B: [-6, 56], fx: "check sun" },
    ],
  },
  /** q7 아니다 → 그날 밤 생각했다. 일은 원래 대부분 뜻대로 안 되는구나 */
  sigh: {
    frames: [
      {
        ...SIT,
        rot: 18,
        A: [7, 13],
        B: [5, 14],
        head: "rotate(26 0 22)",
        fx: "chair window moon sigh",
      },
      {
        ...SIT,
        A: [10, 56],
        head: "rotate(-16 0 22)",
        fx: "chair window moon",
      },
      {
        ...SIT,
        A: [10, 56],
        head: "rotate(8 0 22)",
        fx: "chair window moon think",
      },
    ],
  },
};

export default scenes;
