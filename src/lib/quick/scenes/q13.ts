import { GROUND, LIE_FLOOR, DESK, type Pose } from "./kit";

/** q13 장면 컷(맞다 · 아니다). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q13-yes */
const scenes: Record<string, Pose> = {
  /** q13 맞다 → 울다 지쳐 잠들었다. 그래도 아침은 왔다 */
  wipe: {
    frames: [
      {
        ...GROUND,
        rot: 10,
        A: [8, 15],
        head: "rotate(14 0 22)",
        fx: "tears moon",
      },
      { ...LIE_FLOOR, fx: "zfloor moon" },
      {
        ...GROUND,
        A: [3, 56],
        head: "rotate(-12 0 22)",
        fx: "window rays sunrise",
      },
    ],
  },
  /** q13 아니다 → 할 수 있는 일부터 하나씩 적었다. 짧은 목록이 시작이 됐다 */
  list: {
    frames: [
      DESK("memo pen", 18),
      { at: [-6, 0], A: [22, 46], fx: "plant can" },
      { ...DESK("memo check"), A: [21, 56] },
    ],
  },
};

export default scenes;
