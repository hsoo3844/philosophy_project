/**
 * 정정 기록의 이름표(낱말·머리줄). 브라우저 컴포넌트(카드 상세)가 쓰므로 zod를 불러오지 않는다
 * (성능 2026-12-04: corrections.ts의 zod 스키마가 카드 상세를 통해 홈 JS에 약 34KB(gzip) 실려 갔다). 스키마는 corrections.ts.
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

export type CorrectionKind = keyof typeof CORRECTION_KINDS;
export type CorrectionReason = keyof typeof CORRECTION_REASONS;

/** "원문 · 인용 수준 라벨" */
export const kindsLabel = (k: readonly CorrectionKind[]) => k.map((x) => CORRECTION_KINDS[x]).join(", ");
/** 머리줄의 이름표: "고친 것: 원문, 위치 · 이유: 원문 대조"(감사 3차: 날짜 뒤 낱말만 늘어놓으면 무엇인지 모름). */
export const correctionMeta = (x: { kinds: readonly CorrectionKind[]; reason: CorrectionReason }) =>
  `고친 것: ${kindsLabel(x.kinds)} · 이유: ${CORRECTION_REASONS[x.reason]}`;
