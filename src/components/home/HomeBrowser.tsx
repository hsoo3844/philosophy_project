"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Avatar } from "@/components/avatar/Avatar";
import { quoteTypeText } from "@/components/explain/QuoteTypeLabel";
import { QuestionModal } from "@/components/question/QuestionModal";
import { QuestionCardFace, type CardFaceData } from "./QuestionCardFace";
import { useSessionState } from "@/lib/home-view";

export type BrowserTopic = {
  id: string;
  name: string;
  count: number;
  sample: string;
};
export type BrowserItem = CardFaceData & {
  id: string;
  topic: string;
  href: string;
};

const ALL = "all";
const CARD_KEY = "home-card";

/**
 * 홈의 카테고리 + 카드 넘기기(사용자 요청 2026-12-02: 카테고리별로 나열하지 말고, 카테고리를 팝업에서 골라 그 카드를 한 장씩 옆으로).
 * - 처음엔 '전체'라 고르지 않아도 바로 카드가 보인다(단계 늘리지 않기).
 * - 넘기기: 손가락 밀기(scroll-snap), 좌우 버튼, 키보드 ←→. 가운데 카드만 크고 또렷하게.
 * - 카드를 누르면 상세 팝업(QuestionModal).
 */
export type BrowserPerson = { id: string; name: string; school: string };

export function HomeBrowser({
  topics,
  items,
  people,
  schools,
}: {
  topics: BrowserTopic[];
  items: BrowserItem[];
  /** 철학자 보기(사용자 결정 2026-12-02): 계열별 얼굴 격자 → 철학자 페이지. */
  people: BrowserPerson[];
  schools: { id: string; name: string }[];
}) {
  // 보기 방식·카테고리는 이 탭 동안 기억(철학자 페이지에서 뒤로 와도 그대로)
  const [topic, setTopic] = useSessionState("home-topic", ALL, [
    ALL,
    ...topics.map((t) => t.id),
  ]);
  const [active, setActive] = useState(0);
  // 전체보기(사용자 요청 2026-12-02): 카드 넘기기 대신 질문/관점 목록
  const [view, setView] = useSessionState("home-view", "cards", [
    "cards",
    "list",
    "people",
  ] as const);
  const track = useRef<HTMLUListElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const shown = topic === ALL ? items : items.filter((i) => i.topic === topic);

  // 보던 카드 기억(사용자 제보 2026-12-02: 다른 페이지에 갔다 오면 첫 카드로 돌아감).
  // 카드 목록이 그려질 때 저장된 카드로 바로 스크롤만 한다 → 스크롤 처리(onScroll)가 '지금 카드'를 맞춘다.
  useEffect(() => {
    if (view !== "cards") return;
    let saved: string | null = null;
    try {
      saved = sessionStorage.getItem(CARD_KEY);
    } catch {
      return;
    }
    const el = track.current;
    const i = shown.findIndex((x) => x.id === saved);
    const li = el?.children[i] as HTMLElement | undefined;
    if (!el || !li || i <= 0) return;
    el.scrollTo({ left: li.offsetLeft - (el.clientWidth - li.offsetWidth) / 2, behavior: "instant" });
    // 목록이 새로 그려질 때(보기·카테고리가 바뀔 때)만 되돌린다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, topic]);
  // 메뉴의 '홈': 이미 홈이면 첫 카드로 되돌린다
  useEffect(() => {
    const onReset = () => {
      track.current?.scrollTo({ left: 0, behavior: "smooth" });
      setActive(0);
    };
    window.addEventListener("home-reset", onReset);
    return () => window.removeEventListener("home-reset", onReset);
  }, []);
  // 지금 카드를 저장(처음 그려질 때 0번이 저장돼도, 위 되돌리기가 먼저 읽는다)
  useEffect(() => {
    if (view !== "cards" || !shown[active]) return;
    try {
      sessionStorage.setItem(CARD_KEY, shown[active].id);
    } catch {
      // 저장이 막혀도 무시
    }
  }, [view, active, shown]);
  const current =
    topic === ALL
      ? { name: "전체", count: items.length }
      : topics.find((t) => t.id === topic)!;

  // 넘기는 중에 또 누르면(키보드 →→, 화살표 버튼 연타) 지금 카드가 아니라 가고 있는 카드에서 한 장 더(QA 12/3).
  const target = useRef<number | null>(null);
  const targetTimer = useRef<number | undefined>(undefined);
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
    if (target.current === best) target.current = null; // 목표 카드에 닿음
  }, []);

  const go = useCallback((i: number) => {
    const el = track.current;
    const li = el?.children[i] as HTMLElement | undefined;
    if (!el || !li) return;
    el.scrollTo({
      left: li.offsetLeft - (el.clientWidth - li.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, []);

  const step = (dir: 1 | -1) => {
    const next = Math.max(0, Math.min(shown.length - 1, (target.current ?? active) + dir));
    target.current = next;
    window.clearTimeout(targetTimer.current);
    // 스크롤이 끊겨(손가락 등) 목표에 못 닿아도 잠시 뒤에는 다시 지금 카드 기준으로
    targetTimer.current = window.setTimeout(() => (target.current = null), 900);
    go(next);
  };

  // 마우스로 끌어 넘기기(손가락은 브라우저 기본 스크롤). 놓으면 가장 가까운 카드로 맞춘다.
  const drag = useRef({ down: false, x: 0, left: 0, moved: false, start: 0 });
  const [dragging, setDragging] = useState(false);
  const dragHandlers = {
    onPointerDown: (e: React.PointerEvent<HTMLUListElement>) => {
      target.current = null;
      if (e.pointerType !== "mouse" || e.button !== 0 || !track.current) return;
      drag.current = {
        down: true,
        x: e.clientX,
        left: track.current.scrollLeft,
        moved: false,
        start: active,
      };
    },
    onPointerMove: (e: React.PointerEvent<HTMLUListElement>) => {
      const d = drag.current;
      if (!d.down || !track.current) return;
      const dx = e.clientX - d.x;
      if (!d.moved && Math.abs(dx) > 5) {
        d.moved = true;
        setDragging(true);
        track.current.setPointerCapture(e.pointerId);
      }
      if (d.moved) track.current.scrollLeft = d.left - dx;
    },
    onPointerUp: (e: React.PointerEvent<HTMLUListElement>) => {
      const d = drag.current;
      if (!d.down) return;
      d.down = false;
      if (d.moved) {
        track.current?.releasePointerCapture(e.pointerId);
        setDragging(false);
        // 조금만 끌어도 끈 방향으로 한 장
        const dx = e.clientX - d.x;
        const next = Math.abs(dx) > 40 ? d.start + (dx < 0 ? 1 : -1) : d.start;
        requestAnimationFrame(() =>
          go(Math.max(0, Math.min(shown.length - 1, next))),
        );
      }
    },
  };
  const onPointerCancel = dragHandlers.onPointerUp;

  // 카테고리를 바꾸면 첫 카드로(목록은 key가 바뀌어 새로 그려지므로 스크롤도 처음부터)
  const pick = (id: string) => {
    setTopic(id);
    setActive(0);
    try {
      sessionStorage.removeItem(CARD_KEY); // 새 카테고리는 첫 카드부터
    } catch {
      // 무시
    }
    sheet.current?.close();
  };

  return (
    <section aria-label="질문 카드">
      {/* 카테고리: 누르면 팝업에서 고른다 */}
      <div className="flex flex-col items-center gap-2 sm:gap-2.5">
        <div
          role="group"
          aria-label="보기 방식"
          className="flex rounded-full border border-line bg-surface p-1 shadow-sm"
        >
          {(
            [
              ["cards", "카드"],
              ["people", "철학자"],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              aria-pressed={
                v === "people" ? view === "people" : view !== "people"
              }
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold text-muted transition hover:text-ink aria-pressed:bg-accent-soft aria-pressed:text-accent"
            >
              {label}
            </button>
          ))}
        </div>
        {view !== "people" && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => sheet.current?.showModal()}
              aria-haspopup="dialog"
              className="group inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface pl-4 pr-3 text-sm font-semibold shadow-sm transition hover:border-accent"
            >
              <span className="text-muted">카테고리</span>
              <span>{current.name}</span>
              <span className="rounded-full border border-line px-2 py-0.5 text-xs tabular-nums text-muted">
                {current.count}
              </span>
              <span
                aria-hidden
                className="text-muted transition group-hover:translate-y-0.5"
              >
                ▾
              </span>
            </button>
            {/* 전체보기: 카테고리 옆에서 켜고 끈다(사용자 요청 2026-12-02) */}
            <button
              type="button"
              onClick={() => setView(view === "list" ? "cards" : "list")}
              aria-pressed={view === "list"}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-sm font-semibold shadow-sm transition hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent"
            >
              <span aria-hidden>☰</span>
              전체보기
            </button>
          </div>
        )}
      </div>

      {view === "people" ? (
        <div className="animate-rise mt-5 space-y-6">
          {schools.map((s) => {
            const list = people.filter((p) => p.school === s.id);
            if (list.length === 0) return null;
            return (
              <section key={s.id} aria-labelledby={`people-${s.id}`}>
                <h2
                  id={`people-${s.id}`}
                  className="text-sm font-semibold tracking-wide text-muted"
                >
                  {s.name} <span className="tabular-nums">{list.length}</span>
                </h2>
                <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {list.map((p) => (
                    <li key={p.id}>
                      <Link
                        href={`/philosophers/${p.id}/`}
                        className="flex flex-col items-center gap-1.5 rounded-2xl border border-line bg-surface px-2 py-3 text-center text-sm transition hover:border-accent"
                      >
                        <Avatar id={p.id} name={p.name} size={56} />
                        <span className="leading-tight">{p.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      ) : view === "list" ? (
        <div className="animate-rise mt-5 space-y-7">
          {(topic === ALL ? topics : topics.filter((t) => t.id === topic)).map(
            (t) => {
              const list = items.filter((i) => i.topic === t.id);
              if (list.length === 0) return null;
              return (
                <section key={t.id} aria-labelledby={`list-${t.id}`}>
                  <h2
                    id={`list-${t.id}`}
                    className="text-sm font-semibold tracking-wide text-muted"
                  >
                    {t.name} <span className="tabular-nums">{list.length}</span>
                  </h2>
                  <ul className="mt-2 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
                    {list.map((item) => (
                      <li key={item.id}>
                        <QuestionModal
                          questionId={item.id}
                          href={item.href}
                          triggerClassName="block px-4 py-3.5 transition hover:bg-accent-soft/50"
                          trigger={
                            <>
                              <span className="block font-semibold leading-snug">
                                {item.title}
                              </span>
                              <span className="mt-1.5 block space-y-0.5 text-xs leading-relaxed text-muted">
                                {item.axes.map((a) => (
                                  <span key={a.name} className="flex gap-1.5">
                                    <span aria-hidden className="text-muted">
                                      ┗
                                    </span>
                                    <span className="min-w-0">
                                      <span className="text-ink">{a.name}</span>{" "}
                                      — {a.people.map((p) => p.name).join(" · ")}
                                      {a.lead && (
                                        <span className="mt-0.5 block line-clamp-2 text-ink">
                                          <span className="mr-1.5 whitespace-nowrap rounded-full border border-line px-1.5 text-muted">
                                            {quoteTypeText(a.lead.quote)}
                                          </span>
                                          {a.lead.by} &ldquo;{a.lead.hook}&rdquo;
                                        </span>
                                      )}
                                    </span>
                                  </span>
                                ))}
                              </span>
                            </>
                          }
                          title={item.title}
                        />
                      </li>
                    ))}
                  </ul>
                </section>
              );
            },
          )}
        </div>
      ) : (
        <>
          {/* 카드 넘기기: 화살표는 카드 양옆(사용자 요청 2026-12-02) */}
          <div className="relative -mx-4 mt-2 sm:mx-0 sm:mt-4">
            <button
              type="button"
              onClick={() => step(-1)}
              disabled={active === 0}
              aria-label="이전 카드"
              className="absolute top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface/90 text-lg text-ink shadow-md backdrop-blur transition hover:border-accent hover:text-accent disabled:pointer-events-none disabled:opacity-0 left-1 sm:left-[9%] [@media(pointer:coarse)]:hidden"
            >
              <span aria-hidden>‹</span>
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              disabled={active >= shown.length - 1}
              aria-label="다음 카드"
              className="absolute top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface/90 text-lg text-ink shadow-md backdrop-blur transition hover:border-accent hover:text-accent disabled:pointer-events-none disabled:opacity-0 right-1 sm:right-[9%] [@media(pointer:coarse)]:hidden"
            >
              <span aria-hidden>›</span>
            </button>
            <ul
              key={topic}
              ref={track}
              onScroll={onScroll}
              tabIndex={0}
              aria-label={`${current.name} 질문 ${shown.length}개, 좌우로 넘기기`}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") {
                  e.preventDefault();
                  step(1);
                } else if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  step(-1);
                }
              }}
              {...dragHandlers}
              onPointerCancel={onPointerCancel}
              onClickCapture={(e) => {
                // 끌고 난 뒤의 클릭은 무시, 옆 카드를 누르면 팝업 대신 그 카드로 넘긴다
                if (drag.current.moved) {
                  e.preventDefault();
                  e.stopPropagation();
                  drag.current.moved = false;
                  return;
                }
                const li = (e.target as HTMLElement).closest(
                  "li[data-index]",
                ) as HTMLElement | null;
                if (li && li.dataset.active === "false") {
                  e.preventDefault();
                  e.stopPropagation();
                  go(Number(li.dataset.index));
                }
              }}
              className={`animate-rise flex snap-x gap-3 overflow-x-auto px-[7%] pb-2 pt-1 [scrollbar-width:none] sm:px-[20%] [&::-webkit-scrollbar]:hidden ${dragging ? "cursor-grabbing select-none snap-none" : "cursor-grab snap-mandatory scroll-smooth"}`}
            >
              {shown.map((item, i) => (
                <li
                  key={item.id}
                  data-index={i}
                  data-active={i === active}
                  aria-current={i === active ? "true" : undefined}
                  className="w-[86%] shrink-0 snap-center transition duration-300 ease-out data-[active=false]:scale-[0.93] sm:w-[60%]"
                >
                  <QuestionModal
                    questionId={item.id}
                    href={item.href}
                    triggerClassName="flex h-full min-h-[min(58svh,30rem)] flex-col overflow-hidden rounded-3xl sm:min-h-[22rem] border border-line bg-surface text-left shadow-sm transition hover:border-accent hover:shadow-lg in-data-[active=true]:shadow-lg [-webkit-user-drag:none]"
                    trigger={<QuestionCardFace {...item} />}
                    title={item.title}
                  />
                </li>
              ))}
            </ul>
          </div>

          {/* 위치 점 */}
          <div
            className="mt-3 flex items-center justify-center gap-1.5"
            aria-hidden
          >
            {shown.map((item, i) => (
              <span
                key={item.id}
                className={`h-1.5 rounded-full transition-all duration-300 ${i === active ? "w-5 bg-muted" : "w-1.5 bg-line"}`}
              />
            ))}
          </div>
          <p
            className="mt-1 text-center text-xs tabular-nums text-muted"
            aria-live="polite"
          >
            {active + 1} / {shown.length}
          </p>
        </>
      )}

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
          <div
            className="mx-auto mb-4 h-1 w-10 rounded-full bg-line sm:hidden"
            aria-hidden
          />
          <h2 id="topic-sheet-title" className="font-semibold">
            어떤 고민이 궁금해요?
          </h2>
          <ul className="mt-4 space-y-2">
            {[
              {
                id: ALL,
                name: "전체",
                count: items.length,
                sample: "모든 질문을 한 번에 넘겨 보기",
              },
              ...topics,
            ].map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => pick(t.id)}
                  aria-pressed={topic === t.id}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-left transition hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent-soft"
                >
                  <span>
                    <span className="block font-semibold">{t.name}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                      {t.sample}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-muted">
                    질문 {t.count}개
                  </span>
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
