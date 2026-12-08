import { SIT, type Pose } from "./kit";

/** q6b 장면 컷(맞다 · 아니다). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q6b-yes */
const scenes: Record<string, Pose> = {
  /** q6b 맞다 → 팀 사람들과 늦은 김밥을 나눠 먹으며 일을 마쳤다 */
  overtime: {
    frames: [
      { ...SIT, A: [20, 58], fx: "chair desk monitor moon" },
      {
        ...SIT,
        A: [30, 48],
        head: "rotate(4 0 22)",
        fx: "chair chair2 desk gimbapbox moon",
        ex: { f: { ...SIT, A: [18, 52] } },
      },
      {
        ...SIT,
        A: [8, 21],
        fx: "chair chair2 desk gimbapbox moon roll heart",
        ex: { f: { ...SIT, A: [8, 21] } },
      },
    ],
    extra: "coworker",
  },
  /** q6b 아니다 → '오늘은 여기까지 할게요' 하고 6시에 나왔다 */
  leave: {
    frames: [
      {
        ...SIT,
        A: [20, 58],
        head: "rotate(-14 0 22)",
        fx: "chair desk clock6",
      },
      { A: [16, 14], fx: "chair desk clock6 bubble" },
      {
        at: [4, 0],
        to: [30, 0],
        legs: "walk",
        A: [20, 50],
        B: [-14, 52],
        fx: "dooropen sunset",
      },
    ],
  },
};

export default scenes;
