import { SIT, LIE, type Pose } from "./kit";

/** q6a 장면 컷(맞다 · 아니다). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q6a-yes */
const scenes: Record<string, Pose> = {
  /** q6a 맞다 → 작은 방, 적은 월급. 그래도 아침이 기다려졌다 */
  cheer: {
    frames: [
      { ...SIT, rot: 12, A: [20, 56], B: [14, 58], fx: "chair workbench moon" },
      { ...LIE, fx: "bed z moon" },
      { A: [10, 4], B: [-6, 56], fx: "window sunrise" },
    ],
  },
  /** q6a 아니다 → 안정적인 회사에 들어갔다. 좋아하는 일은 주말에 하기로 했다 */
  badge: {
    frames: [
      {
        at: [-30, 0],
        to: [-4, 0],
        legs: "walk",
        A: [14, 50],
        B: [-12, 52],
        fx: "office",
      },
      { ...SIT, A: [20, 58], fx: "chair desk monitor" },
      { A: [22, 30], B: [10, 50], head: "rotate(4 0 22)", fx: "easel sun" },
    ],
  },
};

export default scenes;
