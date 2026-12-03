"use client";

import { useSyncExternalStore } from "react";

/**
 * 테스트를 마친 사람의 홈(디자인 리뷰 12/3): 결과 화면의 '홈으로'가 `/#me=<철학자id>`로 온다.
 * 해시라 서버·통계로 가지 않고, 저장(localStorage)도 하지 않는다. 해시가 없으면 홈은 그대로.
 * - me: 해시의 철학자 id(서버 렌더·하이드레이션 중에는 null)
 * - 필터: 띠를 누르면 카드 넘기기가 그 철학자 카드만 보인다(이 페이지에 있는 동안만)
 */

const ME_RE = /(?:^#|&)me=([a-z0-9-]+)/;

/** "#me=kant" → "kant". 없으면 null. */
export function meFromHash(hash: string): string | null {
  return ME_RE.exec(hash)?.[1] ?? null;
}

let filter = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function subscribe(onChange: () => void) {
  subs.add(onChange);
  window.addEventListener("hashchange", onChange);
  // 다른 페이지에서 Link로 왔을 때 주소가 그린 뒤에 바뀔 수 있어 한 번 더 읽는다(hashchange가 안 뜸)
  const raf = requestAnimationFrame(onChange);
  return () => {
    subs.delete(onChange);
    window.removeEventListener("hashchange", onChange);
    cancelAnimationFrame(raf);
  };
}

export function useMe(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => meFromHash(window.location.hash),
    () => null,
  );
}

export function useMeFilter(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => filter,
    () => false,
  );
}

export function setMeFilter(on: boolean) {
  if (filter === on) return;
  filter = on;
  emit();
}

/** 띠의 닫기: 해시를 지우고(뒤로 가기 기록은 남기지 않음) 필터도 끈다. */
export function clearMe() {
  filter = false;
  history.replaceState(history.state, "", window.location.pathname + window.location.search);
  emit();
}

/** 받침에 따라 '이/가'(칸트가, 플라톤이). 한글이 아니면 '가'. */
export function subjectParticle(name: string): string {
  const c = name.charCodeAt(name.length - 1) - 0xac00;
  return c >= 0 && c <= 11171 && c % 28 !== 0 ? "이" : "가";
}
