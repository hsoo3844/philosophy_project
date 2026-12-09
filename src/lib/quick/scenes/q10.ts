import { LIE, SIT, type Pose } from "./kit";

/** q10 장면 컷(오른쪽 · 왼쪽). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q10-right(또는 -yes) · q10-left(-no) */

/* 그림 도우미(이 파일 안에서만): 빗금 그늘 · 두 겹 바깥선 · 손 기준으로 옮기기 */
const n = (v: number) => +v.toFixed(1);
/** 사각형 안 45° 빗금(연필 그늘). */
const hatch = (x: number, y: number, w: number, h: number, g = 2) => {
  let d = "";
  for (let s = g; s < w + h; s += g) {
    const u0 = Math.max(0, s - h);
    const u1 = Math.min(s, w);
    d += ` M${n(x + u0)} ${n(y + s - u0)} L${n(x + u1)} ${n(y + s - u1)}`;
  }
  return d;
};
/** 두 겹 바깥선 사각형(굵은 선 느낌). */
const box = (x: number, y: number, w: number, h: number) =>
  ` M${x} ${y} h${w} v${h} h${-w}z M${n(x - 0.5)} ${n(y - 0.5)} h${n(w + 1)} v${n(h + 1)} h${n(-w - 1)}z`;
/** 절대 좌표(M L Q Z만)를 손 자리 기준으로 옮김. */
const rel = (d: string, hx: number, hy: number) => {
  let i = 0;
  return d.replace(/-?\d+(\.\d+)?/g, (m) =>
    String(n(Number(m) - (i++ % 2 === 0 ? hx : hy))),
  );
};

/** 벽 달력: 토요일 칸에 겹 동그라미. */
const CAL =
  box(-66, 22, 26, 30) +
  " M-66 29 H-40 M-62 22 V18 M-44 22 V18" +
  " M-66 34.5 H-40 M-66 40 H-40 M-66 45.5 H-40" +
  " M-62.3 29 V52 M-58.6 29 V52 M-54.9 29 V52 M-51.2 29 V52 M-47.5 29 V52 M-43.8 29 V52" +
  " M-42 33.4 a3.8 3.8 0 1 0 0.1 0 M-42.3 34 a3.2 3.2 0 1 0 0.1 0" +
  hatch(-66, 22, 26, 7, 1.6);

/** 벽걸이 TV: 화면 속 영화(산 · 해 · 작은 사람), 두 겹 테두리, 아래 그늘. */
const TV =
  box(38, 34, 34, 24) +
  " M41 37 h28 v18 h-28z" +
  " M41 51 L48 44 L52 48 L58 41 L69 51" +
  " M62 42 a2 2 0 1 0 0.1 0" +
  " M51 55 v-3 M50 53 h2 M51 51 a0.8 0.8 0 1 0 0.1 0" +
  " M55 58 v4 M49 62 h12" +
  hatch(38, 58.5, 34, 1.6, 1.4);
/** 화면 불빛: 이불 쪽으로 퍼지는 빛줄기. */
const GLOW =
  " M40 50 L4 80 M40 54 L10 86 M40 46 L-6 76" +
  " M34 53 l-2 1.6 M28 58 l-2 1.6 M22 63 l-2 1.6 M16 68 l-2 1.6";
/** 커튼 친 창(낮이지만 어둑하게). */
const CURTAIN =
  box(-70, 6, 30, 38) +
  " M-70 6 Q-62 26 -70 44 M-40 6 Q-48 26 -40 44 M-73 3 H-37" +
  hatch(-70, 6, 7, 38, 1.8) +
  hatch(-47, 6, 7, 38, 1.8);
/** 이불 위 팝콘 그릇. */
const POPCORN_BED =
  "M-26 84 L-14 84 L-16 78 L-24 78 Z M-24 78 q1.4 -3 2.8 0 q1.4 -3.4 2.8 0 q1.4 -3 2.8 0 M-21 78 L-20.6 84 M-18 78 L-18.4 84";

/** 앉아서 이불을 머리까지 뒤집어쓰고 팝콘 그릇을 무릎에(윗몸 좌표 → 손 기준). */
const WRAP_HAND: [number, number] = [12, 58];
const WRAP = rel(
  "M2 7 Q-4 0 -11 4 Q-18 10 -17 22 Q-23 30 -21 42 Q-25 54 -21 64 Q-23 76 -14 81 L-1 81 Q-4 62 3 48 Q7 40 6 34 Q3 31 1.6 27 Q0.4 16 2 7 Z" +
    " M0.8 9 Q-0.6 17 0.6 26 M-16 24 Q-12 26 -8 24 M-20 44 Q-14 46 -8 43 M-20 64 Q-14 66 -8 62 M-6 34 Q-3 54 -6 78 M2 50 Q-1 62 0 78" +
    hatch(-17, 28, 5, 48, 1.8) +
    " M6 58 L22 58 L19 67 L9 67 Z M6 58 Q6 53 9.5 54 Q10.5 50.6 13.5 52.4 Q15.5 49.6 18 52.6 Q21.6 51.6 22 55 Q23 57 22 58 M10 55.4 Q11.4 54 12.6 55.4 M16 54.6 Q17.4 53.2 18.6 54.6 M11 58 L11.6 67 M16 58 L15.6 67",
  ...WRAP_HAND,
);

/** 카페: 차양 · 창(빗금 그늘) · 화분. */
const CAFE =
  " M-74 16 H70 M-74 18 H70" +
  Array.from({ length: 18 }, (_, i) => ` M${-74 + i * 8} 18 l4 7 l4 -7`).join(
    "",
  ) +
  box(-34, 34, 40, 34) +
  " M-14 34 V68" +
  hatch(-34, 34, 8, 34, 2.2) +
  " M-66 127 V108 h10 V127 M-61 108 V98 M-61 102 q-5 -2 -6 -6 q5 0 6 6 M-61 100 q4 -5 8 -5 q-1 5 -8 5";
/** 탁자 위 잔 둘(김 오름). */
const CUPS2 =
  " M22 88 V81 H28 V88 M28 83 q2.4 0 2 2.4 M44 88 V81 H38 V88 M38 83 q-2.4 0 -2 2.4" +
  " M25 78 q-1 -2 0 -4 M41 78 q1 -2 0 -4 M14 89.5 H52";
/** 연락처 말풍선: 첫 친구 × · 다음 친구 ✓. */
const CONTACTS =
  "M14 -12 Q14 -20 24 -20 L46 -20 Q56 -20 56 -12 Q56 -4 46 -4 L26 -4 L20 1 L21 -4 Q14 -5 14 -12 Z" +
  " M24 -15 a2.4 2.4 0 1 0 0.1 0 M20 -7 q4 -4 8 0 M20 -16 l8 9 M28 -16 l-8 9" +
  " M42 -15 a2.4 2.4 0 1 0 0.1 0 M38 -7 q4 -4 8 0 M48 -12 l1.6 1.6 l3 -3.6";
/** 길: 보도 턱 · 가로등. */
const STREET =
  " M-80 122 H80 M-60 122 v5 M-20 122 v5 M20 122 v5 M60 122 v5" +
  " M58 127 V30 M59 127 V30 M58 30 q0 -6 8 -6 M62 24 h8 l-2 4 h-4z M55 127 h7";

const scenes: Record<string, Pose> = {
  /** q10 왼쪽 → 이불 속에서 영화 한 편. 완벽한 토요일이었다 */
  curl: {
    frames: [
      // 1 토요일 달력 앞, 취소 문자를 읽고 반색
      {
        at: [-4, 0],
        A: [15, 28],
        B: [-4, 60],
        head: "rotate(14 0 22)",
        fx: "phone cancel calsat laugh",
      },
      // 2 이불 속으로 쏙: 커튼 친 방, TV 불빛이 이불 위로
      {
        ...LIE,
        head: "rotate(22 0 22)",
        fx: "bed curtain tv2 glow2 popbed",
      },
      // 3 이불을 머리까지 뒤집어쓰고 팝콘 안고 영화(정지 컷)
      {
        at: [-14, 0],
        dy: 25,
        legs: "long",
        A: WRAP_HAND,
        B: [6, 60],
        head: "rotate(4 0 22)",
        fx: "bedup curtain tv2 glow2 heart wrap",
      },
    ],
    props: {
      line: {
        calsat: CAL,
        tv2: TV,
        glow2: GLOW,
        curtain: CURTAIN,
        popbed: POPCORN_BED,
      },
      hand: { wrap: WRAP },
    },
  },
  /** q10 오른쪽 → 다른 친구에게 연락해 기어이 만났다 */
  meet: {
    frames: [
      // 1 같은 달력 앞, 다른 친구에게 전화(연락처 × → ✓)
      {
        at: [-6, 0],
        A: [6, 16],
        B: [-4, 60],
        head: "rotate(-4 0 22)",
        fx: "phoneear call calsat contacts",
      },
      // 2 서둘러 나감
      {
        at: [-44, 0],
        to: [-8, 0],
        legs: "run",
        rot: 10,
        A: [18, 40],
        B: [-14, 48],
        fx: "street speed",
      },
      // 3 카페에서 마주 앉아 웃으며 이야기(정지 컷)
      {
        ...SIT,
        A: [20, 58],
        B: [10, 60],
        fx: "chair chair2 cafe2 cups2 talk",
        ex: { dx: 30, f: { ...SIT, A: [20, 58], B: [10, 60] } },
      },
    ],
    extra: "friend",
    props: {
      line: {
        calsat: CAL,
        contacts: CONTACTS,
        street: STREET,
        cafe2: CAFE,
        cups2: CUPS2,
      },
    },
  },
};

export default scenes;
