import { ITEMS } from "./look";
import { POSES } from "./poses";
import type { School } from "@/lib/content/schema";
import { allCards, endingId, walk, type Swipe } from "./flow";
import { QUICK_LIMITS, actionText, type QuickTest } from "./schema";

/**
 * 1단계 테스트 최소 검사(npm run check:content):
 * id 겹침 · 결 id · 한쪽 점수 합 2 · 글자 수 · 갈래(`if`는 앞 카드가 켜는 플래그, 자리의 마지막은 기본 카드) · 결말(일반 56 + 히든)이 빠짐없이 ·
 * 모든 카드가 어떤 길로든 나올 수 있는지.
 */
export function validateQuickTest(
  quick: QuickTest,
  schools: Pick<School, "id">[],
): string[] {
  const errors: string[] = [];
  const f = "content/quick-test.json";
  const schoolIds = new Set(schools.map((s) => s.id));
  const seen = new Set<string>();
  const setFlags = new Set(
    allCards(quick).flatMap((c) => [
      ...(c.yes.sets ?? []),
      ...(c.no.sets ?? []),
    ]),
  );

  for (const s of quick.stages) {
    for (const [i, slot] of s.slots.entries()) {
      slot.forEach((c, j) => {
        const last = j === slot.length - 1;
        if (last && c.if)
          errors.push(
            `${f} ${c.id}: 자리의 마지막 카드는 기본 카드라 if를 두지 않는다`,
          );
        if (!last && !c.if)
          errors.push(
            `${f} ${c.id}: 갈래 카드(마지막이 아닌 카드)에는 if가 필요하다`,
          );
        if (c.if && !setFlags.has(c.if))
          errors.push(`${f} ${c.id}: if '${c.if}'를 켜는 카드가 없음`);
      });
      if (slot.length === 0)
        errors.push(`${f} ${s.id} ${i + 1}번째 자리: 카드 없음`);
    }
  }
  for (const c of allCards(quick)) {
    if (seen.has(c.id)) errors.push(`${f}: 카드 id 겹침 ${c.id}`);
    seen.add(c.id);
    if (c.text.length > QUICK_LIMITS.text)
      errors.push(
        `${f} ${c.id}: 카드 문장 ${c.text.length}자(최대 ${QUICK_LIMITS.text})`,
      );
    for (const sw of ["yes", "no"] as const) {
      const side = c[sw];
      const sum = Object.values(side.scores).reduce((a, b) => a + b, 0);
      if (sum !== 2)
        errors.push(`${f} ${c.id}.${sw}: 점수 합 ${sum}(2여야 함)`);
      for (const k of Object.keys(side.scores))
        if (!schoolIds.has(k))
          errors.push(`${f} ${c.id}.${sw}: 모르는 결 ${k}`);
      const lk = Object.entries(side.look);
      if (!lk.length) errors.push(`${f} ${c.id}.${sw}: look(캐릭터 흔적) 없음`);
      for (const [slot, item] of lk) {
        const known = (ITEMS as Record<string, Record<string, string>>)[slot];
        if (!known) errors.push(`${f} ${c.id}.${sw}: 모르는 부위 ${slot}`);
        else if (!(item in known))
          errors.push(`${f} ${c.id}.${sw}: ${slot}에 모르는 아이템 ${item}`);
      }
      if (!POSES[side.pose])
        errors.push(`${f} ${c.id}.${sw}: 모르는 몸짓 ${side.pose}`);
      const a = actionText(side.action).length;
      if (side.action.split(" / ").length > 2 || /\/(?! )|(?<! )\//.test(side.action))
        errors.push(`${f} ${c.id}.${sw}: 줄 나눔 표시는 ' / ' 하나까지`);
      if (a < QUICK_LIMITS.actionMin || a > QUICK_LIMITS.action)
        errors.push(
          `${f} ${c.id}.${sw}: 행동 ${a}자(${QUICK_LIMITS.actionMin}~${QUICK_LIMITS.action}자)`,
        );
      if (side.story.length > QUICK_LIMITS.story)
        errors.push(
          `${f} ${c.id}.${sw}: 이야기 ${side.story.length}자(최대 ${QUICK_LIMITS.story})`,
        );
    }
  }
  // 결말: 일반 56개(mix 7 · lean 42 · deep 7)와 히든이 빠짐없이, 남는 것 없이
  const want = new Set<string>(quick.hidden.map((h) => h.id));
  for (const a of schoolIds) {
    want.add(endingId("mix", a));
    want.add(endingId("deep", a));
    for (const b of schoolIds) if (a !== b) want.add(endingId("lean", a, b));
  }
  const have = quick.endings.map((e) => e.id);
  if (new Set(have).size !== have.length) errors.push(`${f}: 결말 id 겹침`);
  for (const w of want)
    if (!have.includes(w)) errors.push(`${f}: 결말 없음 ${w}`);
  for (const h of have)
    if (!want.has(h)) errors.push(`${f}: 쓰이지 않는 결말 ${h}`);
  for (const e of quick.endings) {
    if (e.title.length > QUICK_LIMITS.endingTitle)
      errors.push(
        `${f} 결말 ${e.id}: 제목 ${e.title.length}자(최대 ${QUICK_LIMITS.endingTitle})`,
      );
    if (e.story.length > QUICK_LIMITS.endingStory)
      errors.push(
        `${f} 결말 ${e.id}: 이야기 ${e.story.length}자(최대 ${QUICK_LIMITS.endingStory})`,
      );
  }
  const cardIds = new Set(allCards(quick).map((c) => c.id));
  for (const h of quick.hidden) {
    if (h.rule.type === "path")
      for (const c of Object.keys(h.rule.swipes))
        if (!cardIds.has(c)) errors.push(`${f} 히든 ${h.id}: 없는 카드 ${c}`);
  }
  if (quick.tiers.lean >= quick.tiers.deep)
    errors.push(`${f}: tiers.lean은 tiers.deep보다 작아야 한다`);
  // 모든 길을 다 돌아 나오지 않는 카드 찾기(자리 수 15면 2^15 = 3만여 가지라 충분히 빠르다)
  const reached = new Set<string>();
  const go = (swipes: Swipe[]) => {
    const { next } = walk(quick, swipes);
    if (!next) return;
    reached.add(next.card.id);
    go([...swipes, "yes"]);
    go([...swipes, "no"]);
  };
  go([]);
  for (const c of allCards(quick))
    if (!reached.has(c.id))
      errors.push(`${f} ${c.id}: 어떤 길로도 나오지 않는 카드`);
  return errors;
}
