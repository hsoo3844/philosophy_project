import { CROUCH, type Pose } from "./kit";

/** q2 장면 컷(맞다 · 아니다). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q2-yes */
const scenes: Record<string, Pose> = {
  /** q2 맞다 → 개미 줄을 따라가다 보니 해가 졌다 */
  crouch: {
    frames: [
      {
        at: [-38, 0],
        ...CROUCH,
        rot: 24,
        A: [18, 58],
        B: [10, 60],
        head: "rotate(18 0 22)",
        fx: "anttrail sun",
      },
      {
        at: [-38, 0],
        to: [-4, 0],
        ...CROUCH,
        rot: 30,
        A: [20, 62],
        B: [12, 60],
        head: "rotate(22 0 22)",
        fx: "anttrail",
      },
      {
        at: [6, 0],
        ...CROUCH,
        rot: 16,
        A: [18, 58],
        B: [10, 60],
        head: "rotate(-8 0 22)",
        fx: "anttrail sunset",
      },
    ],
  },
  /** q2 아니다 → 동네 아이들을 모아 해 질 때까지 술래잡기 */
  call: {
    frames: [
      { A: [12, 0], fx: "call sun", ex: { dx: 20, f: { A: [12, 4] } } },
      {
        at: [-24, 0],
        to: [6, 0],
        legs: "run",
        rot: 8,
        A: [18, 40],
        B: [-14, 48],
        fx: "speed",
        ex: {
          dir: 1,
          dx: 10,
          to: 34,
          f: { legs: "run", A: [12, 40], B: [-12, 48] },
        },
      },
      {
        at: [8, 0],
        legs: "run",
        rot: 10,
        A: [26, 40],
        B: [-12, 48],
        fx: "sunset",
        ex: { dir: 1, dx: 22, f: { legs: "run", A: [12, 40], B: [-12, 48] } },
      },
    ],
    extra: "kid",
  },
};

export default scenes;
