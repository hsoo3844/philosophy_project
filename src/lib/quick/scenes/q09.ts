import { SIT, HIDE, type Pose } from "./kit";

/** q9 장면 컷(맞다 · 아니다). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q9-yes */
const scenes: Record<string, Pose> = {
  /** q9 맞다 → 잘 지내라고 웃으며 말했다. 빈자리로 바람이 들었다 */
  bye: {
    frames: [
      { A: [3, 63], fx: "bubble", ex: { dx: -8, dir: -1, f: {} } },
      { A: [16, 14], ex: { dx: -4, to: 22, dir: 1, f: { legs: "walk" } } },
      {
        A: [3, 63],
        head: "rotate(10 0 22)",
        fx: "wind leaves",
        ex: { hide: true },
        mate: HIDE,
      },
    ],
    extra: "leaver",
  },
  /** q9 아니다 → 밤새 이야기했다. 서툴러도 다시 맞춰 가기로 했다 */
  grab: {
    frames: [
      {
        ...SIT,
        A: [18, 58],
        fx: "chair chair2 table cups moon",
        ex: { f: { ...SIT, A: [18, 58] } },
      },
      {
        ...SIT,
        A: [22, 50],
        fx: "chair chair2 table cups moon talk",
        ex: { f: { ...SIT, A: [22, 50] } },
      },
      {
        ...SIT,
        A: [28, 50],
        fx: "chair chair2 table cups sunrise heart",
        ex: { f: { ...SIT, A: [28, 50] } },
      },
    ],
    extra: "coworker",
  },
};

export default scenes;
