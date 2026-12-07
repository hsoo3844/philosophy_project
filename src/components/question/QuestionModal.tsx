"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TrackQuestionView } from "@/components/TrackView";
import { useScrollLock } from "@/lib/scroll-lock";
import { LazyQuestionDetail, loadQuestion } from "./LazyQuestionDetail";

type Props = {
  questionId: string;
  /** 팝업 대신 열 페이지(/q/[id]/). 새 탭·자바스크립트 없음·링크 복사는 이 주소로. */
  href: string;
  /** 홈의 질문 카드(누르는 곳). */
  trigger: React.ReactNode;
  triggerClassName: string;
  /** 질문 제목. 내용을 받는 동안 팝업 제목으로 먼저 보인다. */
  title: string;
  /** 홈 카드 넘기기의 로빙 tabindex(지금 카드만 0, 나머지 -1). 없으면 기본. */
  tabIndex?: number;
};

/**
 * 홈에서 질문 카드를 누르면 페이지를 옮기지 않고 상세를 팝업으로 연다(사용자 요청 2026-12-02).
 * - 주소는 /q/[id]/로 바꿔 둔다: 그대로 복사해 공유하면 받은 사람은 쟁점 페이지가 열린다.
 * - 뒤로 가기·Esc·바깥 누르기·닫기 버튼으로 닫힌다. 포커스 가두기는 <dialog>가 한다.
 * - Ctrl/⌘/가운데 클릭은 그대로 새 탭으로.
 * - 내용은 열 때 질문별 JSON으로 받아 그린다(홈 HTML·DOM을 줄이려고, 외부 감사 2026-12-03). 닫으면 내용을 내린다.
 *   카드에 마우스를 올리거나 누르기 시작하면 미리 받아 두어 대개 바로 열린다.
 */
export function QuestionModal({ questionId, href, trigger, triggerClassName, title, tabIndex }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const pushed = useRef(false);
  const [open, setOpen] = useState(false);

  const hide = useCallback(() => {
    ref.current?.close();
    pushed.current = false;
    setOpen(false);
  }, []);

  // 열린 동안 뒤 페이지 스크롤 잠금. 팝업 안 링크로 옮겨 가 내려갈 때도 풀린다(12/7 신고)
  useScrollLock(open);

  // 닫기 요청: 주소를 바꿔 열었으면 뒤로 가기로 닫는다(popstate에서 hide). 그래야 기록이 쌓이지 않는다.
  const requestClose = useCallback(() => {
    if (pushed.current) window.history.back();
    else hide();
  }, [hide]);

  useEffect(() => {
    const onPop = () => {
      if (ref.current?.open) hide();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [hide]);

  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    window.history.pushState(window.history.state, "", href);
    pushed.current = true;
    ref.current?.showModal();
    ref.current?.scrollTo(0, 0);
    setOpen(true);
  };

  return (
    <>
      <a
        href={href}
        onClick={onClick}
        onPointerEnter={(e) => e.pointerType === "mouse" && void loadQuestion(questionId).catch(() => {})}
        onPointerDown={() => void loadQuestion(questionId).catch(() => {})}
        className={triggerClassName}
        tabIndex={tabIndex}
      >
        {trigger}
      </a>
      <dialog
        ref={ref}
        aria-labelledby={`q-${questionId}-title`}
        onCancel={(e) => {
          e.preventDefault(); // Esc: 기록과 함께 닫는다
          // 팝업 안에 펼친 '왜?' 설명이 있으면 이번 Esc는 설명만 닫는다(ExplainProvider가 처리). QA 12/3
          if (ref.current?.querySelector("[role=region]:not([hidden])")) return;
          requestClose();
        }}
        onClick={(e) => {
          if (e.target === ref.current) requestClose(); // 바깥(배경) 누르기
        }}
        className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-bg p-0 text-ink backdrop:bg-black/50 sm:m-auto sm:h-auto sm:max-h-[90dvh] sm:max-w-3xl sm:rounded-2xl sm:border sm:border-line"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-bg/95 px-4 py-1 backdrop-blur sm:px-6">
          <a href={href} className="btn-quiet">
            <span className="btn-quiet-face">
              페이지로 열기
              <span aria-hidden className="btn-quiet-mark">
                ›
              </span>
            </span>
          </a>
          <button
            type="button"
            onClick={requestClose}
            className="min-h-11 rounded-lg px-4 text-sm font-semibold text-muted hover:bg-surface hover:text-ink"
          >
            닫기 <span aria-hidden>✕</span>
          </button>
        </div>
        <div className="px-4 pb-10 pt-5 sm:px-6">
          {open && (
            <>
              <TrackQuestionView question={questionId} />
              <LazyQuestionDetail questionId={questionId} title={title} href={href} />
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
