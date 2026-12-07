"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useScrollLock } from "@/lib/scroll-lock";

/**
 * 주소를 바꿔 여는 화면 전체 팝업(<dialog>)의 공통 동작. 홈 질문 팝업(QuestionModal)과 결과 화면 팝업(12/7)이 같이 쓴다.
 * - 열 때 주소를 그 페이지 주소(/q/<id>/, /philosophers/<id>/)로 바꿔 둔다(pushState). 복사해 공유하면 받은 사람은 그 페이지가 열린다.
 * - 뒤로 가기·Esc·바깥 누르기·닫기 버튼으로 닫힌다. 주소를 바꿔 열었으면 닫기도 뒤로 가기로(기록이 쌓이지 않게).
 * - 포커스 가두기와 닫은 뒤 여는 버튼으로 돌아가기는 <dialog>(showModal)가 한다.
 * - 열린 동안 뒤 페이지 스크롤 잠금(useScrollLock): 닫힘·팝업 안 링크로 옮겨 가 내려갈 때 모두 풀린다.
 */
export function useRouteDialog<T>() {
  const ref = useRef<HTMLDialogElement>(null);
  const pushed = useRef(false);
  const [item, setItem] = useState<T | null>(null);

  const hide = useCallback(() => {
    ref.current?.close();
    pushed.current = false;
    setItem(null);
  }, []);

  useScrollLock(item !== null);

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

  const show = useCallback((next: T, href: string) => {
    window.history.pushState(window.history.state, "", href);
    pushed.current = true;
    ref.current?.showModal();
    ref.current?.scrollTo(0, 0);
    setItem(next);
  }, []);

  return { ref, item, show, requestClose };
}

/** Ctrl/⌘/Shift/Alt·가운데 클릭은 그대로 새 탭·새 창으로(팝업을 열지 않음). */
export const plainClick = (e: React.MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

type FrameProps = {
  dialog: { ref: React.RefObject<HTMLDialogElement | null>; requestClose: () => void };
  /** 맨 위 띠의 '페이지로 열기' 주소. */
  href: string;
  labelledBy?: string;
  children: React.ReactNode;
};

/** 팝업 겉모양: 맨 위 '페이지로 열기 / 닫기' 띠 + 내용. 모바일은 화면 전체, sm 이상은 가운데 상자. */
export function RouteDialogFrame({ dialog, href, labelledBy, children }: FrameProps) {
  const { ref, requestClose } = dialog;
  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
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
      <div className="px-4 pb-10 pt-5 sm:px-6">{children}</div>
    </dialog>
  );
}
