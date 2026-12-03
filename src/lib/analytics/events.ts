/**
 * GA4 이벤트 래퍼. 이벤트 이름과 파라미터는 이 타입으로만 정한다(오타 방지).
 * gtag는 NEXT_PUBLIC_GA_ID가 있을 때만 붙는다(components/Analytics.tsx). 없으면 아무것도 하지 않는다.
 * 3/15 지표 점검에 쓰는 이벤트 7개.
 */
export type ExplainKind =
  | "axis"
  | "quote_type"
  | "sort"
  | "excerpt"
  | "result_bar"
  | "result_order"
  | "match"
  | "opposite"
  | "empathy"
  | "consent"
  | "method"
  | "claim"
  | "style"
  | "daily"
  | "correction"
  | "practice"
  | "ask"
  | "opposite_word"
  | "crisis";

export type AnalyticsEvent = {
  /** 쟁점 화면을 봤다. */
  question_view: { question: string };
  /** 카드 상세를 펼쳤다. */
  card_open: { card: string };
  /** "왜?" 설명을 열었다. kind = 무엇에 대한 설명인지. */
  explain_open: { kind: ExplainKind; card?: string };
  /** 테스트 첫 문항에 답했다. */
  test_start: Record<string, never>;
  /** 테스트를 끝내고 결과로 갔다. */
  test_complete: { top: string };
  /** 결과를 공유했다. */
  share: { method: "link_copy" | "web_share" | "image"; target: "result" | "test"; school: string };
  /** 공감 버튼을 눌렀다. */
  empathy: { card: string; kind: "near" | "far" };
};

type Gtag = (command: "event", name: string, params: Record<string, unknown>) => void;

export function track<E extends keyof AnalyticsEvent>(name: E, params: AnalyticsEvent[E]) {
  if (typeof window === "undefined") return;
  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  gtag?.("event", name, params);
}

/** 공유 링크에 붙이는 UTM. GA4가 유입 경로를 '결과 공유'로 묶어 보여준다. */
export function withShareUtm(href: string) {
  const url = new URL(href);
  url.searchParams.set("utm_source", "share");
  url.searchParams.set("utm_medium", "result_link");
  return url.toString();
}
