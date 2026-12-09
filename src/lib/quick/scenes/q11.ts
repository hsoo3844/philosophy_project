import { SIT, type Pose } from "./kit";

/** q11 장면 컷(오른쪽 · 왼쪽). 이 파일만 고친다: 형식은 docs/content/quick-scenes.md, 미리보기는 /test/quick/?scene=q11-right(또는 -yes) · q11-left(-no) */

/* 그림 도우미(이 파일 안에서만): 빗금 그늘 · 두 겹 바깥선 */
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

/** 수군거림: 상대 입가에서 나오는 말풍선, 속에 '나'(작은 얼굴)와 꼬불 낙서. */
const GOSSIP =
  "M42 0 Q42 -10 56 -10 Q70 -10 70 0 Q70 10 56 10 L48 20 L50 10 Q42 9 42 0 Z" +
  " M49 -3 a2.4 2.4 0 1 0 0.1 0 M46 4 q3 -3.4 6 0 M55 -2 l2 -2 l2 2 l2 -2 l2 2 l2 -2 M55 3 l2 -2 l2 2 l2 -2 l2 2";
/** 귀 기울임 표시(손 대 귀 앞). */
const EARLINES = "M8 12 q2 -2 4 0 M9 9 q3 -3 6 0";
/** 기대 생각 풍선: 큰 하트(점선) → 작은 하트, 아래 화살표. */
const EXPECT =
  "M14 -6 Q14 -20 32 -20 Q50 -20 50 -6 Q50 6 32 6 Q14 6 14 -6 Z M12 10 a1.6 1.6 0 1 0 0.1 0 M9 15 a1 1 0 1 0 0.1 0" +
  " M24 -14 q-4 -4 -7 -1 q-2 3 7 10 q9 -7 7 -10 q-3 -3 -7 1" +
  " M41 -10 q-2 -2 -3.4 -0.5 q-1 1.6 3.4 5 q4.4 -3.4 3.4 -5 q-1.4 -1.5 -3.4 0.5" +
  " M33 -9 h3 M34.4 -10.6 l1.6 1.6 l-1.6 1.6";
/** 어깨 으쓱 표시. */
const SHRUG = "M-12 26 l-3 -3 M14 26 l3 -3 M-13 30 h-3 M15 30 h3";
/** 공원 벤치(등받이 · 다리 · 그늘) · 나무 · 찻잔. */
const PARK =
  " M-24 104 H24 M-24 106 H24 M-22 106 V127 M22 106 V127 M-24 104 L-28 78 M-26 92 H-14 M-27 86 H-14" +
  hatch(-22, 108, 44, 3, 1.6) +
  " M50 127 V60 M54 127 V62 M50 80 l-6 -6 M54 74 l6 -6" +
  " M52 62 q-20 0 -18 -16 q-2 -16 14 -18 q6 -12 18 -4 q14 0 10 16 q6 14 -10 20 q-6 4 -14 2 Z" +
  hatch(60, 40, 8, 18, 1.8) +
  " M38 50 l3 -1 M44 34 l3 -1 M56 30 l3 -1 M50 48 l3 -1";
/** 숨 내쉼 · 홀가분(몸 효과). */
const EASE =
  "M12 20 q5 -1 8 1 q4 2 8 0 M13 24 q5 -1 9 1 M-2 -2 q2 -3 4 0 M3 -4 q2 -3 4 0";

/** 문(닫힘): 문틀 두 겹 · 손잡이 · 문패 · 노크 자국. */
const DOOR_SHUT =
  box(22, 26, 26, 101) +
  " M25 30 h20 v40 h-20z M25 76 h20 v46 h-20z M42 78 a1.4 1.4 0 1 0 0.1 0" +
  " M29 16 h12 v6 h-12z M32 19 h6" +
  hatch(44, 26, 4, 101, 1.8);
const KNOCK = "M14 6 l3 -3 M19 12 l4 -1 M18 0 l1 -4";
/** 문(열림): 문틀 · 바깥으로 열린 문짝(그늘). */
const DOOR_OPEN =
  box(22, 26, 26, 101) +
  " M48 26 L62 32 V127 L48 127 M60 70 a1.4 1.4 0 1 0 0.1 0" +
  hatch(48, 30, 13, 96, 2.2) +
  " M29 16 h12 v6 h-12z M32 19 h6";
/** 어색함: 땀 한 방울 · 머리 긁기 선. */
const AWK = "M-6 6 q-1.6 3 0 4.4 q1.6 -1.4 0 -4.4z M-12 4 l-3 -2 M-12 9 l-3 0";
/** 꼬인 줄 → 풀린 줄(오해가 풀림), 둘 사이 머리 위. */
const UNTANGLE =
  "M-2 -6 q3 -6 6 0 q3 6 6 0 q-4 -6 -2 2 q4 4 6 -4 q2 -4 6 0 M20 -6 h4 M22.6 -7.6 l1.6 1.6 l-1.6 1.6" +
  " M28 -6 H48 M44 -12 l1.6 1.6 l3 -3.6";

const scenes: Record<string, Pose> = {
  /** q11 왼쪽 → 사람에게 거는 기대가 조금 줄었고, 마음은 조금 편해졌다 */
  ears: {
    frames: [
      // 1 등 돌린 사람이 '나'를 두고 수군거림, 귀에 손을 대고 들음
      {
        at: [-30, 0],
        A: [3, 15],
        head: "rotate(8 0 22)",
        fx: "earlines gossip2",
        ex: { dx: 4, dir: 1, f: { A: [10, 20], B: [-4, 60] } },
      },
      // 2 어깨 으쓱: 큰 기대(점선 하트)가 작은 하트로
      {
        at: [-22, 0],
        A: [16, 34],
        B: [-12, 34],
        head: "rotate(-8 0 22)",
        fx: "shrug expect",
        ex: { hide: true },
      },
      // 3 벤치에 등 기대고 해 쪽으로 고개 들어 긴 숨, 무릎엔 찻잔(정지 컷)
      {
        ...SIT,
        rot: -12,
        A: [12, 60],
        B: [-14, 56],
        head: "rotate(-16 0 22)",
        fx: "park ease sun cup",
        ex: { hide: true },
      },
    ],
    extra: "listener",
    props: {
      line: { gossip2: GOSSIP, expect: EXPECT, park: PARK },
      body: { earlines: EARLINES, shrug: SHRUG, ease: EASE },
    },
  },
  /** q11 오른쪽 → 직접 찾아가 물었다. 어색했지만 오해 하나가 풀렸다 */
  give: {
    frames: [
      // 1 그 사람 집 문을 두드림
      {
        at: [2, 0],
        A: [17, 32],
        B: [-4, 60],
        fx: "doorshut knock",
        ex: { hide: true },
      },
      // 2 문이 열리고 마주 봄: 머리 긁으며 어색하게 묻기
      {
        at: [-6, 0],
        A: [-6, 10],
        B: [-4, 60],
        head: "rotate(6 0 22)",
        fx: "dooropen2 question awk",
        ex: { f: { A: [6, 60], B: [-4, 60] } },
      },
      // 3 악수: 꼬인 줄이 풀림(정지 컷)
      {
        at: [-6, 0],
        A: [22, 48],
        B: [-4, 60],
        fx: "dooropen2 untangle",
        ex: { f: { A: [21, 48], B: [-4, 60] } },
      },
    ],
    extra: "listener",
    props: {
      line: {
        doorshut: DOOR_SHUT,
        dooropen2: DOOR_OPEN,
        untangle: UNTANGLE,
      },
      body: { knock: KNOCK, awk: AWK },
    },
  },
};

export default scenes;
