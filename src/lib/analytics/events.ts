/**
 * GA4 이벤트 래퍼. 이벤트 이름과 파라미터는 이 타입으로만 정한다(오타 방지).
 * gtag 연결과 나머지 이벤트는 M6에서 붙인다. 지금은 gtag가 없으면 아무것도 하지 않는다.
 */
export type ExplainKind =
  | "axis"
  | "quote_type"
  | "sort"
  | "excerpt"
  | "result_bar"
  | "result_order"
  | "match"
  | "opposite";

export type AnalyticsEvent = {
  /** "왜?" 설명을 연 횟수. kind = 무엇에 대한 설명인지. */
  explain_open: { kind: ExplainKind; card?: string };
};

type Gtag = (command: "event", name: string, params: Record<string, unknown>) => void;

export function track<E extends keyof AnalyticsEvent>(name: E, params: AnalyticsEvent[E]) {
  if (typeof window === "undefined") return;
  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  gtag?.("event", name, params);
}
