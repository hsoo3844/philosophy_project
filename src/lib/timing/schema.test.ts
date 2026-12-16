import { describe, expect, it } from "vitest";
import quick from "../../../content/quick-test.json";
import test from "../../../content/test.json";
import { QUICK_CARD_IDS, QUICK_COMPLETE_PREFIX, QUICK_ENDING_IDS, timingItem } from "./schema";

/** 이지선다 시간 기록(12/16, docs/analytics.md): 카드 id·결말 id는 고정 목록에 있는 것만. */
describe("시간 기록 형식: 이지선다", () => {
  it("카드 id 19장(갈래 포함)·결말 id 62개, 29문항 id와 겹치지 않음, 대상 이름은 표 target 40자 안", () => {
    expect(QUICK_CARD_IDS.size).toBe(quick.stages.flatMap((s) => s.slots.flat()).length);
    expect(QUICK_ENDING_IDS.size).toBe(62);
    expect(QUICK_ENDING_IDS.size).toBe(quick.endings.length);
    for (const q of test.questions) expect(QUICK_CARD_IDS.has(q.id), q.id).toBe(false);
    for (const id of QUICK_ENDING_IDS) expect(`${QUICK_COMPLETE_PREFIX}${id}`.length).toBeLessThanOrEqual(40);
    for (const id of QUICK_CARD_IDS) expect(id.length).toBeLessThanOrEqual(40);
  });

  it("모든 카드 id·결말 id를 받는다", () => {
    for (const t of QUICK_CARD_IDS)
      expect(timingItem.safeParse({ e: "question_time", t, ms: 1200, pos: 1, changes: 0, revisit: false }).success, t).toBe(true);
    for (const id of QUICK_ENDING_IDS)
      expect(timingItem.safeParse({ e: "test_complete", t: `quick:${id}`, ms: 60000 }).success, id).toBe(true);
    expect(timingItem.safeParse({ e: "test_complete", t: "quick", ms: 60000 }).success).toBe(true);
    expect(timingItem.safeParse({ e: "page_time", t: "quick_result", ms: 1, scroll: 100 }).success).toBe(true);
    // 자세한 테스트는 그대로
    expect(timingItem.safeParse({ e: "test_complete", t: "full", ms: 1 }).success).toBe(true);
    expect(timingItem.safeParse({ e: "question_time", t: "t1", ms: 1, pos: 1, changes: 0, revisit: false }).success).toBe(true);
  });

  it("목록 밖 카드·결말, 답(고른 쪽)·닉네임 칸은 거절", () => {
    const bad: unknown[] = [
      { e: "question_time", t: "q0", ms: 1, pos: 1, changes: 0, revisit: false },
      { e: "question_time", t: "q1", ms: 1, pos: 1, changes: 0, revisit: false, side: "no" },
      { e: "test_complete", t: "quick:", ms: 1 },
      { e: "test_complete", t: "quick:mix-stoic:yes", ms: 1 },
      { e: "test_complete", t: "mix-stoic", ms: 1 },
      { e: "test_complete", t: "quick:mix-stoic", ms: 1, answers: "yynn" },
      { e: "page_time", t: "quick_result", ms: 1, nickname: "나" },
    ];
    for (const b of bad) expect(timingItem.safeParse(b).success, JSON.stringify(b)).toBe(false);
  });
});
