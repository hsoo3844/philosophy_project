import { GROUND, type Pose } from "./kit";

/** q1 장면 컷(맞다 · 아니다). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q1-yes */
const scenes: Record<string, Pose> = {
  /** q1 맞다 → 흙 묻은 무릎 그대로, 다시 미끄럼틀 줄에 섰다: 무릎 털기 → 사다리 오르기 → 미끄럼틀 타고 내려오기 */
  standup: {
    frames: [
      {
        at: [-64, 0],
        dy: 12,
        legs: "bend",
        rot: 30,
        A: [6, 64],
        B: [0, 64],
        head: "rotate(10 0 22)",
        fx: "slide dustL",
      },
      {
        at: [-62, 0],
        to: [-46, -33],
        legs: "climb",
        A: [6, 4],
        B: [2, 8],
        fx: "slide",
      },
      {
        at: [-16, -25],
        to: [34, 2],
        whole: true,
        rot: 29,
        dy: 26,
        legs: "long",
        A: [10, 2],
        B: [4, 4],
        fx: "slide whoosh",
      },
    ],
  },
  /** q1 아니다 → 엉엉 울었고, 달려온 친구가 사탕을 반 쪼개 줬다 */
  cry: {
    frames: [
      {
        ...GROUND,
        rot: 12,
        A: [8, 17],
        B: [6, 19],
        head: "rotate(14 0 22)",
        fx: "tears",
      },
      {
        ...GROUND,
        rot: 12,
        A: [8, 18],
        B: [6, 20],
        head: "rotate(16 0 22)",
        fx: "tears",
        ex: { dx: 34, to: 4, f: { legs: "run", A: [14, 40], B: [-12, 50] } },
      },
      {
        ...GROUND,
        A: [16, 40],
        B: [6, 56],
        head: "rotate(-6 0 22)",
        fx: "candy",
        ex: { dx: 2, f: { dy: 10, legs: "bend", rot: 10, A: [18, 52] } },
      },
    ],
    extra: "kid",
  },
};

export default scenes;
