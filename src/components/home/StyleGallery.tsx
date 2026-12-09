"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Avatar } from "@/components/avatar/Avatar";
import { SchoolChip } from "@/components/SchoolChip";

export type StyleItem = {
  id: string;
  name: string;
  persona: string;
  summary: string;
  /** 이 결의 뿌리(학파·전통). */
  roots: string;
  thinking: string[];
  strength: string;
  watchOut: string;
  people: { id: string; name: string }[];
};

/**
 * 홈 '생각 스타일 7가지'(사용자 결정 2026-12-03). 생각의 결 7개를 가로로 넘기는 카드로, 누르면 팝업.
 * 팝업은 하나만 두고 고른 결만 그린다(홈 DOM 절약). <dialog>라 포커스 가두기·Esc는 브라우저가,
 * 닫으면 누른 카드로 포커스가 돌아간다. 바깥(배경) 누르기·닫기 버튼으로도 닫힌다.
 */
export function StyleGallery({ styles, testQuestions }: { styles: StyleItem[]; testQuestions: number }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState<StyleItem | null>(null);

  const open = (s: StyleItem) => {
    // 내용을 먼저 그린 뒤 열어야 브라우저가 첫 버튼(닫기)에 포커스를 둔다
    flushSync(() => setCurrent(s));
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  };
  const close = () => dialog.current?.close();

  return (
    <section aria-labelledby="styles-title">
      <h2 id="styles-title" className="text-lg font-bold">
        생각 스타일 {styles.length}가지
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        생각하는 방식이 닮은 철학자끼리 묶었어요. 같은 학파라는 뜻은 아니에요.
      </p>
      {/* 모바일 폭: 두 장 + 세 번째가 약 24px 보이게(넘길 수 있다는 단서, 디자인 리뷰 12/3). 왼쪽 여백은 scroll-padding으로 지킨다 */}
      <ul
        aria-label="생각 스타일, 좌우로 넘기기"
        className="-mx-4 mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:scroll-px-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {styles.map((s) => (
          <li key={s.id} className="w-[calc((100vw-4rem)/2)] shrink-0 snap-start sm:w-[11.5rem]">
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => open(s)}
              data-school={s.id}
              // 결 색 바탕(정체성 표시). 누를 수 있다는 표시는 다른 카드처럼 hover 시 파란 테두리
              className="flex h-full w-full flex-col rounded-2xl border border-sc-line/60 bg-sc-soft p-4 text-left shadow-sm transition hover:border-accent"
            >
              <span className="flex items-center gap-1.5 text-xs font-semibold text-sc">
                <span aria-hidden className="size-1.5 rounded-full bg-sc" />
                {s.name}
              </span>
              <span className="mt-1 font-semibold leading-snug">{s.persona}</span>
              <span className="mt-2 text-xs leading-relaxed text-muted">{s.summary}</span>
              <span aria-hidden className="mt-auto flex -space-x-2 pt-3">
                {s.people.slice(0, 4).map((p) => (
                  <span key={p.id} className="rounded-full ring-2 ring-sc-soft">
                    <Avatar id={p.id} name={p.name} size={28} />
                  </span>
                ))}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        aria-labelledby="style-dialog-title"
        onClick={(e) => {
          if (e.target === dialog.current) close(); // 바깥(배경) 누르기
        }}
        className="animate-sheet m-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-3xl border border-line bg-bg p-0 text-ink backdrop:bg-black/50 sm:m-auto sm:max-w-lg sm:rounded-3xl"
      >
        {current && (
          <div className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <SchoolChip id={current.id} as="p">
                  생각의 결 · {current.name}
                </SchoolChip>
                <h3 id="style-dialog-title" className="mt-2 text-xl font-bold leading-snug">
                  {current.persona}
                </h3>
              </div>
              <button
                type="button"
                onClick={close}
                className="min-h-11 shrink-0 rounded-lg px-3 text-sm font-semibold text-muted hover:bg-surface hover:text-ink"
              >
                닫기 <span aria-hidden>✕</span>
              </button>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted">{current.summary}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">뿌리: {current.roots}</p>

            <h4 className="mt-5 text-xs font-semibold text-muted">이렇게 생각해요</h4>
            <ul className="mt-1.5 space-y-1.5 text-sm leading-relaxed">
              {current.thinking.map((t) => (
                <li key={t} className="flex gap-2">
                  <span aria-hidden className="text-muted">
                    ·
                  </span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-3 text-sm leading-relaxed">
              <div>
                <dt className="text-xs font-semibold text-muted">강점</dt>
                <dd className="mt-0.5">{current.strength}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted">조심할 점</dt>
                <dd className="mt-0.5">{current.watchOut}</dd>
              </div>
            </dl>

            {/* 명단을 줄여(people/active.ts) 사람이 없는 결은 이 묶음을 그리지 않는다 */}
            {current.people.length > 0 && (
              <>
                <h4 className="mt-5 text-xs font-semibold text-muted">
                  이 결로 생각한 사람들 <span className="font-normal">— 같은 학파라는 뜻은 아니에요</span>
                </h4>
                <ul data-school={current.id} className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {current.people.map((p) => (
                    <li key={p.id}>
                      <Link
                        href={`/philosophers/${p.id}/`}
                        className="flex flex-col items-center gap-1 rounded-xl border border-line bg-surface px-1 py-2 text-center text-xs transition hover:border-accent"
                      >
                        <Avatar id={p.id} name={p.name} size={44} />
                        <span className="leading-tight">{p.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}

            <p className="mt-4 text-xs leading-relaxed text-muted">
              생각의 결은 철학자들을 비교하려고 거칠게 나눈 묶음이에요. 같은 결 안에서도 생각이 꽤 달라요.
            </p>
            <Link
              href="/test/"
              className="btn-primary mt-4 sm:w-full"
            >
              나는 어느 쪽일까? 테스트 해 보기 · {testQuestions}문항
            </Link>
          </div>
        )}
      </dialog>
    </section>
  );
}
