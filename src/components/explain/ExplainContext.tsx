"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from "react";
import { explainReducer } from "@/lib/explain/state";

type ExplainContextValue = {
  openId: string | null;
  toggle: (id: string) => void;
  close: () => void;
};

const ExplainContext = createContext<ExplainContextValue | null>(null);

/** 패널 id → 그 패널을 여닫는 버튼의 DOM id. */
export const whyButtonId = (panelId: string) => `${panelId}-why`;

/**
 * "왜?" 설명 패널을 화면 단위로 관리한다. 한 번에 하나만 열리고,
 * Esc를 누르면 닫히면서 포커스가 그 패널을 연 버튼으로 돌아간다.
 */
export function ExplainProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(explainReducer, { openId: null });
  const toggle = useCallback((id: string) => dispatch({ type: "toggle", id }), []);
  const close = useCallback(() => dispatch({ type: "close" }), []);

  useEffect(() => {
    const openId = state.openId;
    if (!openId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      dispatch({ type: "close" });
      document.getElementById(whyButtonId(openId))?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [state.openId]);

  const value = useMemo(() => ({ openId: state.openId, toggle, close }), [state.openId, toggle, close]);
  return <ExplainContext.Provider value={value}>{children}</ExplainContext.Provider>;
}

export function useExplain() {
  const ctx = useContext(ExplainContext);
  if (!ctx) throw new Error("ExplainProvider 안에서만 쓸 수 있다");
  return ctx;
}
