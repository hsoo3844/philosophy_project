"use client";

import { track, type ExplainKind } from "@/lib/analytics/events";
import { useExplain, whyButtonId } from "./ExplainContext";

type Props = {
  /** 이 버튼이 여닫는 ExplainPanel의 id. */
  panelId: string;
  /** "왜 이 관점에?"처럼 질문 형태로 쓴다. */
  children: React.ReactNode;
  kind: ExplainKind;
  card?: string;
};

/** "왜 ~?" 텍스트 버튼. 누르면 같은 panelId의 ExplainPanel을 연다. */
export function WhyButton({ panelId, children, kind, card }: Props) {
  const { openId, toggle } = useExplain();
  const open = openId === panelId;
  return (
    <button
      type="button"
      id={whyButtonId(panelId)}
      aria-expanded={open}
      aria-controls={panelId}
      onClick={() => {
        if (!open) track("explain_open", { kind, card });
        toggle(panelId);
      }}
      className="-my-2.5 inline-flex items-center gap-1 rounded py-2.5 text-xs text-accent underline decoration-dotted underline-offset-4 hover:decoration-solid"
    >
      {children}
      <span aria-hidden className="text-[0.7em]">
        {open ? "▲" : "▼"}
      </span>
    </button>
  );
}
