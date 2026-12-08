import { SIT, type Pose } from "./kit";

/** q12a 장면 컷(맞다 · 아니다). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q12a-yes */
const scenes: Record<string, Pose> = {
  /** q12a 맞다 → 병원 복도 의자가 한동안 내 사무실이 됐다 */
  besides: {
    frames: [
      {
        ...SIT,
        A: [22, 56],
        B: [12, 58],
        head: "rotate(12 0 22)",
        fx: "chair bed2",
      },
      {
        ...SIT,
        A: [14, 56],
        B: [10, 58],
        head: "rotate(16 0 22)",
        fx: "chair corridor laptop",
      },
      {
        ...SIT,
        A: [10, 56],
        head: "rotate(28 0 22)",
        fx: "chair corridor laptop moon zz",
      },
    ],
  },
  /** q12a 아니다 → 할 수 있는 만큼만 돕고 내 일상도 지켰다 */
  exercise: {
    frames: [
      { A: [20, 50], fx: "bed2 basket" },
      { dy: 12, legs: "bend", rot: 40, A: [24, 60], B: [20, 62], fx: "mat" },
      { A: [6, 0], B: [2, 0], fx: "mat sun" },
    ],
  },
};

export default scenes;
