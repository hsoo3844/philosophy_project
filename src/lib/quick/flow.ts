import { yearsAt } from "./age";
import type { Philosopher, School, Test } from "@/lib/content/schema";
import {
  expectedTotals,
  rankPeople,
  type PersonMatch,
} from "@/lib/scoring/people";
import { scoreTest, type Contribution } from "@/lib/scoring/score";
import type { QuickCard, QuickEnding, QuickHidden, QuickTest } from "./schema";

/** 카드 한 장에 대한 답: 오른쪽(나서는 쪽 행동) = yes, 왼쪽(머무는 쪽 행동) = no. 키 이름은 옛 '맞다/아니다' 그대로. */
export type Swipe = "yes" | "no";

export type Step = { card: QuickCard; stage: number; stageName: string };

type Person = Pick<Philosopher, "id" | "profile">;

/** 이 테스트의 모든 카드(갈래 카드 포함). */
export function allCards(quick: QuickTest): QuickCard[] {
  return quick.stages.flatMap((s) => s.slots.flat());
}

/** 길이는 갈래와 상관없이 자리 수와 같다(자리마다 카드 한 장). */
export function totalSteps(quick: QuickTest): number {
  return quick.stages.reduce((n, s) => n + s.slots.length, 0);
}

/**
 * 답한 만큼의 길: 자리마다 `if` 플래그가 이미 켜진 첫 카드, 없으면 마지막(기본) 카드.
 * swipes.length장까지는 답한 카드, 그다음 한 장은 지금 보여 줄 카드(끝이면 없음). 순수 함수.
 */
export function walk(
  quick: QuickTest,
  swipes: Swipe[],
): { steps: Step[]; next: Step | null } {
  const steps: Step[] = [];
  const flags = new Set<string>();
  for (const [stage, s] of quick.stages.entries()) {
    for (const slot of s.slots) {
      const card =
        slot.find((c) => c.if && flags.has(c.if)) ?? slot[slot.length - 1];
      const step = { card, stage, stageName: s.name };
      const sw = swipes[steps.length];
      if (!sw) return { steps, next: step };
      steps.push(step);
      card[sw].sets?.forEach((f) => flags.add(f));
    }
  }
  return { steps, next: null };
}

/**
 * 2단계 테스트 계산(scoreTest·rankPeople)을 그대로 쓰기 위해 카드를 '선지 2개짜리 문항'으로 바꾼다.
 * 선지 id는 no·yes. 평균을 빼는 기준(expectedTotals)도 답한 카드의 두 선지 평균이 된다.
 */
export function asTest(quick: QuickTest): Test {
  return {
    questions: allCards(quick).map((c) => ({
      id: c.id,
      prompt: c.text,
      relatedQuestion: "quick",
      options: (["no", "yes"] as const).map((sw) => ({
        id: sw,
        text: c[sw].story,
        scores: c[sw].scores,
        echo: null,
      })),
    })),
  };
}

/** 일반 결말 id: 옅은(섞인) mix-<결> · 뚜렷한 lean-<1위 결>-<2위 결> · 짙은(한쪽으로 쏠린) deep-<결>. */
export function endingId(
  tier: "mix" | "lean" | "deep",
  first: string,
  second?: string,
) {
  return tier === "lean" ? `lean-${first}-${second}` : `${tier}-${first}`;
}

/** 히든 결말 조건이 맞나. lifts: 결마다 '기대 점수보다 높은 만큼'. */
export function hiddenMatches(
  h: QuickHidden,
  steps: Step[],
  swipes: Swipe[],
  lifts: number[],
): boolean {
  const r = h.rule;
  if (r.type === "yesAtLeast")
    return swipes.filter((s) => s === "yes").length >= r.n;
  if (r.type === "noAtLeast")
    return swipes.filter((s) => s === "no").length >= r.n;
  if (r.type === "balanced")
    return Math.max(...lifts) - Math.min(...lifts) <= r.spread;
  const chosen = new Map(steps.map((s, i) => [s.card.id, swipes[i]]));
  return Object.entries(r.swipes).every(
    ([card, sw]) => chosen.get(card) === sw,
  );
}

export type QuickResult = {
  ending: QuickEnding;
  tier: "mix" | "lean" | "deep" | "hidden";
  /** 결말을 정한 결(1위, 뚜렷한 결말이면 2위까지). */
  schools: string[];
  /** 결말의 결에 점수를 준 내 선택(카드 순서). 히든이면 조건에 걸린 카드. */
  because: Contribution[];
  /** 1위 결이 기대보다 높은 만큼(점). */
  lift: number;
  /** 결마다 기대보다 높은 만큼(점, 결말 판정에 쓴 값 그대로). 결말 화면 '생각의 결' 막대. */
  lifts: Record<string, number>;
  /** 결 순위(lift 순, 같으면 1위 철학자 성향 → 결 순서). ranked[0]이 결말의 1위 결. */
  ranked: string[];
  ranking: PersonMatch[];
  top: PersonMatch;
  hidden?: QuickHidden;
};

/**
 * 결말과 닮은 철학자(사용자 12/8: 결말을 많이, 대부분은 종 모양처럼 흔한 쪽에, 히든 결말은 드물게).
 * - 철학자: 2단계와 같은 rankPeople(평균을 60% 뺀 모양의 코사인 유사도).
 * - 결마다 lift = 내 점수 − 기대 점수(이 길을 무작위로 넘겼을 때의 평균). 1위·2위 결은 lift 순, 같으면 1위 철학자 성향, 그다음 결 순서.
 * - 히든 조건(quick.hidden 순서대로)에 맞으면 그 결말. 아니면 1위 lift가 tiers.lean 미만 → mix(섞인 삶, 흔함),
 *   1위 결 쪽을 모든 카드에서 골랐고 lift가 tiers.deep 이상 → deep(한쪽으로 짙은 삶, 드묾), 나머지 → lean(1위 × 2위 결 조합).
 */
export function quickResult(
  quick: QuickTest,
  schools: Pick<School, "id">[],
  philosophers: Person[],
  swipes: Swipe[],
): QuickResult {
  const { steps } = walk(quick, swipes);
  const test = asTest(quick);
  const answers = Object.fromEntries(
    steps.map((s, i) => [s.card.id, swipes[i]]),
  );
  const score = scoreTest(test, schools as School[], answers);
  const ranking = rankPeople(
    score,
    test,
    schools as School[],
    philosophers as Philosopher[],
  );
  const top = ranking[0];
  const person = philosophers.find((p) => p.id === top.id)!;
  const expected = expectedTotals(test, schools as School[], score);
  const order = schools.map((s) => s.id);
  const lift = Object.fromEntries(
    order.map((sid) => [sid, (score.totals[sid] ?? 0) - expected[sid]]),
  );
  const ranked = [...order].sort(
    (a, b) =>
      lift[b] - lift[a] ||
      (person.profile[b] ?? 0) - (person.profile[a] ?? 0) ||
      order.indexOf(a) - order.indexOf(b),
  );
  const [first, second] = ranked;
  const base = { ranking, top, lift: lift[first], lifts: lift, ranked };

  const hidden = quick.hidden.find((h) =>
    hiddenMatches(
      h,
      steps,
      swipes,
      order.map((sid) => lift[sid]),
    ),
  );
  if (hidden) {
    const ending = quick.endings.find((e) => e.id === hidden.id)!;
    const ruleCards =
      hidden.rule.type === "path"
        ? new Set(Object.keys(hidden.rule.swipes))
        : null;
    const because = steps
      .map((s, i) => ({ s, sw: swipes[i] }))
      .filter(({ s }) => !ruleCards || ruleCards.has(s.card.id))
      .map(({ s, sw }) => ({
        questionId: s.card.id,
        prompt: s.card.text,
        optionText: s.card[sw].story,
        points: 0,
      }));
    return {
      ...base,
      ending,
      tier: "hidden",
      schools: [first],
      because,
      hidden,
    };
  }
  // 짙은 삶: 1위 결에 점수를 더 주는 쪽을 이 길의 모든 카드에서 골랐고(그 결로 낼 수 있는 최대), lift도 tiers.deep 이상
  const full = steps.every((s) => {
    const y = s.card.yes.scores[first] ?? 0;
    const n = s.card.no.scores[first] ?? 0;
    return (
      y === n ||
      s.card[y > n ? "yes" : "no"] === s.card[answers[s.card.id] as Swipe]
    );
  });
  const tier =
    lift[first] < quick.tiers.lean
      ? "mix"
      : full && lift[first] >= quick.tiers.deep
        ? "deep"
        : "lean";
  const id = endingId(tier, first, second);
  const ending = quick.endings.find((e) => e.id === id)!;
  const used = tier === "lean" ? [first, second] : [first];
  const because = used.flatMap((sid) => score.contributions[sid]);
  return { ...base, ending, tier, schools: used, because };
}

/**
 * 결말마다 닿는 비율(무작위 기준): 카드마다 반반으로 넘기는 모든 길(자리 수 n이면 2^n가지, 모두 같은 확률)을 다 돌아 정확히 센다.
 * 결과 화면의 '이 결말에 닿는 비율 약 n%'와 문서 표가 같이 쓴다. 15장이면 32,768가지.
 */
export function endingOdds(
  quick: QuickTest,
  schools: Pick<School, "id">[],
  philosophers: Person[],
) {
  const n = totalSteps(quick);
  const counts: Record<string, number> = Object.fromEntries(
    quick.endings.map((e) => [e.id, 0]),
  );
  const people: Record<string, number> = Object.fromEntries(
    philosophers.map((p) => [p.id, 0]),
  );
  /** 결말마다 처음 닿은 길 하나(개발용 결말 바로가기가 실제 결과 화면을 그대로 열 때 쓴다). */
  const samples: Record<string, Swipe[]> = {};
  for (let mask = 0; mask < 2 ** n; mask++) {
    const swipes = Array.from({ length: n }, (_, i): Swipe =>
      (mask >> i) & 1 ? "yes" : "no",
    );
    const r = quickResult(quick, schools, philosophers, swipes);
    counts[r.ending.id] += 1;
    people[r.top.id] += 1;
    samples[r.ending.id] ??= swipes;
  }
  const total = 2 ** n;
  return {
    total,
    endings: Object.fromEntries(
      Object.entries(counts).map(([id, c]) => [id, c / total]),
    ),
    people: Object.fromEntries(
      Object.entries(people).map(([id, c]) => [id, c / total]),
    ),
    samples,
  };
}

export type WalkerState = {
  /** 나이(은은하게만: 키·굽은 등·지팡이): 0 아이 · 1 학생 · 2 어른 · 3 노인. */
  age: 0 | 1 | 2 | 3;
  /** 나이(살): 넘긴 카드 수로 정함(age.ts). 카드마다 한 살 단계씩 먹는다. */
  years: number;
  /** 결마다 lift(내 점수 − 기대 점수). 넘긴 카드까지로 계산. */
  lift: Record<string, number>;
  /** 지금까지 켜진 갈래 플래그. */
  flags: string[];
  /** 지금 단계 번호. */
  stage: number;
  /** 넘긴 답마다 남긴 흔적(차례대로). */
  marks: {
    card: string;
    side: Swipe;
    stageName: string;
    story: string;
    look: Record<string, string>;
    pose: string;
  }[];
};

/**
 * 길 위 캐릭터의 바탕 상태(사용자 12/8). 순수 함수: 넘긴 카드까지로 매번 다시 계산 → '이전 카드'도 그대로 되돌아간다.
 * 모습(부위별 레이어)은 `walkerLook`(look.ts)이 이 상태로 정한다.
 */
export function walkerState(
  quick: QuickTest,
  schools: Pick<School, "id">[],
  swipes: Swipe[],
): WalkerState {
  const { steps, next } = walk(quick, swipes);
  const stage = next ? next.stage : quick.stages.length;
  const age = (
    stage <= 0 ? 0 : stage === 1 ? 1 : stage >= quick.stages.length - 1 ? 3 : 2
  ) as WalkerState["age"];
  const flags = new Set<string>();
  steps.forEach((s, i) => s.card[swipes[i]].sets?.forEach((f) => flags.add(f)));
  const lift: Record<string, number> = Object.fromEntries(
    schools.map((s) => [s.id, 0]),
  );
  if (steps.length) {
    const test = asTest(quick);
    const score = scoreTest(
      test,
      schools as School[],
      Object.fromEntries(steps.map((s, i) => [s.card.id, swipes[i]])),
    );
    const e = expectedTotals(test, schools as School[], score);
    for (const s of schools) lift[s.id] = (score.totals[s.id] ?? 0) - e[s.id];
  }
  const marks = steps.map((s, i) => ({
    card: s.card.id,
    side: swipes[i],
    stageName: s.stageName,
    story: s.card[swipes[i]].story,
    look: s.card[swipes[i]].look,
    pose: s.card[swipes[i]].pose,
  }));
  return {
    age,
    years: yearsAt(swipes.length),
    lift,
    flags: [...flags].sort(),
    stage,
    marks,
  };
}
