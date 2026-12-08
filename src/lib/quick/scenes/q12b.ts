import { SIT, LIE_FLOOR, DESK, type Pose } from "./kit";

/** q12b 장면 컷(맞다 · 아니다). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q12b-yes */
const scenes: Record<string, Pose> = {
  /** q12b 맞다 → 계획 없는 계절을 보냈다. 그사이 길이 저절로 보였다 */
  relax: {
    frames: [
      { ...LIE_FLOOR, fx: "grass sun" },
      {
        at: [-30, 0],
        to: [-2, 0],
        legs: "walk",
        A: [16, 50],
        B: [-12, 52],
        fx: "grass leaves",
      },
      { A: [22, 30], head: "rotate(-6 0 22)", fx: "grass signpost" },
    ],
  },
  /** q12b 아니다 → 다음 날부터 이력서를 고쳤다. 길은 내가 다시 내면 된다 */
  resume: {
    frames: [
      DESK("resume pen", 18),
      {
        at: [-24, 0],
        to: [10, 0],
        legs: "walk",
        A: [22, 40],
        fx: "mailbox formhand",
      },
      { ...SIT, A: [18, 56], fx: "chair chair2 table formhand", ex: {} },
    ],
    extra: "interviewer",
  },
};

export default scenes;
