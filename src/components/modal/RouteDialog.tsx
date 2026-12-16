"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useScrollLock } from "@/lib/scroll-lock";
import { RestoredOpenCards } from "./restored";

/**
 * 주소를 바꿔 여는 화면 전체 팝업(<dialog>)의 공통 동작. 홈 질문 팝업(QuestionModal)과 결과 화면 팝업(12/7)이 같이 쓴다.
 * - 열 때 주소를 그 페이지 주소(/q/<id>/, /philosophers/<id>/)로 바꿔 둔다(pushState). 복사해 공유하면 받은 사람은 그 페이지가 열린다.
 * - 뒤로 가기·Esc·바깥 누르기·닫기 버튼으로 닫힌다. 주소를 바꿔 열었으면 닫기도 뒤로 가기로(기록이 쌓이지 않게).
 * - 포커스 가두기와 닫은 뒤 여는 버튼으로 돌아가기는 <dialog>(showModal)가 한다.
 * - 열린 동안 뒤 페이지 스크롤 잠금(useScrollLock): 닫힘·팝업 안 링크로 옮겨 가 내려갈 때 모두 풀린다.
 */
/** history.state 안에 팝업 정보를 넣어 두는 키. Next.js가 쓰는 __NA·__PRIVATE_NEXTJS_INTERNALS_TREE와 함께 들어간다. */
const STATE_KEY = "__glDialog";
/** 떠날 때 모습: 팝업 안 스크롤 위치와 펼쳐 둔 카드 id. 뒤로 와서 다시 열 때 그대로 되살린다. */
type View = { scroll: number; open: string[] };
type Saved = { key: string; item: unknown; path: string; view?: View };

/** 지금 팝업 모습을 지금 기록 항목(팝업 주소)에 적는다. 팝업 안 링크로 떠나기 직전·페이지를 내릴 때(pagehide). */
function saveView(box: HTMLDialogElement) {
  const state = window.history.state as Record<string, unknown> | null;
  const saved = state?.[STATE_KEY] as Saved | undefined;
  if (!state || !saved || saved.path !== window.location.pathname) return;
  const open = [...box.querySelectorAll<HTMLElement>('article[id] [id$="-toggle"][aria-expanded="true"]')].map((b) => b.id.replace(/-toggle$/, ""));
  const view: View = { scroll: Math.round(box.scrollTop), open };
  window.history.replaceState({ ...state, [STATE_KEY]: { ...saved, view } }, "", window.location.href);
}

/** 지금 기록 항목에 이 팝업(restoreKey)이 열려 있었다고 적혀 있으면 그 내용. 주소 경로가 다르면(다른 페이지) 무시. */
function savedFor(restoreKey: string): Saved | null {
  const saved = (window.history.state as Record<string, unknown> | null)?.[STATE_KEY] as Saved | undefined;
  if (!saved || saved.key !== restoreKey || saved.path !== window.location.pathname) return null;
  return saved;
}

/** 지금 기록 항목에 열려 있었다고 적힌 팝업 이름(restoreKey). 없거나 다른 페이지면 null. 팝업을 품은 시트를 먼저 열 때(홈 카테고리 시트 12/16). */
export function savedDialogKey(): string | null {
  const saved = (window.history.state as Record<string, unknown> | null)?.[STATE_KEY] as Saved | undefined;
  return saved && saved.path === window.location.pathname ? saved.key : null;
}

/**
 * restoreKey(이 팝업을 가리키는 이름, 예: "q:work-late")를 주면 뒤로·앞으로 가기로 이 기록 항목에 돌아왔을 때 팝업을 다시 연다(12/7 신고):
 * 팝업 안 링크로 다른 페이지에 갔다가 뒤로 오면 Next.js가 팝업 주소(/q/<id>/)에 홈 화면을 되살려, 주소는 팝업인데 팝업이 없었다.
 * 그래서 열 때 history.state에 {key, item, 경로}를 함께 적고, 처음 그릴 때·popstate·pageshow(bfcache)마다 맞춘다.
 * 새로고침·주소 직접 열기는 그 페이지(단독)가 그려지고 그 페이지에는 같은 팝업이 없어 그대로 단독 페이지다.
 */
export function useRouteDialog<T>(restoreKey?: string) {
  const ref = useRef<HTMLDialogElement>(null);
  const pushed = useRef(false);
  const [item, setItem] = useState<T | null>(null);
  // 뒤로 가기로 다시 열었으면 떠날 때 모습(스크롤·펼친 카드). 새로 열면 null
  const [view, setView] = useState<View | null>(null);

  const hide = useCallback(() => {
    ref.current?.close();
    pushed.current = false;
    setItem(null);
    setView(null);
  }, []);

  useScrollLock(item !== null);

  const requestClose = useCallback(() => {
    if (pushed.current) window.history.back();
    else hide();
  }, [hide]);

  const reveal = useCallback((next: T) => {
    const box = ref.current;
    if (box && !box.open) box.showModal();
    box?.scrollTo(0, 0);
    setItem(next);
  }, []);

  useEffect(() => {
    // 기록 항목과 팝업을 맞춘다: 적혀 있으면 열고(이미 이 기록으로 연 것이라 닫기는 뒤로 가기), 아니면 닫는다.
    const sync = () => {
      const saved = restoreKey ? savedFor(restoreKey) : null;
      if (saved) {
        pushed.current = true;
        if (!ref.current?.open) {
          setView(saved.view ?? null);
          reveal(saved.item as T);
        }
      } else if (ref.current?.open) hide();
    };
    if (restoreKey && savedFor(restoreKey)) sync(); // 뒤로 가기로 이 화면이 새로 그려진 경우
    const onShow = (e: PageTransitionEvent) => e.persisted && sync();
    window.addEventListener("popstate", sync);
    window.addEventListener("pageshow", onShow);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("pageshow", onShow);
    };
  }, [hide, reveal, restoreKey]);

  const show = useCallback(
    (next: T, href: string) => {
      const state: Record<string, unknown> = { ...(window.history.state as Record<string, unknown> | null) };
      delete state[STATE_KEY];
      if (restoreKey) state[STATE_KEY] = { key: restoreKey, item: next, path: new URL(href, window.location.href).pathname } satisfies Saved;
      window.history.pushState(state, "", href);
      pushed.current = true;
      setView(null);
      reveal(next);
    },
    [reveal, restoreKey],
  );

  return { ref, item, view, show, requestClose };
}

/** Ctrl/⌘/Shift/Alt·가운데 클릭은 그대로 새 탭·새 창으로(팝업을 열지 않음). */
export const plainClick = (e: React.MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

type FrameProps = {
  dialog: { ref: React.RefObject<HTMLDialogElement | null>; requestClose: () => void; view?: View | null };
  /** 맨 위 띠의 '페이지로 열기' 주소. */
  href: string;
  labelledBy?: string;
  children: React.ReactNode;
};

/** 팝업 겉모양: 맨 위 '페이지로 열기 / 닫기' 띠 + 내용. 모바일은 화면 전체, sm 이상은 가운데 상자. */
export function RouteDialogFrame({ dialog, href, labelledBy, children }: FrameProps) {
  const { ref, requestClose, view } = dialog;
  const restoredOpen = useMemo(() => (view?.open.length ? new Set(view.open) : null), [view]);

  // 다시 연 팝업: 내용(지연 로딩)이 그 높이만큼 그려지면 떠날 때 스크롤 위치로. 사용자가 먼저 스크롤하면 그만둔다
  useEffect(() => {
    const box = ref.current;
    if (!box || !view?.scroll) return;
    const go = () => {
      if (box.scrollHeight - box.clientHeight < view.scroll) return false;
      box.scrollTop = view.scroll;
      return true;
    };
    if (go()) return;
    const mo = new MutationObserver(() => go() && stop());
    const stop = () => {
      mo.disconnect();
      window.clearTimeout(timer);
      box.removeEventListener("wheel", stop);
      box.removeEventListener("touchstart", stop);
    };
    mo.observe(box, { childList: true, subtree: true, attributes: true });
    const timer = window.setTimeout(stop, 10_000);
    box.addEventListener("wheel", stop, { passive: true });
    box.addEventListener("touchstart", stop, { passive: true });
    return stop;
  }, [ref, view]);

  // 페이지를 통째로 내릴 때(일반 링크·'페이지로 열기')도 모습을 적어 둔다. bfcache로 돌아오면 DOM이 그대로라 쓰이지 않을 수 있다
  useEffect(() => {
    const onHide = () => ref.current?.open && saveView(ref.current);
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, [ref]);

  return (
    <dialog
      ref={ref}
      // 팝업 안 링크로 떠나기 직전에 모습(스크롤·펼친 카드)을 적는다. 새 탭으로 여는 클릭은 떠나지 않으니 적어도 그만
      onClickCapture={(e) => {
        if ((e.target as Element).closest("a[href]") && ref.current) saveView(ref.current);
      }}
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
      <RestoredOpenCards.Provider value={restoredOpen}>
        <div className="px-4 pb-10 pt-5 sm:px-6">{children}</div>
      </RestoredOpenCards.Provider>
    </dialog>
  );
}
