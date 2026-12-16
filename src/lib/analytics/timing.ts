/**
 * 활성 시간 측정(사용자 결정 12/9 "각 페이지 점유 시간·문항 응답 시간·테스트 전체 시간 기록").
 * 탭이 실제로 보이는 동안만 센다(document.visibilityState). 다른 탭·앱으로 가 있던 시간은 빼고,
 * 너무 긴 값(켜 두고 잊은 탭)은 MAX_ACTIVE_MS로 자른다. 무엇을 골랐는지·누구인지는 담지 않는다(시간만).
 * 이벤트 표와 각 값이 답하려는 질문: docs/analytics.md.
 */

/** 한 번에 보내는 활성 시간의 상한(30분). 넘으면 이 값으로 보낸다(= 켜 두고 잊은 탭). */
export const MAX_ACTIVE_MS = 30 * 60 * 1000;

/** 시계와 '탭이 숨었나'를 바꿔 끼울 수 있게(단위 테스트는 가짜 시계). */
export type Clock = { now: () => number; hidden: () => boolean };

export const browserClock: Clock = {
  now: () => performance.now(),
  hidden: () => typeof document !== "undefined" && document.visibilityState === "hidden",
};

/** 0 이상 정수 ms, 상한 MAX_ACTIVE_MS. */
export function clampMs(ms: number, max = MAX_ACTIVE_MS): number {
  if (!Number.isFinite(ms) || ms <= 0) return 0;
  return Math.min(Math.round(ms), max);
}

/**
 * 보이는 동안만 흐르는 스톱워치. 탭 표시가 바뀔 때 sync()를 부른다(watchVisibility가 대신 부름).
 * initial: 이전에 잰 값에서 이어 셀 때(테스트 도중 새로고침).
 */
export class ActiveTimer {
  private total: number;
  private since: number | null;

  constructor(
    private readonly clock: Clock = browserClock,
    initial = 0,
  ) {
    this.total = clampMs(initial);
    this.since = clock.hidden() ? null : clock.now();
  }

  /** 탭 표시 상태를 다시 읽어 숨었으면 멈추고, 보이면 다시 센다. */
  sync() {
    const hidden = this.clock.hidden();
    if (hidden && this.since !== null) {
      this.total += this.clock.now() - this.since;
      this.since = null;
    } else if (!hidden && this.since === null) {
      this.since = this.clock.now();
    }
  }

  /** 지금까지 보이던 시간(ms, 상한 적용). */
  elapsed(): number {
    const running = this.since === null ? 0 : this.clock.now() - this.since;
    return clampMs(this.total + running);
  }
}

/** visibilitychange마다 타이머들을 sync한다. 돌려받은 함수로 해제. */
export function watchVisibility(timers: () => (ActiveTimer | null | undefined)[]): () => void {
  const onChange = () => timers().forEach((t) => t?.sync());
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

/** 스크롤 구간(문서 전체에서 화면 아래끝이 닿은 곳, 25% 단위). 문서가 화면보다 짧으면 100. */
export type ScrollBucket = 0 | 25 | 50 | 75 | 100;
export function scrollBucket(scrollY: number, viewH: number, docH: number): ScrollBucket {
  if (docH <= 0 || docH <= viewH + 1) return 100;
  const ratio = (Math.max(0, scrollY) + viewH) / docH;
  if (ratio >= 0.98) return 100; // 마지막 몇 px(반올림·주소창)는 끝까지 본 것으로
  return (Math.floor(ratio * 4) * 25) as ScrollBucket;
}

/**
 * 경로 → page_time의 페이지 종류. 결과(/result/)는 ResultView가 스크롤 구간과 함께 따로 잰다(여기선 null).
 * 이지선다 결말(quick_result)은 주소가 /test/quick/ 그대로라 QuickFlow가 결말을 보일 때만 따로 잰다(여기선 null).
 * 측정하지 않는 화면(어드민·지인 검증·방침 등)도 null.
 */
export const PAGE_KINDS = ["home", "question", "test", "result", "quick_result", "myths", "philosophers", "philosopher", "concepts"] as const;
export type PageKind = (typeof PAGE_KINDS)[number];
export function pageKind(path: string): Exclude<PageKind, "result" | "quick_result"> | null {
  const p = path.endsWith("/") ? path : `${path}/`;
  if (p === "/") return "home";
  if (p.startsWith("/q/")) return "question";
  if (p === "/test/") return "test";
  if (p.startsWith("/myths/")) return "myths";
  if (p === "/philosophers/") return "philosophers";
  if (p.startsWith("/philosophers/")) return "philosopher";
  if (p.startsWith("/concepts/")) return "concepts";
  return null;
}

/** /api/timing 한 번에 보내는 최대 행 수(29문항 + 테스트 1 + 화면 몇 개가 한 번에 들어가게). */
export const TIMING_MAX_ITEMS = 40;
/** /api/timing 본문 최대 바이트(40행 × 약 90바이트). */
export const TIMING_MAX_BYTES = 4096;
