/**
 * 시간 기록(/api/timing) 본문 형식. 화면(src/lib/timing/client.ts)과 API(handler.ts)가 같은 정의를 쓴다.
 * 받는 것: 이벤트 이름·대상 id·활성 시간(ms)·테스트 회차 무작위 값(run)·문항 순번·바꾼 횟수·되돌아옴·스크롤 구간.
 * 받지 않는 것: 고른 답, 닉네임, 결과 주소, 기기·브라우저 정보.
 */
import { z } from "zod";
import test from "../../../content/test.json";
import { MAX_ACTIVE_MS, PAGE_KINDS } from "../analytics/timing";

/** 한 번에 보내는 최대 행 수(29문항 + 테스트 1 + 화면 몇 개가 한 번에 들어가게). */
export const TIMING_MAX_ITEMS = 40;
/** 본문 최대 바이트(40행 × 약 90바이트). */
export const TIMING_MAX_BYTES = 4096;

const QUESTION_IDS = new Set((test as { questions: { id: string }[] }).questions.map((q) => q.id));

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
    // 지금은 2단계(29문항) 문항 id만. 1단계 테스트를 합칠 때 그 카드 id를 더한다(docs/analytics.md)
    t: z.string().refine((id) => QUESTION_IDS.has(id)),
    ms,
    pos: z.number().int().min(1).max(100),
    changes: z.number().int().min(0).max(50),
    revisit: z.boolean(),
  }),
  z.strictObject({ e: z.literal("test_complete"), t: z.literal("full"), ms }),
]);
export type TimingItem = z.infer<typeof timingItem>;

export const timingBody = z.strictObject({
  run: z.string().regex(/^[0-9a-f]{16}$/).optional(),
  items: z.array(timingItem).min(1).max(TIMING_MAX_ITEMS),
});
export type TimingBody = z.infer<typeof timingBody>;
