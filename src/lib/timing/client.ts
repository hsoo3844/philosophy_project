/**
 * 시간 기록을 우리 D1로 보낸다(사용자 승인 2026-12-09, API src/lib/timing/handler.ts, 표 docs/analytics.md).
 * GA4로는 보내지 않는다(track()과 별개). 실패해도 화면에는 아무 영향 없음.
 *  - 문항 시간은 모아 두었다가 테스트가 끝날 때·탭이 숨을 때·화면을 떠날 때(pagehide) 한 번에 sendBeacon.
 *  - 화면 시간·테스트 전체 시간은 떠나는 순간에 생기므로 바로 보낸다(모아 둔 문항 시간과 함께).
 *  - 랜덤 결과 화면에서는 보내지 않는다. D1이 붙은 빌드(공감과 같은 NEXT_PUBLIC_EMPATHY=1)에서만.
 */
import { onRandomResult } from "@/lib/scoring/random-result";
import { TIMING_MAX_BYTES, TIMING_MAX_ITEMS } from "@/lib/analytics/timing";
import type { TimingItem } from "./schema";

/**
 * 표본 비율(0~1). 보낼 화면을 문서를 열 때 한 번 정한다.
 * 기본 1.0(모두). D1 무료 한도(하루 쓰기 10만 행)에 가까워지면 낮춘다(예: 0.25 = 4번 중 1번). 근거·계산은 docs/analytics.md.
 */
export const TIMING_SAMPLE_RATE = 1;

const enabled = process.env.NEXT_PUBLIC_EMPATHY === "1";
const sampled = typeof window !== "undefined" && Math.random() < TIMING_SAMPLE_RATE;

let queue: TimingItem[] = [];
let queueRun: string | undefined;

/** 테스트 회차마다 새로 만드는 무작위 값(16자리 16진수). 다른 기록·기기·결과와 잇지 않는다. */
export function newRun(): string {
  const a = crypto.getRandomValues(new Uint8Array(8));
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** 보낼 본문들로 나눈다(묶음마다 TIMING_MAX_ITEMS개·TIMING_MAX_BYTES 이하). 순수 함수. */
export function timingBodies(items: TimingItem[], run?: string): string[] {
  const out: string[] = [];
  let chunk: TimingItem[] = [];
  const body = (xs: TimingItem[]) => JSON.stringify(run ? { run, items: xs } : { items: xs });
  for (const x of items) {
    const next = [...chunk, x];
    if (chunk.length > 0 && (next.length > TIMING_MAX_ITEMS || body(next).length > TIMING_MAX_BYTES)) {
      out.push(body(chunk));
      chunk = [x];
    } else chunk = next;
  }
  if (chunk.length > 0) out.push(body(chunk));
  return out;
}

function send(body: string) {
  try {
    // 문자열이면 text/plain이라 미리 확인 요청(preflight) 없이 나간다. API는 본문을 JSON으로 읽는다.
    if (navigator.sendBeacon?.("/api/timing", body)) return;
    void fetch("/api/timing", { method: "POST", body, keepalive: true }).catch(() => {});
  } catch {
    // 무시
  }
}

/** 모아 둔 기록을 보낸다. */
export function flushTiming() {
  if (queue.length === 0) return;
  const items = queue;
  const run = queueRun;
  queue = [];
  queueRun = undefined;
  for (const b of timingBodies(items, run)) send(b);
}

/**
 * 기록 하나를 넣는다. run: 테스트 문항·전체 시간에만. now: 떠나는 순간의 기록이라 바로 보냄.
 */
export function logTiming(item: TimingItem, opts: { run?: string; now?: boolean } = {}) {
  if (!enabled || !sampled || typeof window === "undefined" || onRandomResult()) return;
  if (opts.run && queueRun && opts.run !== queueRun) flushTiming();
  if (opts.run) queueRun = opts.run;
  queue.push(item);
  if (opts.now || queue.length >= TIMING_MAX_ITEMS) flushTiming();
}

if (typeof window !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushTiming();
  });
  window.addEventListener("pagehide", flushTiming);
}
