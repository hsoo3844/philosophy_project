/**
 * 넘긴 직후 캐릭터가 그 답을 몸짓으로 보여 주는 장면(사용자 12/8 "질문지·선택한 답과 캐릭터가 매칭되게").
 * 몸짓마다 두 장면(앞 0.5초 · 뒤 0.5초). 좌표는 캐릭터 그림 좌표(어깨 y≈31, 손 기본 y≈64, 머리 y≈16, 아래 80에서 잘림).
 * R/L = 오른손/왼손 자리, dy = 몸을 낮춤(앉기·쪼그리기), rot = 몸 기울기, head = 머리 변환, fx = 몸짓 효과.
 */
export type PoseFrame = {
  R?: [number, number];
  L?: [number, number];
  dy?: number;
  rot?: number;
  head?: string;
  fx?: string;
};

const write = (fx?: string): PoseFrame[] => [
  { R: [5, 50], L: [-6, 52], head: "translate(0 3)" },
  { R: [8, 51], L: [-6, 52], head: "translate(0 3.6)", fx: fx ?? "check" },
];
const eat = (fx = "steam"): PoseFrame[] => [
  { R: [6, 22], L: [-5, 40] },
  { R: [5, 24], L: [-5, 40], head: "translate(0 1)", fx },
];
const call = (fx = "call"): PoseFrame[] => [
  { R: [20, 10], fx },
  { R: [24, 13], fx },
];

export const POSES: Record<string, PoseFrame[]> = {
  /** 넘어졌다가 무릎 털고 일어서기 */
  standup: [
    { dy: 12, R: [8, 74], L: [-8, 74], head: "translate(0 2)" },
    { R: [7, 60], L: [-8, 62], fx: "dust" },
  ],
  /** 주저앉아 눈물 */
  cry: [
    { dy: 7, R: [5, 22], L: [-5, 22], head: "translate(0 2)", fx: "tears" },
    { dy: 7, R: [6, 24], L: [-5, 21], head: "translate(0 3)", fx: "tears" },
  ],
  /** 쪼그려 앉아 땅 들여다보기 */
  crouch: [
    { dy: 6, rot: 4, R: [12, 58], L: [-8, 62], head: "translate(1 4)" },
    {
      dy: 7,
      rot: 5,
      R: [14, 62],
      L: [-8, 62],
      head: "translate(1.4 4.6)",
      fx: "antsup",
    },
  ],
  /** 손 흔들어 부르기 */
  call: call(),
  /** 하품하며 기지개 */
  stretch: [
    { R: [12, 1], L: [-12, 1], head: "translate(0 1)" },
    { R: [15, 3], L: [-15, 3], fx: "z" },
  ],
  /** 책 펴고 고개 숙여 공부(밤) */
  study: [
    { R: [9, 50], L: [-9, 50], head: "translate(0 3.4)", fx: "openbook" },
    { R: [9, 52], L: [-9, 50], head: "translate(0 4.4)", fx: "openbook moon" },
  ],
  /** 손 들고 연설 */
  raise: [{ R: [15, -1] }, { R: [16, 1], L: [-14, 50], fx: "sound" }],
  /** 박수 */
  clap: [
    { R: [5, 6], L: [-5, 6], fx: "clap" },
    { R: [10, 4], L: [-10, 4] },
  ],
  /** 앉아서 책 읽기(햇빛) */
  read: [
    { dy: 10, R: [5, 48], L: [-5, 48], head: "translate(0 3)" },
    { dy: 10, R: [6, 48], L: [-5, 48], head: "translate(0 3.4)", fx: "sun" },
  ],
  /** 옆으로 손 뻗어 말 걸기 */
  reach: [
    { rot: -3, L: [-22, 48], fx: "bubble" },
    { rot: -3, L: [-24, 44], fx: "bubble" },
  ],
  /** 고개 숙여 적기 */
  write: write(),
  /** 어깨 으쓱 */
  shrug: [
    { R: [22, 44], L: [-22, 44], head: "translate(0 1.6)" },
    {
      R: [24, 42],
      L: [-24, 42],
      head: "translate(0 1.6) rotate(-8 0 17)",
      fx: "question",
    },
  ],
  /** 기뻐 팔 들기(아침이 기다려짐) */
  cheer: [{ R: [16, 8] }, { R: [18, 4], fx: "sun" }],
  /** 사원증 들어 보기(회사) */
  badge: [
    { R: [3, 36], L: [-3, 36], head: "translate(0 2)" },
    { R: [4, 37], L: [-4, 37], head: "translate(0 2)", fx: "office" },
  ],
  /** 먹기 */
  eat: eat(),
  /** 시계 보고 손 흔들며 퇴근 */
  leave: [
    { R: [3, 44], L: [-4, 44], head: "translate(0 3)" },
    { R: [20, 10], L: [-15, 64], fx: "call" },
  ],
  /** 한숨, 어깨 처짐 */
  sigh: [
    { dy: 2, head: "translate(0 3)", fx: "sigh" },
    {
      dy: 3,
      R: [16, 67],
      L: [-16, 67],
      head: "translate(0 4) rotate(5 0 17)",
      fx: "sigh",
    },
  ],
  /** 천천히 먹으며 만족 */
  savor: eat("heart"),
  /** 저금통에 동전 넣기 */
  coin: [
    { R: [4, 40], L: [-4, 48] },
    { R: [4, 45], L: [-4, 48], fx: "coin" },
  ],
  /** 손 흔들어 보내기(바람) */
  bye: [
    { R: [18, 14], fx: "wind" },
    { R: [22, 12], fx: "wind" },
  ],
  /** 돌아서 짝의 손 잡기 */
  holdturn: [
    { rot: -3, R: [-6, 44], head: "rotate(-6 0 17)" },
    { rot: -3, R: [-6, 44], head: "rotate(-8 0 17)", fx: "heart" },
  ],
  /** 담요에 웅크리기 */
  curl: [
    { dy: 3, R: [-5, 42], L: [5, 42], head: "translate(0 2)" },
    { dy: 4, R: [-5, 43], L: [5, 43], head: "translate(0 3)", fx: "z" },
  ],
  /** 커피 들고 친구 부르기 */
  meet: call("call"),
  /** 헤드폰 쓰기 */
  ears: [
    { R: [8, 16], L: [-8, 16] },
    { R: [8, 16], L: [-8, 16], head: "rotate(-5 0 17)", fx: "notes" },
  ],
  /** 쪽지 건네기 */
  give: [{ R: [10, 44] }, { R: [12, 40], fx: "bubble" }],
  /** 곁에 앉아 있기 */
  besides: [
    { dy: 10, R: [6, 58], L: [-6, 58], head: "rotate(-8 0 17)" },
    { dy: 10, R: [6, 54], L: [-6, 58], head: "rotate(-10 0 17)", fx: "heart" },
  ],
  /** 운동(일상 지키기) */
  exercise: [
    { R: [22, 28], L: [-22, 28] },
    { R: [16, 4], L: [-16, 4] },
  ],
  /** 머리 뒤로 손 깍지, 느긋하게 */
  relax: [
    { R: [7, 12], L: [-7, 12], head: "rotate(-6 0 17)" },
    { R: [7, 12], L: [-7, 12], head: "rotate(-3 0 17)", fx: "sun" },
  ],
  /** 이력서 쓰기 */
  resume: write("check"),
  /** 손수건으로 눈물 닦기 */
  wipe: [
    { dy: 3, R: [6, 22], head: "translate(0 2)", fx: "tears" },
    { dy: 3, R: [5, 20], head: "translate(0 3)", fx: "tears" },
  ],
  /** 목록 적기 */
  list: write("check"),
  /** 평상에 앉아 귤 까기 */
  peel: [
    { dy: 10, R: [3, 58], L: [-3, 58] },
    { dy: 10, R: [6, 56], L: [-3, 58], fx: "sun" },
  ],
  /** 새 책가방 메기 */
  bag: [
    { R: [8, 31], L: [-8, 31] },
    { R: [9, 32], L: [-9, 32], fx: "sparkle" },
  ],
  /** 차 마시기 */
  sip: eat("steam"),
  /** 이름 불러 주는 사람들에게 인사 */
  greet: call("sound"),
  /** 하늘 올려다보기 */
  sky: [
    { R: [16, 66], L: [-16, 66], head: "translate(0 -1.5)", fx: "sun" },
    { R: [16, 66], L: [-16, 66], head: "translate(0 -2.4)", fx: "sun" },
  ],
  /** 짝의 손을 꼭 잡기 */
  holdtight: [
    { R: [-6, 44], head: "rotate(-8 0 17)" },
    { R: [-7, 46], head: "rotate(-10 0 17)", fx: "heart" },
  ],
};
