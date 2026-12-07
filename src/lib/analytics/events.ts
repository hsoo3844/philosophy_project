import { onRandomResult } from "@/lib/scoring/random-result";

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
  // 개발용 랜덤 결과 화면(팝업 포함)에서는 아무것도 남기지 않는다(12/7)
  if (onRandomResult()) return;
  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  gtag?.("event", name, params);
  const counted = dailyCountName(name, params);
  if (counted) sendDailyCount(counted);
}

/**
 * 하루 합계 카운터(결정 9-c, 2026-12-04)에 셀 이름. 테스트 완주·결과 공유(링크·공유 창)·이미지 저장만.
 * 무엇을 골랐는지·누구인지는 보내지 않는다(이름 하나).
 */
export function dailyCountName<E extends keyof AnalyticsEvent>(name: E, params: AnalyticsEvent[E]): "test_complete" | "result_share" | "image_save" | null {
  if (name === "test_complete") return "test_complete";
  if (name === "share") {
    const p = params as AnalyticsEvent["share"];
    if (p.method === "image") return "image_save";
    if (p.target === "result") return "result_share";
  }
  return null;
}

/** D1이 연결된 배포(공감과 같은 NEXT_PUBLIC_EMPATHY=1)에서만 보낸다. 실패해도 화면에는 아무 영향 없음. */
const countEnabled = process.env.NEXT_PUBLIC_EMPATHY === "1";
function sendDailyCount(name: string) {
  if (!countEnabled) return;
  try {
    void fetch("/api/count", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name }),
      keepalive: true, // 테스트를 끝내자마자 결과로 이동해도 요청이 끊기지 않게
    }).catch(() => {});
  } catch {
    // 무시
  }
}

/**
 * 질문 열람 수(사용자 결정 2026-12-04: 홈 질문은 조회수 순). 질문 팝업·질문 페이지가 열릴 때 'q:<질문 id>' 하나만 보낸다.
 * 같은 탭에서 같은 질문을 다시 열면 보내지 않는다(sessionStorage, 저장소를 못 쓰면 이번 화면에서만 한 번).
 */
const sentViews = new Set<string>();
export function countQuestionView(id: string) {
  if (!countEnabled || sentViews.has(id)) return;
  sentViews.add(id);
  const key = `qv:${id}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    // 저장소를 못 쓰면 이 화면에서만 한 번
  }
  sendDailyCount(`q:${id}`);
}

/** 공유 링크에 붙이는 UTM. GA4가 유입 경로를 '결과 공유'로 묶어 보여준다. */
export function withShareUtm(href: string) {
  const url = new URL(href);
  url.searchParams.set("utm_source", "share");
  url.searchParams.set("utm_medium", "result_link");
  return url.toString();
}
