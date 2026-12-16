"use client";

import { useSyncExternalStore } from "react";
import { josaOnly } from "@/lib/ko/josa";

/**
 * 테스트를 마친 사람의 홈(디자인 리뷰 12/3): 결과 화면의 '홈으로'가 `/#me=<철학자id>`로 온다.
 * 해시라 서버·통계로 가지 않고, 저장(localStorage)도 하지 않는다. 해시가 없으면 홈은 그대로.
 * - me: 해시의 철학자 id(서버 렌더·하이드레이션 중에는 null)
 * - 필터: `#me`로 오면 처음부터 카드 넘기기가 그 철학자 카드만 보인다(점검 12/16 A1, 예전엔 띠를 한 번 더 눌러야 했음).
 *   카테고리 팝업에서 다른 카테고리를 고르면 그 철학자에 한해 꺼지고, 띠의 ×는 해시를 지워 전체로 돌아간다.
 */

const ME_RE = /(?:^#|&)me=([a-z0-9-]+)/;

/** "#me=kant" → "kant". 없으면 null. */
export function meFromHash(hash: string): string | null {
  return ME_RE.exec(hash)?.[1] ?? null;
}

/** 필터를 끈 철학자 id(카테고리 팝업에서 다른 카테고리를 고름). 다른 철학자 결과로 새로 오면 다시 켜진 채로 시작한다. */
let offFor: string | null = null;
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
    () => offFor === null || offFor !== meFromHash(window.location.hash),
    () => false,
  );
}

export function setMeFilter(on: boolean) {
  const next = on ? null : meFromHash(window.location.hash);
  if (offFor === next) return;
  offFor = next;
  emit();
}

/** 띠의 닫기: 해시를 지우고(뒤로 가기 기록은 남기지 않음) 전체 카드로 돌아간다. */
export function clearMe() {
  offFor = null;
  history.replaceState(history.state, "", window.location.pathname + window.location.search);
  emit();
}

/** 받침에 따라 '이/가'(칸트가, 플라톤이, 정약용(다산)이). 공용 josa 규칙(닫는 괄호 앞 글자로 판단)을 따른다. */
export function subjectParticle(name: string): string {
  return josaOnly(name, "이");
}
