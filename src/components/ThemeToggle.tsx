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

/** 머리글의 테마 선택기: 기기 설정 / 밝게 / 어둡게. 기본은 기기 설정. */
export function ThemeToggle() {
  const current = useSyncExternalStore(subscribe, readTheme, () => "system" as Theme);
  const next = THEMES[(THEMES.indexOf(current) + 1) % THEMES.length];
  return (
    <>
      {/* 모바일: 44×44 아이콘 버튼 하나로 기기 설정 → 밝게 → 어둡게(지금 상태는 접근성 이름과 title로) */}
      <button
        type="button"
        onClick={() => setTheme(next)}
        aria-label={`화면 테마: ${THEME_LABELS[current]}. 누르면 ${THEME_LABELS[next]}`}
        title={`화면 테마: ${THEME_LABELS[current]}`}
        className="grid size-11 place-items-center rounded-full border border-line text-lg text-ink sm:hidden"
      >
        <span aria-hidden>{current === "light" ? "☀" : current === "dark" ? "☾" : "◐"}</span>
      </button>
    <div role="group" aria-label="화면 테마" className="hidden rounded-full border border-line p-0.5 text-xs sm:flex">
      {THEMES.map((t) => (
        <button
          key={t}
          type="button"
          aria-pressed={current === t}
          onClick={() => setTheme(t)}
          className="rounded-full px-2.5 py-1 text-muted hover:text-ink aria-pressed:bg-accent-soft aria-pressed:text-accent"
        >
          {THEME_LABELS[t]}
        </button>
      ))}
    </div>
    </>
  );
}
