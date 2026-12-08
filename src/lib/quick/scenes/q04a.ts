import type { Pose } from "./kit";

/** q4a 장면 컷(맞다 · 아니다). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q4a-yes */
const scenes: Record<string, Pose> = {
  /** q4a 맞다 → 떨리는 목소리로 연설을 마쳤다. 표는 절반쯤 나왔다 */
  raise: {
    frames: [
      { at: [-14, 0], A: [5, 0], fx: "board" },
      { at: [-10, 0], A: [16, 46], B: [12, 48], fx: "podium sound shake" },
      { at: [-14, 0], rot: 26, A: [6, 60], B: [0, 60], fx: "votes" },
    ],
  },
  /** q4a 아니다 → 친한 친구를 밀어 주고, 뒤에서 제일 크게 박수를 쳤다(팔은 어깨 위로 안 감) */
  push: {
    frames: [
      {
        rot: 10,
        legs: "walk",
        A: [21, 44],
        B: [19, 46],
        fx: "push",
        ex: { dir: 1, dx: -4, f: { legs: "walk" } },
      },
      {
        at: [-6, 0],
        A: [13, 42],
        B: [11, 43],
        fx: "clapsmall podium2",
        ex: { dir: 1, dx: 22, f: { A: [14, 30] } },
      },
      {
        at: [-6, 0],
        A: [12, 40],
        B: [10, 41],
        fx: "clapbig podium2",
        ex: { dir: 1, dx: 22, f: { A: [8, 2], B: [2, 4] } },
      },
    ],
    extra: "friend",
  },
};

export default scenes;
