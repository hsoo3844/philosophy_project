import { z } from "zod";

/**
 * 정정 기록(content/corrections.json): 공개한 콘텐츠를 고친 내역을 그대로 공개한다(설명 가능성·정직성).
 * 공개용 문장만 담는다. 제보자 정보·PR 번호 같은 내부 정보는 넣지 않는다.
 * 대상이 배포 사이트에 보일 때만(공개 카드·공개 질문·공개된 철학자 페이지) 화면에 나온다(corrections-data.ts).
 * 이 파일은 브라우저 컴포넌트(카드 상세)도 쓰므로 콘텐츠 로딩(fs)을 불러오지 않는다.
 */
export const CORRECTION_KINDS = {
  original: "원문",
  translation: "번역",
  source: "출처",
  location: "위치",
  label: "인용 수준 라벨",
  hook: "굵은 한 줄",
  limits: "이 요약이 놓친 것",
  school: "생각의 결",
  schoolName: "생각의 결 이름",
  intro: "철학자 소개",
  merge: "질문 합침",
  profile: "성향 점수",
} as const;
export const CORRECTION_REASONS = {
  verification: "원문 대조",
  report: "독자 제보",
  review: "다시 검수",
  audit: "외부 점검(원문·출처 재검토)",
  "school-review": "외부 점검(학파 재검토)",
} as const;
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

/** "원문 · 인용 수준 라벨" */
export const kindsLabel = (k: Correction["kinds"]) => k.map((x) => CORRECTION_KINDS[x]).join(", ");
/** 머리줄의 이름표: "고친 것: 원문, 위치 · 이유: 원문 대조"(감사 3차: 날짜 뒤 낱말만 늘어놓으면 무엇인지 모름). */
export const correctionMeta = (x: Pick<Correction, "kinds" | "reason">) => `고친 것: ${kindsLabel(x.kinds)} · 이유: ${CORRECTION_REASONS[x.reason]}`;
