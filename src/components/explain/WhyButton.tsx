"use client";

import { track, type ExplainKind } from "@/lib/analytics/events";
import { useExplain, whyButtonId } from "./ExplainContext";

type Props = {
  /** 문장 끝에 이어 붙는 "왜?"(홈 순서 안내·계산 방식·카드 순서)는 글자 모양 그대로. 홀로 놓이면 조용한 버튼(기본). */
  inline?: boolean;
  /** 이 버튼이 여닫는 ExplainPanel의 id. */
  panelId: string;
  /** 명사 1~2단어(이유·계산·기준·한계·원어 등, 12/11 사용자 "질문형 라벨 금지"). 같은 역할은 사이트 전체에서 같은 낱말. */
  children: React.ReactNode;
  kind: ExplainKind;
  card?: string;
};

/** 펼침 버튼(옛 "왜 ~?"). 누르면 같은 panelId의 ExplainPanel을 연다. 홀로 놓이면 조용한 버튼(btn-quiet), 문장 끝이면 inline 글자. */
export function WhyButton({ panelId, children, kind, card, inline = false }: Props) {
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
      className={
        inline
          ? "-my-2.5 inline-flex items-center gap-1 rounded py-2.5 text-xs text-accent underline decoration-dotted underline-offset-4 hover:decoration-solid"
          : "btn-quiet -my-2.5 max-w-full"
      }
    >
      {inline ? (
        <>
          {children}
          <span aria-hidden className="text-[0.7em]">
            {open ? "▲" : "▼"}
          </span>
        </>
      ) : (
        <span className="btn-quiet-face max-w-full whitespace-normal text-left">
          <span>{children}</span>
          <span aria-hidden className="btn-quiet-mark text-[0.625rem]">
            {open ? "▲" : "▼"}
          </span>
        </span>
      )}
    </button>
  );
}
