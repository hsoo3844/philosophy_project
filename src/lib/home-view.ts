"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * 홈의 보기 방식·카테고리를 이 탭 동안 기억한다(사용자 요청 2026-12-02: 철학자 페이지에서 뒤로 가면 카드로 돌아가 불편).
 * sessionStorage라 새 탭·새 방문은 처음(카드·전체)부터. useSyncExternalStore로 읽어,
 * 뒤로 가기로 돌아올 때 첫 화면부터 저장된 보기가 나온다(정적 HTML·하이드레이션 때는 기본값).
 */
const listeners = new Set<() => void>();

function read(key: string) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

/** 컴포넌트 밖(머리글 메뉴 등)에서 값을 넣는다. 홈이 열려 있으면 바로 바뀐다. */
export function setSessionValue(key: string, v: string) {
  try {
    sessionStorage.setItem(key, v);
  } catch {
    // 저장이 막혀도 무시
  }
  listeners.forEach((l) => l());
}

export function useSessionState<T extends string>(key: string, fallback: T, allowed: readonly T[]) {
  const value = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => {
      const v = read(key);
      return v && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
    },
    () => fallback,
  );
  const set = useCallback(
    (v: T) => {
      try {
        sessionStorage.setItem(key, v);
      } catch {
        // 저장이 막혀도 화면은 바뀌게 한다(아래 알림으로 다시 읽어도 기본값)
      }
      listeners.forEach((l) => l());
    },
    [key],
  );
  return [value, set] as const;
}
