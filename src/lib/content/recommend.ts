import { isActivePerson, ACTIVE_PEOPLE } from "../people/active";
import { dailyIndex, dayNumber } from "./daily";

/**
 * 홈 '문장 추천'(12/9 사용자 결정: 오늘의 한 문장 → 문장 추천, 자동으로 다음 문장, 양옆 화살표)의 차례와 넘김 간격.
 * 순수 함수라 브라우저·테스트가 같은 답을 낸다.
 */
type Item = { id: string; question: string };

/**
 * 추천에 쓸 후보: 철학자 활성 명단(src/lib/people/active.ts의 ACTIVE_PEOPLE, `null`이면 전원)에 든 사람의 문장만 남긴다.
 * /data/daily.json은 이미 activeContent로 거른 콘텐츠(숨긴 철학자·숨긴 질문의 카드 없음)에서 만들지만,
 * 목록과 명단이 어긋나도 숨긴 사람의 문장이 뜨거나 숨긴 질문(/q/<질문>/#<카드>)으로 보내지 않게 여기서 한 번 더 거른다.
 * `questions`를 주면 그 질문을 가리키는 문장만 남긴다(빌드 쪽: activeContent에 남은 질문).
 */
export function recommendPool<T extends Item & { thinker: string }>(
  list: readonly T[],
  people: readonly string[] | null = ACTIVE_PEOPLE,
  questions?: ReadonlySet<string>,
): readonly T[] {
  return list.filter((x) => isActivePerson(x.thinker, people) && (!questions || questions.has(x.question)));
}

/**
 * 첫 문장은 그날(KST)의 문장(예전 '오늘의 한 문장'과 같은 규칙, HTML에 미리 그림), 다음은 내일·모레… 의 문장 순서로 한 번씩 모두.
 * 같은 간격 규칙이라 이웃한 문장이 같은 질문·대주제로 몰리지 않는다.
 */
export function recommendOrder<T extends Item>(list: readonly T[], dateKey: string): T[] {
  const n = list.length;
  const today = dayNumber(dateKey);
  return Array.from({ length: n }, (_, k) => list[dailyIndex(n, new Date((today + k) * 86_400_000).toISOString().slice(0, 10))]);
}

/**
 * 자동 넘김 간격(ms) = 6초 + 글자당 0.08초, 최대 10초.
 * 근거: 한국어 성인 묵독은 대략 초당 8~10자(분당 500~600자)라 문장 하나(15~60자)를 읽는 데 2~7초.
 * 거기에 출처를 보고 누를지 정할 여유를 기본 6초로 더하고, 긴 문장도 10초를 넘기지 않는다(오래 서 있으면 '추천이 넘어간다'는 걸 알아채기 어렵다).
 */
export function advanceMs(text: string): number {
  return Math.round(Math.min(10_000, 6_000 + 80 * [...text].length));
}

/** 끌어서 넘기기(12/10 사용자 "드래그 해도 넘길 수 있게"): 상자 폭의 이 비율 넘게 옆으로 끌면 넘긴다. */
export const DRAG_RATIO = 0.2;
/** 빠르게 튕기면(px/ms) 짧게 끌어도 넘긴다. 손이 떨려 넘어가지 않게 최소 거리도 둔다. */
export const FLICK_SPEED = 0.5;
export const FLICK_MIN_PX = 24;

/**
 * 끌기를 놓았을 때 넘길 방향: 1 = 다음(왼쪽으로 끎), -1 = 이전(오른쪽으로 끎), 0 = 제자리로.
 * dx: 끈 거리(px, 오른쪽 +), width: 상자 폭, velocity: 놓기 직전 속도(px/ms, 오른쪽 +).
 */
export function dragStep(dx: number, width: number, velocity: number): -1 | 0 | 1 {
  const far = width > 0 && Math.abs(dx) >= width * DRAG_RATIO;
  const flick = Math.abs(velocity) >= FLICK_SPEED && Math.abs(dx) >= FLICK_MIN_PX && Math.sign(velocity) === Math.sign(dx);
  if (!far && !flick) return 0;
  return dx < 0 ? 1 : -1;
}
