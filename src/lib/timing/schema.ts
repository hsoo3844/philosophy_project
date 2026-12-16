/**
 * 시간 기록(/api/timing) 본문 형식. 화면(src/lib/timing/client.ts)과 API(handler.ts)가 같은 정의를 쓴다.
 * 받는 것: 이벤트 이름·대상 id·활성 시간(ms)·테스트 회차 무작위 값(run)·문항 순번·바꾼 횟수·되돌아옴·스크롤 구간.
 * 받지 않는 것: 고른 답, 닉네임, 결과 주소, 기기·브라우저 정보.
 * 이지선다(/test/quick/, 12/16): 카드 시간은 question_time(t = 카드 id), 완주는 test_complete(t = "quick", 결말 id를 켜면 "quick:<결말 id>"),
 * 결말 화면은 page_time(t = quick_result). 카드 id·결말 id는 content/quick-test.json에 있는 것만 받는다.
 */
import { z } from "zod";
import test from "../../../content/test.json";
import quick from "../../../content/quick-test.json";
import { MAX_ACTIVE_MS, PAGE_KINDS, TIMING_MAX_BYTES, TIMING_MAX_ITEMS } from "../analytics/timing";

// 상한은 화면 코드가 이 파일(content/test.json 전체를 읽음)을 번들에 싣지 않게 analytics/timing.ts에 둔다.
export { TIMING_MAX_BYTES, TIMING_MAX_ITEMS };

const QUESTION_IDS = new Set((test as { questions: { id: string }[] }).questions.map((q) => q.id));

type QuickIds = { stages: { slots: { id: string }[][] }[]; endings: { id: string }[] };
/** 이지선다 카드 id(갈래 카드 포함 19장). 29문항 id(t1~)와 겹치지 않는다(단위 테스트). */
export const QUICK_CARD_IDS = new Set((quick as QuickIds).stages.flatMap((s) => s.slots.flat().map((c) => c.id)));
/** 이지선다 결말 id(62개 고정: 섞인 7·뚜렷한 42·짙은 7·히든 6). */
export const QUICK_ENDING_IDS = new Set((quick as QuickIds).endings.map((e) => e.id));
/** test_complete의 이지선다 대상 이름: "quick:<결말 id>"(최대 32자, 표 target 40자 안). */
export const QUICK_COMPLETE_PREFIX = "quick:";

const ms = z.number().int().min(0).max(MAX_ACTIVE_MS);

export const timingItem = z.discriminatedUnion("e", [
  z.strictObject({
    e: z.literal("page_time"),
    t: z.enum(PAGE_KINDS),
    ms,
    scroll: z.union([z.literal(0), z.literal(25), z.literal(50), z.literal(75), z.literal(100)]).optional(),
  }),
  z.strictObject({
    e: z.literal("question_time"),
    // 자세한 테스트(29문항) 문항 id 또는 이지선다 카드 id. 이지선다: changes는 늘 0(카드는 넘기면 끝), revisit은 '이전 카드'로 돌아와 다시 넘긴 카드
    t: z.string().refine((id) => QUESTION_IDS.has(id) || QUICK_CARD_IDS.has(id)),
    ms,
    pos: z.number().int().min(1).max(100),
    changes: z.number().int().min(0).max(50),
    revisit: z.boolean(),
  }),
  z.strictObject({
    e: z.literal("test_complete"),
    // full = 자세한 테스트, quick = 이지선다, quick:<결말 id> = 이지선다 + 닿은 결말(QuickFlow QUICK_ENDING_TIMING을 켰을 때)
    t: z.union([
      z.literal("full"),
      z.literal("quick"),
      z.string().refine((t) => t.startsWith(QUICK_COMPLETE_PREFIX) && QUICK_ENDING_IDS.has(t.slice(QUICK_COMPLETE_PREFIX.length))),
    ]),
    ms,
  }),
]);
export type TimingItem = z.infer<typeof timingItem>;

export const timingBody = z.strictObject({
  run: z.string().regex(/^[0-9a-f]{16}$/).optional(),
  items: z.array(timingItem).min(1).max(TIMING_MAX_ITEMS),
});
export type TimingBody = z.infer<typeof timingBody>;
