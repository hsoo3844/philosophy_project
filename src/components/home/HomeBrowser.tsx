"use client";

import { useCallback, useRef, useState } from "react";
import { QuestionModal } from "@/components/question/QuestionModal";

export type BrowserTopic = { id: string; name: string; count: number; sample: string };
export type BrowserItem = { id: string; topic: string; href: string; card: React.ReactNode; detail: React.ReactNode };

const ALL = "all";

/**
 * 홈의 카테고리 + 카드 넘기기(사용자 요청 2026-12-02: 카테고리별로 나열하지 말고, 카테고리를 팝업에서 골라 그 카드를 한 장씩 옆으로).
 * - 처음엔 '전체'라 고르지 않아도 바로 카드가 보인다(단계 늘리지 않기).
 * - 넘기기: 손가락 밀기(scroll-snap), 좌우 버튼, 키보드 ←→. 가운데 카드만 크고 또렷하게.
 * - 카드를 누르면 상세 팝업(QuestionModal).
 */
export function HomeBrowser({ topics, items }: { topics: BrowserTopic[]; items: BrowserItem[] }) {
  const [topic, setTopic] = useState(ALL);
  const [active, setActive] = useState(0);
  const track = useRef<HTMLUListElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const shown = topic === ALL ? items : items.filter((i) => i.topic === topic);
  const current = topic === ALL ? { name: "전체", count: items.length } : topics.find((t) => t.id === topic)!;

  // 가운데에 가장 가까운 카드를 '지금 카드'로
  const onScroll = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = 0;
    let dist = Infinity;
    [...el.children].forEach((c, i) => {
      const li = c as HTMLElement;
      const d = Math.abs(li.offsetLeft + li.offsetWidth / 2 - mid);
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    setActive(best);
  }, []);

  const go = useCallback((i: number) => {
    const el = track.current;
    const li = el?.children[i] as HTMLElement | undefined;
    if (!el || !li) return;
    el.scrollTo({ left: li.offsetLeft - (el.clientWidth - li.offsetWidth) / 2, behavior: "smooth" });
  }, []);

  // 카테고리를 바꾸면 첫 카드로(목록은 key가 바뀌어 새로 그려지므로 스크롤도 처음부터)
  const pick = (id: string) => {
    setTopic(id);
    setActive(0);
    sheet.current?.close();
  };

  return (
    <section aria-label="질문 카드">
      {/* 카테고리: 누르면 팝업에서 고른다 */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => sheet.current?.showModal()}
          aria-haspopup="dialog"
          className="group inline-flex items-center gap-2 rounded-full border border-line bg-surface py-2 pl-4 pr-3 text-sm font-semibold shadow-sm transition hover:border-accent"
        >
          <span className="text-muted">카테고리</span>
          <span>{current.name}</span>
          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs tabular-nums text-accent">{current.count}</span>
          <span aria-hidden className="text-muted transition group-hover:translate-y-0.5">
            ▾
          </span>
        </button>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => go(active - 1)}
            disabled={active === 0}
            aria-label="이전 카드"
            className="grid size-9 place-items-center rounded-full border border-line bg-surface text-muted transition hover:border-accent hover:text-accent disabled:opacity-40"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => go(active + 1)}
            disabled={active >= shown.length - 1}
            aria-label="다음 카드"
            className="grid size-9 place-items-center rounded-full border border-line bg-surface text-muted transition hover:border-accent hover:text-accent disabled:opacity-40"
          >
            →
          </button>
        </div>
      </div>

      {/* 카드 넘기기 */}
      <ul
        key={topic}
        ref={track}
        onScroll={onScroll}
        tabIndex={0}
        aria-label={`${current.name} 질문 ${shown.length}개, 좌우로 넘기기`}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            go(Math.min(active + 1, shown.length - 1));
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            go(Math.max(active - 1, 0));
          }
        }}
        className="animate-rise -mx-4 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-[9%] pb-2 pt-1 [scrollbar-width:none] sm:mx-0 sm:px-[20%] [&::-webkit-scrollbar]:hidden"
      >
        {shown.map((item, i) => (
          <li
            key={item.id}
            data-active={i === active}
            aria-current={i === active ? "true" : undefined}
            className="w-[82%] shrink-0 snap-center transition duration-300 ease-out data-[active=false]:scale-[0.93] sm:w-[60%]"
          >
            <QuestionModal
              questionId={item.id}
              href={item.href}
              triggerClassName="flex h-full min-h-[22rem] flex-col overflow-hidden rounded-3xl border border-line bg-surface text-left shadow-sm transition hover:border-accent hover:shadow-lg in-data-[active=true]:shadow-lg"
              trigger={item.card}
            >
              {item.detail}
            </QuestionModal>
          </li>
        ))}
      </ul>

      {/* 위치 점 */}
      <div className="mt-3 flex items-center justify-center gap-1.5" aria-hidden>
        {shown.map((item, i) => (
          <span
            key={item.id}
            className={`h-1.5 rounded-full transition-all duration-300 ${i === active ? "w-5 bg-accent" : "w-1.5 bg-line"}`}
          />
        ))}
      </div>
      <p className="mt-1 text-center text-xs tabular-nums text-muted" aria-live="polite">
        {active + 1} / {shown.length}
      </p>

      {/* 카테고리 팝업: 모바일은 아래에서 올라오는 시트 */}
      <dialog
        ref={sheet}
        aria-labelledby="topic-sheet-title"
        onClick={(e) => {
          if (e.target === sheet.current) sheet.current?.close();
        }}
        className="animate-sheet m-0 mt-auto w-full max-w-none rounded-t-3xl border border-line bg-bg p-0 text-ink backdrop:bg-black/50 sm:m-auto sm:max-w-md sm:rounded-3xl"
      >
        <div className="p-5">
          <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line sm:hidden" aria-hidden />
          <h2 id="topic-sheet-title" className="font-semibold">
            어떤 고민이 궁금해요?
          </h2>
          <ul className="mt-4 space-y-2">
            {[{ id: ALL, name: "전체", count: items.length, sample: "모든 질문을 한 번에 넘겨 보기" }, ...topics].map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => pick(t.id)}
                  aria-pressed={topic === t.id}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-left transition hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent-soft"
                >
                  <span>
                    <span className="block font-semibold">{t.name}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted">{t.sample}</span>
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-muted">질문 {t.count}개</span>
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => sheet.current?.close()}
            className="mt-4 w-full rounded-xl py-2 text-sm text-muted hover:bg-surface hover:text-ink"
          >
            닫기
          </button>
        </div>
      </dialog>
    </section>
  );
}
