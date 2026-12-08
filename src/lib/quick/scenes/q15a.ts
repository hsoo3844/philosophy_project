import { SIT, type Pose } from "./kit";

/** q15a 장면 컷(맞다 · 아니다). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q15a-yes */
const scenes: Record<string, Pose> = {
  /** q15a 맞다 → 아침마다 차 한 잔을 우리며 창밖을 오래 보았다 */
  sip: {
    frames: [
      {
        A: [20, 46],
        head: "rotate(10 0 22)",
        fx: "table kettle window2 sunrise",
      },
      { ...SIT, A: [8, 21], fx: "chair table window2 cup steam" },
      {
        ...SIT,
        A: [12, 44],
        head: "rotate(-10 0 22)",
        fx: "chair table window2 cup birds",
      },
    ],
  },
  /** q15a 아니다 → 동네 도서관 봉사를 시작했다. 내 이름을 불러 주는 사람이 늘었다 */
  greet: {
    frames: [
      { at: [10, 0], A: [16, 8], head: "rotate(-8 0 22)", fx: "shelfR book" },
      {
        A: [20, 46],
        head: "rotate(12 0 22)",
        fx: "book",
        ex: { kind: "kid", dx: 4, f: { A: [14, 40] } },
      },
      { A: [18, 18], fx: "namecall", ex: { kind: "crowd" } },
    ],
  },
};

export default scenes;
