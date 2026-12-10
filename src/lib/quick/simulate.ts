import type { Philosopher, School } from "@/lib/content/schema";
import { quickResult, walk, type Swipe } from "./flow";
import type { QuickCard, QuickTest } from "./schema";

type Person = Pick<Philosopher, "id" | "profile">;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 한 사람이 카드를 넘기는 방식: 카드를 보고 오른쪽(yes)으로 넘길 확률. */
export type Chooser = (card: QuickCard) => number;

/** chooser대로 n명이 끝까지 넘긴 결말·닮은 철학자 수. 같은 seed면 같은 결과(mulberry32). */
export function simulateQuick(
  quick: QuickTest,
  schools: Pick<School, "id">[],
  philosophers: Person[],
  n = 10000,
  chooser: Chooser = () => 0.5,
  seed = 1,
) {
  const rand = rng(seed);
  const people: Record<string, number> = Object.fromEntries(
    philosophers.map((p) => [p.id, 0]),
  );
  const endings: Record<string, number> = Object.fromEntries(
    quick.endings.map((e) => [e.id, 0]),
  );
  for (let i = 0; i < n; i++) {
    const swipes: Swipe[] = [];
    for (
      let next = walk(quick, swipes).next;
      next;
      next = walk(quick, swipes).next
    ) {
      swipes.push(rand() < chooser(next.card) ? "yes" : "no");
    }
    const r = quickResult(quick, schools, philosophers, swipes);
    people[r.top.id] += 1;
    endings[r.ending.id] += 1;
  }
  return { n, people, endings };
}

/** 그 결 점수를 더 주는 쪽으로 p 확률만큼 기우는 사람(같으면 반반). */
export function leaning(school: string, p = 0.8): Chooser {
  return (c) => {
    const y = c.yes.scores[school] ?? 0;
    const no = c.no.scores[school] ?? 0;
    return y === no ? 0.5 : y > no ? p : 1 - p;
  };
}

/** '그 사람처럼 답하기': 카드마다 철학자 성향과 더 맞는 쪽(점수 × 성향의 합이 큰 쪽, 같으면 오른쪽). 결정적. */
export function selfSwipes(quick: QuickTest, person: Person): Swipe[] {
  const fit = (scores: Record<string, number>) =>
    Object.entries(scores).reduce(
      (s, [id, v]) => s + v * (person.profile[id] ?? 0),
      0,
    );
  const swipes: Swipe[] = [];
  for (
    let next = walk(quick, swipes).next;
    next;
    next = walk(quick, swipes).next
  ) {
    swipes.push(
      fit(next.card.no.scores) > fit(next.card.yes.scores) ? "no" : "yes",
    );
  }
  return swipes;
}
