import { SIT, type Pose } from "./kit";

/** 오른쪽 위로 기운 빗금(그늘)을 사각형 안에 채운다. */
const hatch = (x: number, y: number, w: number, h: number, gap = 2.2) => {
  let d = "";
  for (let s = gap; s < w + h; s += gap) {
    const x0 = x + Math.max(0, s - h);
    const y0 = y + Math.min(s, h);
    const x1 = x + Math.min(s, w);
    const y1 = y + Math.max(0, s - w);
    d += ` M${x0.toFixed(1)} ${y0.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d;
};

/** 벽시계(가운데 cx, cy, 반지름 7): 시침 각도(12시 = 0도) */
const clock = (cx: number, cy: number, hourDeg: number) => {
  const r = (hourDeg * Math.PI) / 180;
  const hx = (cx + 4 * Math.sin(r)).toFixed(1);
  const hy = (cy - 4 * Math.cos(r)).toFixed(1);
  return (
    `M${cx + 7} ${cy} a7 7 0 1 0 -14 0 a7 7 0 1 0 14 0 M${cx + 7.6} ${cy} a7.6 7.6 0 0 1 -3 6` +
    ` M${cx} ${cy - 6} v1.4 M${cx} ${cy + 6} v-1.4 M${cx - 6} ${cy} h1.4 M${cx + 6} ${cy} h-1.4` +
    ` M${cx} ${cy} v-5.4 M${cx} ${cy} L${hx} ${hy}`
  );
};

/* 밤 창문: 달 + 불 켜진 건물 몇 채(빗금 어둠) */
const NIGHTWIN =
  "M-70 14 h30 v34 h-30z M-55 14 v34 M-70.6 48.6 h31" +
  hatch(-70, 14, 15, 34, 2.4) +
  " M-50 20 a3.4 3.4 0 1 0 3.4 4.4 a2.8 2.8 0 1 1 -3.4 -4.4z M-54 48 v-12 h6 v12 M-46 48 v-18 h5 v18 M-52 40 h2 M-44 34 h1.4";
const person = (x: number, y: number) =>
  ` M${x} ${y} a4.6 5 0 1 0 0.1 0 M${x - 4.4} ${y - 1} q0 -5 5 -5 q4.4 0.4 4.4 4 q-2.4 -1.6 -5 -0.6 q-2 1 -4.4 1.6` +
  ` M${x + 4} ${y + 1} l1.6 1.4 l-1.4 0.4 M${x - 1} ${y + 5} v2 M${x - 8} ${y + 14} q0 -7 7 -7 q6 0 7 6` +
  ` M${x + 6} ${y + 14} l6 -4 M${x + 10} ${y - 2} l3 -1 v12 l-3 1z M${x + 11.4} ${y + 10} v4`;
/* 뒤쪽 칸막이 너머 야근 중인 동료 둘(옆얼굴 · 어깨 · 모니터) */
const TEAM =
  "M-74 80 h42 M-74 82.4 h42 M-32 80 v47 M-31.4 80 v47" +
  hatch(-74, 83, 42, 6, 2.6) +
  person(-66, 66) +
  person(-46, 64);

const scenes: Record<string, Pose> = {
  /** q6b 맞다 → 팀 사람들과 늦은 김밥을 나눠 먹으며 일을 마쳤다: 밤 10시 다 같이 야근 → 김밥 한 줄을 나눠 집음 → 먹으며 마무리(화면에 완료 표시) */
  overtime: {
    frames: [
      {
        ...SIT,
        rot: 6,
        A: [22, 58],
        B: [16, 60],
        fx: "nightwin team clock10 chair chair2 desk monitor deskshade nohand",
        ex: { f: { ...SIT, rot: 6, A: [18, 58], B: [14, 60] } },
      },
      {
        ...SIT,
        A: [30, 54],
        head: "rotate(8 0 22)",
        fx: "nightwin team clock10 chair chair2 desk deskshade foil roll",
        ex: { f: { ...SIT, A: [24, 56] } },
      },
      {
        ...SIT,
        rot: -4,
        A: [8, 21],
        B: [12, 56],
        head: "rotate(-4 0 22)",
        fx: "nightwin team clock11 chair chair2 desk deskshade monitordone foilhalf roll munch",
        ex: { f: { ...SIT, A: [8, 21] } },
      },
    ],
    extra: "coworker",
    props: {
      line: {
        nightwin: NIGHTWIN,
        team: TEAM,
        clock10: clock(-14, 8, 300),
        clock11: clock(-14, 8, 330),
        deskshade: hatch(16, 90, 30, 4, 1.8) + " M48.6 90 V127",
        /* 은박지 위 김밥 한 줄(썬 단면 동그라미 + 김 무늬) */
        foil:
          "M20 88 l3 -3 h22 l3 3 M23 85 h22" +
          " M25 85 a2.4 2.4 0 1 1 0.1 0 M30.4 85 a2.4 2.4 0 1 1 0.1 0 M35.8 85 a2.4 2.4 0 1 1 0.1 0 M41.2 85 a2.4 2.4 0 1 1 0.1 0" +
          " M25 83.4 h0.6 M30.4 83.4 h0.6 M35.8 83.4 h0.6 M41.2 83.4 h0.6",
        foilhalf:
          "M20 88 l3 -3 h22 l3 3 M23 85 h22 M38 85 a2.4 2.4 0 1 1 0.1 0 M38 83.4 h0.6 M30 86 l1 -1 M33 86.4 h1",
        /* 꺼 둔 모니터 대신 완료 표시 화면 */
        monitordone:
          "M24 62 h22 v16 h-22z M35 78 v6 M29 86 h12 M24.6 78.6 h22 M30 70 l3 3 l6 -6",
      },
      hand: { nohand: "M0 0" },
      body: {
        munch: "M12 16 l2 -1 M12.4 19.4 l2.4 0.4 M11 12.6 l1.4 -1.4",
      },
    },
  },
  /** q6b 아니다 → '오늘은 여기까지 할게요' 하고 6시에 나왔다: 6시 시계 확인 → 가방 메고 꾸벅 인사 → 해 질 녘 문 밖으로 */
  leave: {
    frames: [
      {
        ...SIT,
        A: [20, 58],
        B: [14, 60],
        head: "rotate(-18 0 22)",
        fx: "daywin clock6big chair chair2 desk monitor deskshade",
        ex: { f: { ...SIT, rot: 6, A: [18, 58], B: [14, 60] } },
      },
      {
        rot: 18,
        A: [14, 56],
        B: [-8, 50],
        head: "rotate(8 0 22)",
        fx: "daywin clock6big chair chair2 desk deskshade bye bag",
        ex: { f: { ...SIT, A: [16, 40] } },
      },
      {
        at: [6, 0],
        to: [34, 0],
        legs: "walk",
        A: [16, 54],
        B: [-14, 52],
        fx: "exitdoor dusk bag",
        ex: { hide: true },
      },
    ],
    extra: "coworker",
    props: {
      line: {
        /* 아직 환한 창(노을빛 사선) */
        daywin:
          "M-70 14 h30 v34 h-30z M-55 14 v34 M-70.6 48.6 h31 M-66 44 a6 6 0 0 1 12 0 M-60 34 v-2 M-68 38 l-1.4 -1.4 M-52 38 l1.4 -1.4" +
          " M-40 30 L-20 70 M-40 40 L-16 80",
        clock6big: clock(-14, 8, 180),
        deskshade: hatch(16, 90, 30, 4, 1.8) + " M48.6 90 V127",
        /* 꾸벅 인사 말풍선: 손 흔드는 표시 */
        bye:
          "M2 -14 q0 -8 10 -8 h6 q10 0 10 8 q0 8 -10 8 h-6 l-4 5 l1 -5 q-7 -1 -7 -8z" +
          " M9 -12 q0 -4 3 -4 M13 -10 v-6 M15.4 -10 v-6.6 M17.8 -10 v-6 M20 -10 v-4.6 M9 -12 q2 6 7 6 q4 0 4 -4",
        /* 열린 문(바깥 노을 + 문 위 시계 6시) */
        exitdoor:
          "M44 26 h24 v101 M44 26 V127 M44.6 26 V127 M44 26 l-12 7 v94 l12 -3 M35 76 h2" +
          hatch(32, 34, 12, 92, 3) +
          " M50 6 h12 v8 h-12z M56 10 v-3 M56 10 v3",
        dusk: "M46 92 a10 10 0 0 1 20 0 M46 96 h20 M50 100 h12 M56 78 v-4 M48 84 l-2 -2 M64 84 l2 -2",
      },
      hand: {
        /* 손에 든 가방 */
        bag: "M-6 0 h12 v10 h-12z M-3 0 q3 -5 6 0 M-6 3 h12 M-5.4 10.6 h12",
      },
    },
  },
};

export default scenes;
