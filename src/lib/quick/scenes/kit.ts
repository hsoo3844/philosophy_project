/**
 * 몸짓 장면 컷 공용 틀(장면 담당은 고치지 않음, docs/content/quick-scenes.md). 형식·도우미·시간표·축척.
 *
 * 넘긴 직후 캐릭터가 **결과 이야기의 장면을 연기하는 짧은 컷**(사용자 12/8: "답에 맞는 행동", "행동할 때만 옆모습",
 * "아래가 잘리지 않게", "미끄럼틀-예는 진짜 미끄럼틀 타는 것처럼"). 옆모습 전신, 두 장면(행동 → 결과, 12/10까지는 세 장면) + 장면 안 이동, 소품·배경 조각은 컷 동안만.
 * 원칙: 컷 = 그쪽 행동 문장(버튼 글자) → 결과 이야기 그대로(12/9 스토리 v2: yes = 오른쪽 나서는 쪽, no = 왼쪽 머무는 쪽).
 * 검수 기준: 이야기 문장을 가리고 그림만 봐도 그 문장을 쓸 수 있는가.
 *
 * 좌표는 오른쪽을 보는 옆모습 기준(앞 = +x), 바닥 y = 127. 어깨 ≈ (1, 31), 내린 손 ≈ (3, 63), 입 ≈ (8, 21), 엉덩이 ≈ (0, 78).
 * A = 앞팔 손, B = 뒤팔 손(팔 길이 31.5를 넘으면 어깨 쪽으로 당김), dy = 몸 낮추기(의자 26 · 쪼그리기 34 · 바닥 앉기 44),
 * legs = 다리(stand · bend · walk · run · sit · ground · crouch · climb · slide · long), rot = 윗몸 기울기(+ 앞으로), whole = 통째로 돌림(눕기),
 * head = 머리 변환, fx = 소품·효과(공백으로 여럿), at → to = 그 장면 동안 주인공 이동,
 * mate = 동행(dx → to 이동, dir 1 오른쪽 · −1 주인공 쪽, f 자세, hide), ex = 잠깐 나오는 사람(kind · dx → to · dir · f · hide).
 * fx 낱말은 RoadCharacter의 표 셋 중 하나: 손에 쥔 것(HAND_FX, 앞손 자리) · 몸을 따라가는 것(BODY_FX) · 소품·배경(L/F/FRONT, 장면 고정).
 * 사람 키는 그 카드 때 나이(age.ts)로 줄어든다. q1~2는 아이(키 0.6~0.66).
 */
export type Legs =
  | "stand"
  | "bend"
  | "walk"
  | "run"
  | "sit"
  | "ground"
  | "crouch"
  | "climb"
  | "slide"
  | "long";
export type PoseFrame = {
  A?: [number, number];
  B?: [number, number];
  dy?: number;
  legs?: Legs;
  rot?: number;
  pivot?: [number, number];
  whole?: boolean;
  head?: string;
  fx?: string;
  at?: [number, number];
  to?: [number, number];
  mate?: Actor;
  ex?: Actor & { kind?: Extra };
};
export type Extra =
  | "leaver"
  | "listener"
  | "crowd"
  | "coworker"
  | "interviewer"
  | "kid"
  | "friend"
  | "partner";
export type Actor = {
  dx?: number;
  to?: number;
  dir?: 1 | -1;
  f?: PoseFrame;
  hide?: boolean;
};
/**
 * 장면 파일에서만 쓰는 소품(공용 표 props.ts에 없는 것). 이름이 공용과 같으면 이 장면에서만 이쪽이 이긴다.
 * line = 선 소품(장면 고정) · fill = 칠한 소품(사람 뒤) · hand = 앞손에 쥔 것(손 기준 좌표) · body = 몸을 따라가는 효과(윗몸 좌표).
 */
export type SceneProps = {
  line?: Record<string, string>;
  fill?: Record<string, string>;
  hand?: Record<string, string>;
  body?: Record<string, string>;
};
export type Pose = {
  /** 두 장면: 행동 → 결과(12/10 사용자 "전환이 너무 빠름, 늦추거나 장면 수를 줄이셈" → 세 장면에서 가장 약한 한 장면을 뺌). */
  frames: [PoseFrame, PoseFrame];
  mates?: "toward" | "away";
  extra?: Extra;
  props?: SceneProps;
};

export const SIT = { dy: 26, legs: "sit" } as const;
export const GROUND = { dy: 44, legs: "ground" } as const;
export const CROUCH = { dy: 34, legs: "crouch" } as const;
export const LIE: PoseFrame = {
  whole: true,
  rot: -90,
  dy: 18,
  A: [12, 46],
  B: [8, 50],
};
export const LIE_FLOOR: PoseFrame = {
  whole: true,
  rot: -90,
  dy: 37,
  A: [10, 44],
  B: [8, 48],
};
export const DESK = (fx: string, head = 14): PoseFrame => ({
  ...SIT,
  rot: 10,
  A: [19, 58],
  B: [13, 60],
  head: `rotate(${head} 0 22)`,
  fx: `chair desk ${fx}`,
});
export const HIDE: Actor = { hide: true };

/* ───────── 시간표(ms)·축척: 화면 담당만 바꾼다 ─────────
 * 12/10 v12(사용자 "액션 장면 3~4장, 전환이 너무 빠름. 늦추거나 장면 개수를 줄이셈"): 세 장면 → 두 장면, 장면 하나 0.46 → 0.8초.
 * 컷 1.88 → 2.1초(카드 들어오기 0.4초 포함 카드당 대기 약 2.3 → 2.5초), 장면마다 약 1초 보임. 이전: v11 "급하다" ↔ v10 "너무 느리다(2.84초)"의 중간. */
/** 돌아서기(뒷모습 ↔ 옆모습). */
export const TURN_MS = 200;
/** 장면 하나: 겹쳐 바뀐 뒤 이동(at → to, MOVE_MS, ease-in-out), 나머지는 머무름. */
export const FRAME_MS = 800;
/** 장면 안 이동 시간(장면 시작 + FADE_MS/2부터). */
export const MOVE_MS = 300;
/** 마지막 장면 뒤 숨 고르기. */
export const BREATH_MS = 100;
/** 장면 사이 겹쳐 바뀌기(급하지 않게 0.1 → 0.18초). */
export const FADE_MS = 180;
/** 장면 수(Pose.frames 길이). */
export const FRAMES = 2;
/** 컷 전체 = 돌아서기 + 장면 둘 + 숨 고르기 + 다시 돌아서기(이때 걷기 시작). */
export const POSE_MS = TURN_MS + FRAMES * FRAME_MS + BREATH_MS + TURN_MS;
/**
 * 걷기 한 걸음(카메라 전진·캐릭터 걸음 두 번). 12/10 사용자 "걸어가는 중엔 카드 팝업 시키지 말고 다 걸어간 다음에" → 카드는 걷기가 끝난 뒤
 * 들어오므로 대기가 늘어 1 → 0.7초로 줄였다가, 같은 날 사용자 "걸어가는 속도 너무 빨라 2배로" → 1.4초(걸음 두 번·흔들림 두 번은 그대로,
 * 주기만 늘림). globals.css의 quick-bob·qw-* 1.4s와 같게.
 */
export const WALK_MS = 1400;
/** 답한 뒤 다음 카드가 들어오기 시작할 때까지: 컷(뒷모습으로 돌아서기 직전까지) + 걷기. 이 동안은 '컷 중'(누르면 건너뛰기만). */
export const CARD_AFTER_MS = POSE_MS - TURN_MS + WALK_MS;
/**
 * 컷 없이 카드가 바로 뜰 때(첫 카드·이전 카드) 이 시간 뒤 이야기 줄이 사라지기 시작(globals.css .quick-story 0.7초 페이드).
 * 답 뒤(컷·걷기 다음)엔 카드가 들어오기 시작할 때 바로(12/10 사용자 "카드 나올 때 사라지게").
 */
export const STORY_HOLD_MS = 1000;
/** 동작 줄이기: 마지막 장면을 정지 컷으로 이만큼. */
export const STILL_MS = 1200;
/** 옆모습 장면 축척과 바닥선(상반신 칸 viewBox 0~80 기준 y). */
export const SIDE_K = 0.8;
export const SIDE_FLOOR = 77;
