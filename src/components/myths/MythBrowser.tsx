"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { mythHref } from "@/lib/content/myth-labels";
import { useScrollLock } from "@/lib/scroll-lock";
import type { Myth } from "@/lib/content/myths";
import { MythDetail, VerdictChip, type MythLink } from "./MythDetail";

export type MythItem = { myth: Myth; who: string; links: MythLink[] };

/**
 * '그 말, 진짜?' 목록. 항목을 누르면 페이지를 옮기지 않고 팝업으로 연다(사용자 12/7 "따로 탭 만들어서 진행(모달도 ㄱㅊ)").
 * 홈 질문 팝업(QuestionModal)과 같은 방식:
 * - 주소는 /myths/<id>/로 바꿔 둔다. 복사해 공유하면 받은 사람은 그 항목 페이지가 열린다.
 * - 뒤로 가기·Esc·바깥 누르기·닫기 버튼으로 닫힌다. 포커스 가두기는 <dialog>가 한다.
 * - Ctrl/⌘/가운데 클릭은 그대로 새 탭으로.
 * 항목이 10개 안팎이고 글이 짧아 내용은 페이지에 함께 싣는다(따로 받지 않음).
 */
export function MythBrowser({ items }: { items: MythItem[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const pushed = useRef(false);
  const opener = useRef<HTMLAnchorElement | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const hide = useCallback(() => {
    ref.current?.close();
    pushed.current = false;
    setOpenId(null);
    opener.current?.focus();
  }, []);

  // 주소를 바꿔 열었으면 뒤로 가기로 닫는다(popstate에서 hide). 그래야 기록이 쌓이지 않는다.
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

  // 열린 동안 뒤 페이지 스크롤 잠금. 팝업 안 링크(카드·철학자 페이지)로 옮겨 가 목록이 내려갈 때도 풀린다
  useScrollLock(openId !== null);

  const open = (id: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    opener.current = e.currentTarget;
    window.history.pushState(window.history.state, "", mythHref(id));
    pushed.current = true;
    setOpenId(id);
    ref.current?.showModal();
    ref.current?.scrollTo(0, 0);
  };

  const current = items.find((x) => x.myth.id === openId);

  return (
    <>
      <ul className="mt-6 divide-y divide-line rounded-2xl border border-line bg-surface shadow-sm">
        {items.map(({ myth, who }) => (
          <li key={myth.id}>
            <a href={mythHref(myth.id)} onClick={open(myth.id)} className="block px-4 py-3.5 hover:bg-accent-soft">
              <span className="block font-semibold leading-snug">&ldquo;{myth.claim}&rdquo;</span>
              <span className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                <span>{who}의 말로 도는 문장</span>
                <span className="sr-only">· 판정:</span>
                <VerdictChip verdict={myth.verdict} short />
              </span>
            </a>
          </li>
        ))}
      </ul>
      <dialog
        ref={ref}
        aria-labelledby={current ? `myth-${current.myth.id}-title` : undefined}
        onCancel={(e) => {
          e.preventDefault(); // Esc: 기록과 함께 닫는다
          requestClose();
        }}
        onClick={(e) => {
          if (e.target === ref.current) requestClose(); // 바깥(배경) 누르기
        }}
        className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-bg p-0 text-ink backdrop:bg-black/50 sm:m-auto sm:h-auto sm:max-h-[90dvh] sm:max-w-3xl sm:rounded-2xl sm:border sm:border-line"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-bg/95 px-4 py-1 backdrop-blur sm:px-6">
          {current ? (
            <a href={mythHref(current.myth.id)} className="btn-quiet">
              <span className="btn-quiet-face">
                페이지로 열기
                <span aria-hidden className="btn-quiet-mark">
                  ›
                </span>
              </span>
            </a>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={requestClose}
            className="min-h-11 rounded-lg px-4 text-sm font-semibold text-muted hover:bg-surface hover:text-ink"
          >
            닫기 <span aria-hidden>✕</span>
          </button>
        </div>
        <div className="px-4 pb-10 pt-5 sm:px-6">
          {current && <MythDetail myth={current.myth} who={current.who} links={current.links} as="h2" />}
        </div>
      </dialog>
    </>
  );
}
