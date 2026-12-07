"use client";

import { createContext, Fragment, useContext, useEffect, useRef, useState } from "react";
import { type ConceptField, type ConceptView, splitMarked } from "@/lib/concepts/marks";
import { langName } from "@/lib/lang";

const OpenConcept = createContext<((id: string) => void) | null>(null);

/**
 * 카드 상세 한 장의 개념 풀이(사용자 승인 2026-12-07, 계획서 G2).
 * 본문의 개념어(ConceptText)를 누르면 작은 창이 뜬다: 모바일은 아래 시트, 넓은 화면은 가운데 작은 창.
 * 창 내용은 열 때만 그린다(닫혀 있을 때 DOM을 늘리지 않게). Esc·바깥 누르기·닫기 버튼으로 닫히고,
 * 질문 팝업 안에서 열려도 Esc는 이 창만 닫는다.
 */
export function ConceptScope({ cardId, concepts, children }: { cardId: string; concepts: ConceptView[]; children: React.ReactNode }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const current = concepts.find((c) => c.id === openId) ?? null;

  useEffect(() => {
    const d = ref.current;
    if (current && d && !d.open) d.showModal();
  }, [current]);

  if (concepts.length === 0) return <>{children}</>;
  const titleId = `${cardId}-concept-title`;
  const close = () => ref.current?.close();

  return (
    <OpenConcept.Provider value={setOpenId}>
      {children}
      {current && (
        <dialog
          ref={ref}
          aria-labelledby={titleId}
          onClose={() => setOpenId(null)}
          onCancel={(e) => e.stopPropagation()} // 바깥 질문 팝업의 Esc 처리(뒤로 가기)까지 가지 않게
          onClick={(e) => {
            e.stopPropagation();
            if (e.target === ref.current) close(); // 바깥(배경) 누르기
          }}
          className="inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-2xl border-t border-line bg-surface p-5 pb-8 text-ink shadow-lg backdrop:bg-black/50 sm:inset-0 sm:m-auto sm:max-w-md sm:rounded-2xl sm:border sm:pb-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
                개념 풀이
                {current.draft && <span className="rounded-full bg-draft-soft px-2 py-0.5 text-draft">초안 · 검수 전</span>}
              </p>
              <h2 id={titleId} className="mt-1 text-lg font-bold leading-snug tracking-tight">
                {current.term}
              </h2>
              <p className="mt-0.5 text-sm text-muted">
                <span lang={current.original.lang}>{current.original.text}</span> · {langName(current.original.lang)}
              </p>
            </div>
            <button
              type="button"
              onClick={close}
              className="-mr-2 -mt-2 min-h-11 shrink-0 rounded-lg px-3 text-sm font-semibold text-muted hover:bg-bg hover:text-ink"
            >
              닫기 <span aria-hidden>✕</span>
            </button>
          </div>

          <p className="mt-3 leading-relaxed">{current.definition}</p>
          <p className="mt-2 text-sm leading-relaxed">
            <span className="font-semibold">예)</span> {current.example}
          </p>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            {current.who} · {current.source}
            {current.note && (
              <>
                <br />
                {current.note}
              </>
            )}
          </p>

          {current.related.length > 0 ? (
            <div className="mt-4 border-t border-line pt-3">
              <p className="text-xs font-semibold text-muted">관련 카드</p>
              <ul className="mt-1">
                {current.related.map((r) => (
                  <li key={r.id}>
                    <a
                      href={r.href}
                      onClick={close}
                      className="inline-flex min-h-11 items-center text-sm text-accent underline underline-offset-4"
                    >
                      {r.hook}
                    </a>{" "}
                    <span className="text-xs text-muted">· {r.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <a
              href={`/philosophers/${current.philosopher}/`}
              className="btn-quiet mt-3"
            >
              <span className="btn-quiet-face">
                {current.who} 더 보기
                <span aria-hidden className="btn-quiet-mark">
                  ›
                </span>
              </span>
            </a>
          )}
        </dialog>
      )}
    </OpenConcept.Provider>
  );
}

/** 카드 본문 글. 이 글에 개념어가 있으면 그 말만 누를 수 있게(점선 밑줄) 그린다. */
export function ConceptText({ text, field, concepts }: { text: string; field: ConceptField; concepts?: ConceptView[] }) {
  const open = useContext(OpenConcept);
  const marks = (concepts ?? []).filter((c) => c.mark.field === field).map((c) => ({ start: c.mark.start, end: c.mark.end, key: c.id }));
  if (!open || marks.length === 0) return <>{text}</>;
  return (
    <>
      {splitMarked(text, marks).map((s, i) =>
        s.key ? (
          <button
            key={i}
            type="button"
            aria-haspopup="dialog"
            onClick={() => open(s.key!)}
            className="inline cursor-pointer underline decoration-accent decoration-dotted decoration-2 underline-offset-4 hover:text-accent"
          >
            {s.text}
            <span className="sr-only"> 풀이 보기</span>
          </button>
        ) : (
          <Fragment key={i}>{s.text}</Fragment>
        ),
      )}
    </>
  );
}
