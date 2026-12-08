/**
 * 넘긴 직후 캐릭터가 그 답을 **옆모습 전신**으로 연기하는 장면(사용자 12/8: "답에 맞는 행동", "행동할 때만 옆모습", "아래가 잘리지 않게").
 * 원칙: '나다' 몸짓 = 카드 문장의 행동 그대로, '아니다' 몸짓 = 그 행동과 반대로 보이게(문장 속 동작은 '아니다'에서 금지).
 *
 * 좌표는 오른쪽을 보는 옆모습 기준(앞 = +x), 바닥 y = 127. 어깨 ≈ (1, 31), 내린 손 ≈ (3, 63), 입 ≈ (8, 21), 엉덩이 ≈ (0, 78).
 * A = 앞팔(보는 쪽) 손, B = 뒤팔 손(팔 길이 31.5를 넘으면 그림에서 어깨 쪽으로 당김), dy = 몸 낮추기(의자 26 · 쪼그리기 34 · 바닥 앉기 44),
 * legs = 다리 자세(stand · bend · walk · sit · ground · crouch, 없으면 dy로 정함), rot = 윗몸 기울기(+ 앞으로 숙임), whole = 몸 전체를 돌림(눕기),
 * head = 머리 변환, fx = 소품·효과(공백으로 여럿: 몸을 따라가는 것과 장면에 놓이는 것은 그림에서 나눔).
 * mates: 동행 방향(toward 기본 = 주인공 쪽, away = 같은 쪽을 봄, none = 숨김). extra: 몸짓 동안만 나오는 사람.
 */
export type PoseFrame = {
  A?: [number, number];
  B?: [number, number];
  dy?: number;
  legs?: "stand" | "bend" | "walk" | "sit" | "ground" | "crouch";
  rot?: number;
  pivot?: [number, number];
  whole?: boolean;
  head?: string;
  fx?: string;
};
export type Pose = {
  frames: [PoseFrame, PoseFrame];
  mates?: "toward" | "away" | "none";
  extra?: "leaver" | "listener" | "crowd";
};

const LIE: PoseFrame = {
  whole: true,
  rot: -90,
  dy: 18,
  A: [12, 46],
  B: [8, 50],
};
const SIT = { dy: 26, legs: "sit" } as const;
const GROUND = { dy: 44, legs: "ground" } as const;
const DESK = (fx: string, last: string): Pose => ({
  frames: [
    {
      ...SIT,
      rot: 10,
      A: [18, 58],
      B: [13, 60],
      head: "rotate(14 0 22)",
      fx: `chair desk ${fx}`,
    },
    {
      ...SIT,
      rot: 12,
      A: [21, 58],
      B: [13, 60],
      head: "rotate(18 0 22)",
      fx: `chair desk ${fx} ${last}`,
    },
  ],
  mates: "none",
});

export const POSES: Record<string, Pose> = {
  /** q1 나다: 무릎 털고 일어서기 */
  standup: {
    frames: [
      {
        dy: 12,
        legs: "bend",
        rot: 30,
        A: [6, 64],
        B: [0, 64],
        head: "rotate(10 0 22)",
        fx: "dust",
      },
      { A: [10, 60], B: [-6, 62], fx: "dust" },
    ],
  },
  /** q1 아니다: 바닥에 주저앉아 얼굴 묻고 울기(손 들기 없음) */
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
        rot: 14,
        A: [8, 18],
        B: [6, 20],
        head: "rotate(18 0 22)",
        fx: "tears",
      },
    ],
  },
  /** q2 나다: 쪼그려 앉아 돋보기로 개미집 */
  crouch: {
    frames: [
      {
        dy: 34,
        legs: "crouch",
        rot: 24,
        A: [18, 58],
        B: [10, 60],
        head: "rotate(18 0 22)",
        fx: "ants",
      },
      {
        dy: 34,
        legs: "crouch",
        rot: 26,
        A: [20, 60],
        B: [10, 60],
        head: "rotate(24 0 22)",
        fx: "ants",
      },
    ],
    mates: "none",
  },
  /** q2 아니다: 손 흔들어 동네 아이들 부르기 */
  call: {
    frames: [
      { A: [12, 0], fx: "call" },
      { A: [18, 2], fx: "call" },
    ],
  },
  /** q3 나다: 하품하고 이불 덮고 눕기 */
  sleep: {
    frames: [
      { rot: -10, A: [8, 20], head: "rotate(-10 0 22)", fx: "yawn" },
      { ...LIE, fx: "bed z" },
    ],
    mates: "none",
  },
  /** q3 아니다: 책상에서 밤새 책 붙잡기 */
  study: DESK("lamp openbook", "moon"),
  /** q4a 나다: 투표함 옆에서 한 손 번쩍 */
  raise: {
    frames: [
      { A: [5, 0], fx: "ballot" },
      { A: [6, -1], fx: "ballot sound" },
    ],
  },
  /** q4a 아니다: 손 내린 채 친구 등을 앞으로 밀어 주고, 가슴 높이 작은 박수(팔은 어깨 위로 안 감) */
  push: {
    frames: [
      { rot: 10, legs: "walk", A: [21, 44], B: [19, 46], fx: "push" },
      { A: [13, 42], B: [11, 43], fx: "clapsmall" },
    ],
    mates: "away",
  },
  /** q4b 나다: 책장 옆 의자에 앉아 책 읽기 */
  read: {
    frames: [
      {
        ...SIT,
        A: [16, 44],
        B: [12, 46],
        head: "rotate(16 0 22)",
        fx: "chair shelf",
      },
      {
        ...SIT,
        A: [17, 45],
        B: [12, 46],
        head: "rotate(20 0 22)",
        fx: "chair shelf sun",
      },
    ],
    mates: "none",
  },
  /** q4b 아니다: 옆자리 아이에게 손 내밀어 말 걸기 */
  reach: {
    frames: [
      { rot: 4, legs: "walk", A: [24, 38], fx: "bubble" },
      { rot: 4, legs: "walk", A: [26, 36], fx: "bubble" },
    ],
  },
  /** q5 나다: 진로 칸에 내 글씨로 적기 */
  write: DESK("form", "check"),
  /** q5 아니다: 남이 권하는 말(말풍선)에 어깨 으쓱(적지 않음) */
  shrug: {
    frames: [
      { A: [12, 40], B: [-10, 40], head: "rotate(-6 0 22)", fx: "advice" },
      {
        A: [14, 38],
        B: [-12, 38],
        head: "rotate(-10 0 22)",
        fx: "advice question",
      },
    ],
  },
  /** q6a 나다: 앞으로 성큼, 주먹 쥐고 힘내기 */
  cheer: {
    frames: [
      { rot: 6, legs: "walk", A: [20, 48], B: [-14, 52] },
      { legs: "walk", A: [10, 4], B: [-6, 56], fx: "sun" },
    ],
  },
  /** q6a 아니다: 회사 앞에서 사원증 들여다보기 */
  badge: {
    frames: [
      { A: [14, 34], head: "rotate(8 0 22)", fx: "office" },
      { A: [16, 36], head: "rotate(10 0 22)", fx: "office" },
    ],
  },
  /** q6b 나다: 밤 책상에 남아 일하고 김밥 */
  overtime: {
    frames: [
      {
        ...SIT,
        rot: 10,
        A: [20, 58],
        B: [14, 60],
        head: "rotate(12 0 22)",
        fx: "chair desk lamp moon",
      },
      { ...SIT, A: [8, 21], B: [14, 60], fx: "chair desk lamp moon steam" },
    ],
    mates: "none",
  },
  /** q6b 아니다: 시계 보고 문으로 퇴근 */
  leave: {
    frames: [
      { A: [12, 40], head: "rotate(10 0 22)", fx: "clock" },
      { rot: 6, legs: "walk", A: [20, 50], B: [-14, 52], fx: "door" },
    ],
    mates: "none",
  },
  /** q7 나다: 고칠 것만 적고 바로 눕기 */
  fixsleep: {
    frames: [DESK("notebook", "check").frames[1], { ...LIE, fx: "bed z" }],
    mates: "none",
  },
  /** q7 아니다: 밤 책상에서 머리 감싸고 곱씹기 */
  sigh: {
    frames: [
      {
        ...SIT,
        rot: 16,
        A: [16, 58],
        head: "rotate(22 0 22)",
        fx: "chair desk sigh moon",
      },
      {
        ...SIT,
        rot: 18,
        A: [7, 13],
        B: [5, 14],
        head: "rotate(26 0 22)",
        fx: "chair desk sigh moon",
      },
    ],
    mates: "none",
  },
  /** q8 나다: 식당 의자에 앉아 천천히 먹기 */
  savor: {
    frames: [
      { ...SIT, A: [8, 21], fx: "chair table steam" },
      { ...SIT, A: [9, 22], fx: "chair table heart" },
    ],
    mates: "none",
  },
  /** q8 아니다: 저금통에 동전 넣기 */
  coin: {
    frames: [
      { A: [18, 40], head: "rotate(10 0 22)", fx: "coin" },
      { A: [18, 42], head: "rotate(12 0 22)", fx: "coin" },
    ],
  },
  /** q9 나다: 떠나는 사람에게 손 흔들고 돌아서기 */
  bye: {
    frames: [
      { A: [16, 14] },
      { A: [3, 63], head: "rotate(10 0 22)", fx: "wind" },
    ],
    extra: "leaver",
  },
  /** q9 아니다: 손 뻗어 붙잡기 */
  grab: {
    frames: [
      { rot: 8, legs: "walk", A: [18, 44] },
      { rot: 6, legs: "walk", A: [16, 46], fx: "heart" },
    ],
  },
  /** q10 나다: 이불 속에서 영화 */
  curl: {
    frames: [
      { ...LIE, fx: "bed tv" },
      { ...LIE, fx: "bed tv heart" },
    ],
    mates: "none",
  },
  /** q10 아니다: 커피 들고 친구 부르기 */
  meet: {
    frames: [
      { A: [12, 0], fx: "call" },
      { A: [18, 2], fx: "call" },
    ],
  },
  /** q11 나다: 헤드폰 쓰고 흘려듣기 */
  ears: {
    frames: [
      { A: [6, 12], B: [-2, 13], head: "rotate(-6 0 22)", fx: "notes" },
      { A: [3, 63], head: "rotate(-8 0 22)", fx: "notes" },
    ],
  },
  /** q11 아니다: 찾아가 쪽지 건네며 묻기 */
  give: {
    frames: [
      { rot: 4, legs: "walk", A: [22, 40], fx: "bubble" },
      { rot: 4, legs: "walk", A: [24, 38], fx: "bubble" },
    ],
    mates: "none",
    extra: "listener",
  },
  /** q12a 나다: 병상 곁 의자에 앉아 손 잡기 */
  besides: {
    frames: [
      {
        ...SIT,
        A: [20, 56],
        B: [12, 58],
        head: "rotate(12 0 22)",
        fx: "chair bed2",
      },
      {
        ...SIT,
        A: [22, 56],
        B: [12, 58],
        head: "rotate(16 0 22)",
        fx: "chair bed2 heart",
      },
    ],
    mates: "none",
  },
  /** q12a 아니다: 내 운동(무릎 굽혀 팔 뻗기 → 기지개) */
  exercise: {
    frames: [
      { dy: 12, legs: "bend", A: [28, 34], B: [26, 36] },
      { A: [6, 0], B: [2, 0] },
    ],
    mates: "none",
  },
  /** q12b 나다: 벤치에 기대앉아 머리 뒤 깍지 */
  relax: {
    frames: [
      {
        ...SIT,
        rot: -10,
        A: [-6, 12],
        B: [-8, 14],
        head: "rotate(-12 0 22)",
        fx: "bench sun",
      },
      {
        ...SIT,
        rot: -14,
        A: [-6, 12],
        B: [-8, 14],
        head: "rotate(-16 0 22)",
        fx: "bench sun",
      },
    ],
    mates: "none",
  },
  /** q12b 아니다: 바로 이력서 쓰기 */
  resume: DESK("resume", "check"),
  /** q13 나다: 바닥에 주저앉아 손수건으로 눈물 */
  wipe: {
    frames: [
      {
        ...GROUND,
        rot: 10,
        A: [8, 15],
        head: "rotate(14 0 22)",
        fx: "tears moon",
      },
      {
        ...GROUND,
        rot: 12,
        A: [8, 16],
        head: "rotate(18 0 22)",
        fx: "tears moon",
      },
    ],
    mates: "none",
  },
  /** q13 아니다: 할 일 목록 적기 */
  list: DESK("memo", "check"),
  /** q14 나다: 평상에 앉아 햇볕 아래 귤 */
  peel: {
    frames: [
      { ...SIT, A: [16, 46], B: [12, 48], fx: "bench sun" },
      { ...SIT, A: [9, 22], B: [12, 48], fx: "bench sun" },
    ],
    mates: "none",
  },
  /** q14 아니다: 책가방 끈 잡고 학교로 */
  bag: {
    frames: [
      { A: [-3, 34], B: [-5, 36] },
      { rot: 6, legs: "walk", A: [20, 50], B: [-14, 52], fx: "school" },
    ],
    mates: "none",
  },
  /** q15a 나다: 창가에서 차 */
  sip: {
    frames: [
      { A: [8, 21], fx: "window steam" },
      { A: [12, 40], fx: "window" },
    ],
    mates: "none",
  },
  /** q15a 아니다: 이름 불러 주는 사람들에게 어깨 높이로 손 인사 */
  greet: {
    frames: [
      { A: [18, 18], fx: "sound" },
      { A: [22, 16], fx: "sound" },
    ],
    mates: "none",
    extra: "crowd",
  },
  /** q15b 나다: 담담히 하늘 보기 */
  sky: {
    frames: [
      { head: "rotate(-20 0 22)", fx: "sun" },
      { head: "rotate(-26 0 22)", fx: "sun" },
    ],
    mates: "none",
  },
  /** q15b 아니다: 곁의 사람 손을 꼭 */
  holdtight: {
    frames: [
      { rot: 6, A: [16, 46] },
      { rot: 8, A: [15, 47], fx: "heart" },
    ],
  },
};
