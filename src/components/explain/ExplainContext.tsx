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
 * Esc를 누르면 닫히면서 포커스가 그 패널을 연 버튼으로 돌아간다. 팝업 안의 설명이면 설명만 닫고 팝업은 그대로 둔다.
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
      // 팝업(<dialog>)이 열려 있는데 펼친 설명이 그 밖(뒤 페이지)에 있으면 건드리지 않는다 → Esc는 팝업을 닫는다.
      const panel = document.getElementById(openId);
      const dialogs = document.querySelectorAll("dialog[open]");
      const top = dialogs[dialogs.length - 1];
      if (top && !(panel && top.contains(panel))) return;
      // 설명만 닫고 Esc의 기본 동작(팝업 닫기, dialog cancel)은 막는다(QA 12/3: 설명과 팝업이 함께 닫히던 문제).
      e.preventDefault();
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
