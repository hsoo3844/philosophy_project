import { LIE, type Pose } from "./kit";

/** q10 장면 컷(맞다 · 아니다). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q10-yes */
const scenes: Record<string, Pose> = {
  /** q10 맞다 → 이불 속에서 영화 한 편. 완벽한 토요일이었다 */
  curl: {
    frames: [
      { A: [12, 22], head: "rotate(8 0 22)", fx: "phone cancel" },
      { ...LIE, fx: "bed tv glow" },
      { ...LIE, fx: "bed tv glow heart" },
    ],
  },
  /** q10 아니다 → 다른 친구에게 연락해 기어이 만났다 */
  meet: {
    frames: [
      { A: [6, 16], head: "rotate(-4 0 22)", fx: "phoneear sound" },
      {
        at: [-30, 0],
        to: [-2, 0],
        legs: "run",
        rot: 8,
        A: [18, 40],
        B: [-14, 48],
        fx: "speed",
      },
      { A: [8, 21], fx: "cafe heart cup", ex: { dx: 8, f: { A: [8, 21] } } },
    ],
    extra: "friend",
  },
};

export default scenes;
