import type { Pose } from "./kit";

/** q11 장면 컷(맞다 · 아니다). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q11-yes */
const scenes: Record<string, Pose> = {
  /** q11 맞다 → 사람에게 거는 기대가 조금 줄었고, 마음은 조금 편해졌다 */
  ears: {
    frames: [
      { A: [3, 63], head: "rotate(6 0 22)", fx: "gossip" },
      { A: [6, 12], B: [-2, 13], head: "rotate(-6 0 22)", fx: "gossip notes" },
      {
        at: [-10, 0],
        to: [-30, 0],
        legs: "walk",
        A: [3, 63],
        head: "rotate(-8 0 22)",
        fx: "notes sun",
        ex: { hide: true },
      },
    ],
    extra: "listener",
  },
  /** q11 아니다 → 직접 찾아가 물었다. 어색했지만 오해 하나가 풀렸다 */
  give: {
    frames: [
      { at: [-34, 0], to: [-8, 0], legs: "walk", A: [14, 50], B: [-12, 52] },
      { at: [-8, 0], A: [14, 30], fx: "question answer" },
      { at: [-8, 0], A: [22, 46], fx: "heart", ex: { f: { A: [20, 46] } } },
    ],
    extra: "listener",
  },
};

export default scenes;
