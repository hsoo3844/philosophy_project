"use client";

import { useExplain, whyButtonId } from "./ExplainContext";

/**
 * WhyButton이 여는 설명. 닫혀 있으면 hidden으로 두어 화면·스크린리더 모두에서 빠진다.
 * 내용은 HTML에 그대로 있어 자바스크립트 없이도 검색엔진이 읽는다.
 */
export function ExplainPanel({ id, children }: { id: string; children: React.ReactNode }) {
  const { openId } = useExplain();
  return (
    <div
      id={id}
      role="region"
      aria-labelledby={whyButtonId(id)}
      hidden={openId !== id}
      className="mt-2 rounded-lg border-l-2 border-accent bg-accent-soft px-3 py-2 text-sm leading-relaxed"
    >
      {children}
    </div>
  );
}
