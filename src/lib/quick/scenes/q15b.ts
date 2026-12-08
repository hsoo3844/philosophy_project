import { SIT, type Pose } from "./kit";

/** q15b 장면 컷(맞다 · 아니다). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q15b-yes */
const scenes: Record<string, Pose> = {
  /** q15b 맞다 → 끝이 있다는 걸 받아들이자, 오늘이 조금 더 선명해졌다 */
  sky: {
    frames: [
      { ...SIT, head: "rotate(-20 0 22)", fx: "bench sunsetR" },
      { ...SIT, head: "rotate(-6 0 22)", fx: "bench sunsetR breath" },
      {
        at: [6, 0],
        dy: 20,
        legs: "bend",
        rot: 26,
        A: [18, 58],
        head: "rotate(20 0 22)",
        fx: "flower sparkle sunsetR",
      },
    ],
  },
  /** q15b 아니다 → 무서운 마음을 숨기지 않고, 곁에 있는 사람 손을 꼭 잡았다(짝이 없으면 곁의 사람이 나온다) */
  holdtight: {
    frames: [
      { A: [3, 63], head: "rotate(14 0 22)", fx: "shake" },
      { A: [16, 46], head: "rotate(-10 0 22)", fx: "shake" },
      { rot: 6, A: [18, 46], fx: "heart" },
    ],
    mates: "toward",
    extra: "partner",
  },
};

export default scenes;
