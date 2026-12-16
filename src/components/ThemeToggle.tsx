"use client";

import { useSyncExternalStore } from "react";
import { applyTheme, isTheme, THEME_KEY, THEME_LABELS, THEMES, type Theme } from "@/lib/theme";

const listeners = new Set<() => void>();

function readTheme(): Theme {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return isTheme(v) ? v : "system";
  } catch {
    return "system";
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  // 다른 탭에서 바꾼 것도 따라간다.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== THEME_KEY) return;
    applyTheme(readTheme());
    onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

function setTheme(theme: Theme) {
  try {
    if (theme === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, theme);
  } catch {
    // 저장이 막혀도 이번 방문에는 적용한다.
  }
  applyTheme(theme);
  listeners.forEach((l) => l());
}

/**
 * 머리글의 테마 버튼: 누를 때마다 기기 설정 → 밝게 → 어둡게(기본은 기기 설정, 11/30 결정).
 * 모든 화면 너비에서 44×44 버튼 하나(12/16 depth 점검 A8: 넓은 화면 3칸 → 하나, 머리글 요소 5 → 3).
 * 지금 상태는 아이콘·접근성 이름·title로 알린다.
 */
export function ThemeToggle() {
  const current = useSyncExternalStore(subscribe, readTheme, () => "system" as Theme);
  const next = THEMES[(THEMES.indexOf(current) + 1) % THEMES.length];
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={`화면 테마: ${THEME_LABELS[current]}. 누르면 ${THEME_LABELS[next]}`}
      title={`화면 테마: ${THEME_LABELS[current]}`}
      className="grid size-11 place-items-center rounded-full border border-line text-lg text-ink"
    >
      <span aria-hidden>{current === "light" ? "☀" : current === "dark" ? "☾" : "◐"}</span>
    </button>
  );
}
