import { z } from "zod";
import { CORRECTION_KINDS, CORRECTION_REASONS } from "./corrections-label";

export { CORRECTION_KINDS, CORRECTION_REASONS, correctionMeta, kindsLabel } from "./corrections-label";

/**
 * 정정 기록(content/corrections.json): 공개한 콘텐츠를 고친 내역을 그대로 공개한다(설명 가능성·정직성).
 * 공개용 문장만 담는다. 제보자 정보·PR 번호 같은 내부 정보는 넣지 않는다.
 * 대상이 배포 사이트에 보일 때만(공개 카드·공개 질문·공개된 철학자 페이지) 화면에 나온다(corrections-data.ts).
 * 이 파일은 콘텐츠 로딩(fs)을 불러오지 않는다. 브라우저 컴포넌트는 zod가 없는 corrections-label.ts에서 이름표를 가져온다.
 */
export const CORRECTION_SUMMARY_MAX = 160;

const kinds = Object.keys(CORRECTION_KINDS) as [keyof typeof CORRECTION_KINDS, ...(keyof typeof CORRECTION_KINDS)[]];
const reasons = Object.keys(CORRECTION_REASONS) as [keyof typeof CORRECTION_REASONS, ...(keyof typeof CORRECTION_REASONS)[]];

export const correctionSchema = z.strictObject({
  date: z.iso.date(),
  /** school: 생각의 결 하나(id) 또는 7가지 모두("all"). */
  target: z.strictObject({ type: z.enum(["card", "philosopher", "question", "school"]), id: z.string().min(1) }),
  kinds: z.array(z.enum(kinds)).min(1),
  summary: z.string().min(1).max(CORRECTION_SUMMARY_MAX),
  reason: z.enum(reasons),
});
export const correctionsSchema = z.array(correctionSchema);

export type Correction = z.infer<typeof correctionSchema>;
/** 카드 상세에 보이는 정정(대상은 그 카드라 뺀다). */
export type CardCorrection = Omit<Correction, "target">;

/** 카드 id → 그 카드의 정정(최신순). 질문 상세(쟁점 페이지·홈 팝업 JSON)에 넘긴다. */
export function cardCorrections(list: Correction[], cardIds: string[]): Record<string, CardCorrection[]> {
  const out: Record<string, CardCorrection[]> = {};
  for (const { target, ...rest } of list) {
    if (target.type === "card" && cardIds.includes(target.id)) (out[target.id] ??= []).push(rest);
  }
  return out;
}
