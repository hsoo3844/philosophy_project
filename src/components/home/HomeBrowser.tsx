"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Avatar } from "@/components/avatar/Avatar";
import { quoteTypeText } from "@/components/explain/QuoteTypeLabel";
import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { WhyButton } from "@/components/explain/WhyButton";
import { QuestionModal } from "@/components/question/QuestionModal";
import { QuestionCardFace, type CardFaceData } from "./QuestionCardFace";
import { useSessionState } from "@/lib/home-view";
import { setMeFilter, subjectParticle, useMe, useMeFilter } from "@/lib/home-me";

export type BrowserTopic = {
  id: string;
  name: string;
  count: number;
  sample: string;
};
export type BrowserItem = CardFaceData & {
  /** 홈 순서(작을수록 앞)와 그 근거 한 줄. 없으면 맨 뒤·근거 없음. */
  priority?: number;
  priorityReason: string | null;
  id: string;
  topic: string;
  href: string;
  /** 이 질문에 공개 카드가 있는 철학자(테스트 마친 사람의 '그 철학자가 답한 질문' 거르기). */
  answered: string[];
};

const ALL = "all";
/** 카테고리 팝업의 '그 철학자가 답한 질문'(#me가 있을 때만 보인다). */
const ME = "me";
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
  /** 철학자 보기(사용자 결정 2026-12-02): 생각의 결마다 얼굴 격자 → 철학자 페이지. */
  people: BrowserPerson[];
  schools: { id: string; name: string }[];
}) {
  // 보기 방식·카테고리는 이 탭 동안 기억(철학자 페이지에서 뒤로 와도 그대로)
  const [topic, setTopic] = useSessionState("home-topic", ALL, [
    ALL,
    ...topics.map((t) => t.id),
  ]);
  // 지금 카드: 덱(카테고리·철학자 필터)이 바뀌면 0부터(덱 이름과 함께 기억)
  const [pos, setPos] = useState({ deck: "", i: 0 });
  // 전체보기(사용자 요청 2026-12-02): 카드 넘기기 대신 질문/관점 목록
  const [view, setView] = useSessionState("home-view", "cards", [
    "cards",
    "list",
    "people",
  ] as const);
  const track = useRef<HTMLUListElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  // 테스트를 마친 사람(#me=<철학자>): 띠나 카테고리 팝업에서 그 철학자가 답한 질문만 볼 수 있다(디자인 리뷰 12/3)
  const me = useMe();
  const mePerson = me ? people.find((p) => p.id === me) : undefined;
  // 카드 갈래 초상의 결 색 고리(2026-12-03 시각 보강)
  const schoolOf = useMemo(() => Object.fromEntries(people.map((p) => [p.id, p.school])), [people]);
  const meOnly = useMeFilter() && !!mePerson;
  const meItems = mePerson ? items.filter((i) => i.answered.includes(mePerson.id)) : [];
  const shown = meOnly ? meItems : topic === ALL ? items : items.filter((i) => i.topic === topic);
  const deckKey = meOnly ? `me-${me}` : topic;
  const active = pos.deck === deckKey ? pos.i : 0;
  const setActive = useCallback((i: number) => setPos({ deck: deckKey, i }), [deckKey]);

  // '홈'으로 되돌리는 중(아래 home-reset 설명)
  const resetting = useRef(false);
  const resetTimer = useRef<number | undefined>(undefined);
  // 보던 카드 기억(사용자 제보 2026-12-02: 다른 페이지에 갔다 오면 첫 카드로 돌아감).
  // 카드 목록이 그려질 때 저장된 카드로 바로 스크롤만 한다 → 스크롤 처리(onScroll)가 '지금 카드'를 맞춘다.
  useEffect(() => {
    if (view !== "cards" || resetting.current) return;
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
  }, [view, deckKey]);

  // 메뉴의 '홈': 이미 홈이면 첫 카드로 되돌린다.
  // 경쟁 상태(QA 12/4, 671번 중 1번 '3 / 26'): '홈'은 카테고리를 '전체'로 바꾸고(다시 그리기 예약) 곧바로 이 이벤트를 보낸다.
  // 새 덱이 그려지기 전에 옛 덱의 스크롤 이벤트가 '지금 카드'를 다시 저장하면, 덱이 바뀔 때 되돌리기가 그 카드로 점프했다.
  // → 되돌리는 동안(첫 카드에 닿을 때까지, 최대 1.5초)은 저장·되돌리기·스크롤로 지금 카드 바꾸기를 모두 멈춘다.
  useEffect(() => {
    const onReset = () => {
      const el = track.current;
      resetting.current = !!el && el.scrollLeft > 1;
      window.clearTimeout(resetTimer.current);
      resetTimer.current = window.setTimeout(() => (resetting.current = false), 1500);
      try {
        sessionStorage.removeItem(CARD_KEY);
      } catch {
        // 무시
      }
      el?.scrollTo({ left: 0, behavior: "smooth" });
      setActive(0);
    };
    window.addEventListener("home-reset", onReset);
    return () => {
      window.removeEventListener("home-reset", onReset);
      window.clearTimeout(resetTimer.current);
    };
  }, [setActive]);
  // 로빙 tabindex(외부 감사 2차): Tab은 지금 카드에만 멈춘다. 카드에 포커스가 있을 때 넘기면 포커스도 새 카드로 따라간다.
  useEffect(() => {
    const el = track.current;
    if (!el || !el.contains(document.activeElement) || document.activeElement === el) return;
    (el.children[active]?.querySelector("a") as HTMLElement | null)?.focus({ preventScroll: true });
  }, [active]);
  // 지금 카드를 저장(처음 그려질 때 0번이 저장돼도, 위 되돌리기가 먼저 읽는다)
  useEffect(() => {
    if (view !== "cards" || meOnly || !shown[active] || resetting.current) return; // 철학자 필터 덱은 기억하지 않음(닫으면 전체 첫 카드부터)
    try {
      sessionStorage.setItem(CARD_KEY, shown[active].id);
    } catch {
      // 저장이 막혀도 무시
    }
  }, [view, active, shown, meOnly]);
  // 홈 DOM 줄이기(메인 담당 12/4: 1,864개 → 권장 1,500): 지금 카드 ±2장만 겉면 전체, 나머지는 제목 링크만.
  // 줄 높이는 '덱에서 가장 긴 카드'라(넘겨도 출렁이지 않게) 먼저 전체를 그린 채 높이를 재고(그리기 전, 레이아웃 효과),
  // 그 높이를 줄의 최소 높이로 고정한 뒤 가볍게 바꾼다 → 화면 높이가 그대로라 CLS 0. 덱·폭이 바뀌면 다시 잰다.
  // 처음 그림(서버 HTML·하이드레이션)은 전부 전체라 하이드레이션이 어긋나지 않는다.
  const [measured, setMeasured] = useState<{ deck: string; w: number; h: number } | null>(null);
  const lite = view === "cards" && measured?.deck === deckKey;
  useLayoutEffect(() => {
    const el = track.current;
    if (view !== "cards" || lite || !el) return;
    setMeasured({ deck: deckKey, w: el.clientWidth, h: el.offsetHeight });
  }, [view, deckKey, lite]);
  useEffect(() => {
    const el = track.current;
    if (!lite || !el) return;
    const ro = new ResizeObserver(() => {
      if (measured && Math.abs(el.clientWidth - measured.w) > 1) setMeasured(null); // 폭이 바뀌면 카드 높이도 바뀐다 → 다시 잰다
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [lite, measured]);

  const current = meOnly
    ? { name: mePerson!.name, count: meItems.length }
    : topic === ALL
      ? { name: "전체", count: items.length }
      : topics.find((t) => t.id === topic)!;

  // 넘기는 중에 또 누르면(키보드 →→, 화살표 버튼 연타) 지금 카드가 아니라 가고 있는 카드에서 한 장 더(QA 12/3).
  const target = useRef<number | null>(null);
  const targetTimer = useRef<number | undefined>(undefined);
  // 가운데에 가장 가까운 카드를 '지금 카드'로
  const onScroll = useCallback(() => {
    const el = track.current;
    if (!el) return;
    // '홈'으로 되돌리는 중: 첫 카드에 닿을 때까지 지금 카드는 0으로 둔다(위 경쟁 상태 설명)
    if (resetting.current) {
      if (el.scrollLeft <= 1) resetting.current = false;
      setActive(0);
      return;
    }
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
  }, [setActive]);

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
    if (id === ME) setMeFilter(true);
    else {
      setMeFilter(false);
      setTopic(id);
    }
    setActive(0);
    try {
      sessionStorage.removeItem(CARD_KEY); // 새 카테고리는 첫 카드부터
    } catch {
      // 무시
    }
    sheet.current?.close();
  };

  return (
    <section id="home-cards" aria-label="질문 카드" className="scroll-mt-20">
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
          <p className="text-xs leading-relaxed text-muted">
            생각하는 방식이 닮은 사람끼리 묶었어요. 같은 학파라는 뜻은 아니에요.
          </p>
          {schools.map((s) => {
            const list = people.filter((p) => p.school === s.id);
            if (list.length === 0) return null;
            return (
              // 결 색(정체성 표시): 제목 글자·점과 초상 고리. 결 이름 글자가 함께라 색만으로 전하지 않는다
              <section key={s.id} aria-labelledby={`people-${s.id}`} data-school={s.id}>
                <h2
                  id={`people-${s.id}`}
                  className="flex items-center gap-1.5 text-sm font-semibold tracking-wide text-sc"
                >
                  <span aria-hidden className="size-2 rounded-full bg-sc" />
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
          {/* '전체'는 대주제로 나누지 않고 고민 순서(priority) 그대로 한 목록, 질문마다 '왜 이 순서?'(한 번에 하나) */}
          {!meOnly && topic === ALL ? (
            <section aria-labelledby="list-all">
              <h2 id="list-all" className="text-sm font-semibold tracking-wide text-muted">
                전체 <span className="tabular-nums">{shown.length}</span>
                <span className="font-normal"> · 많이 꺼내는 고민 순</span>
              </h2>
              <ol className="mt-2 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
                {shown.map((item) => (
                  <li key={item.id}>
                    <ListRow item={item} label={item.topicName} />
                    {item.priorityReason && (
                      <div className="-mt-2 px-4 pb-2">
                        <WhyButton panelId={`prio-${item.id}`} kind="sort">
                          왜 이 순서?
                        </WhyButton>
                        <ExplainPanel id={`prio-${item.id}`}>{item.priorityReason}</ExplainPanel>
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          ) : (meOnly || topic === ALL ? topics : topics.filter((t) => t.id === topic)).map(
            (t) => {
              const list = shown.filter((i) => i.topic === t.id);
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
                        <ListRow item={item} />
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
          {/* 카드 폭·여백은 이 틀 너비 기준(cqw): 여백 = (100 - 카드 폭) / 2 라 첫 카드부터 가운데, 양옆이 대칭(디자인 리뷰 12/3) */}
          <div className="@container relative -mx-4 mt-2 sm:mx-0 sm:mt-4">
            <button
              type="button"
              onClick={() => step(-1)}
              disabled={active === 0}
              aria-label="이전 카드"
              className="absolute top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface/90 text-lg text-ink shadow-md backdrop-blur transition hover:border-accent hover:text-accent disabled:pointer-events-none disabled:opacity-0 left-1 sm:left-[calc(25cqw-3.25rem)] [@media(pointer:coarse)]:hidden"
            >
              <span aria-hidden>‹</span>
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              disabled={active >= shown.length - 1}
              aria-label="다음 카드"
              className="absolute top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface/90 text-lg text-ink shadow-md backdrop-blur transition hover:border-accent hover:text-accent disabled:pointer-events-none disabled:opacity-0 right-1 sm:right-[calc(25cqw-3.25rem)] [@media(pointer:coarse)]:hidden"
            >
              <span aria-hidden>›</span>
            </button>
            <ul
              key={deckKey}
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
              style={lite ? { minHeight: measured!.h } : undefined}
              className={`animate-rise flex items-stretch snap-x gap-3 overflow-x-auto px-[9cqw] pb-2 pt-1 [scrollbar-width:none] sm:px-[25cqw] [&::-webkit-scrollbar]:hidden ${dragging ? "cursor-grabbing select-none snap-none" : "cursor-grab snap-mandatory scroll-smooth"}`}
            >
              {/* 높이: 고정 최소 높이 없이 줄 높이 = 덱에서 가장 긴 카드(넘겨도 아래가 출렁이지 않음, 디자인 리뷰 12/3).
                  카드는 모두 줄 높이로 늘리고(items-stretch + h-full) 남는 높이는 카드 안, 하단 줄 위로 들어간다.
                  예전(items-start)에는 짧은 카드 아래에 최대 약 150px 빈칸이 생겼다(메인 담당 12/3) */}
              {shown.map((item, i) => (
                <li
                  key={item.id}
                  data-index={i}
                  data-active={i === active}
                  aria-current={i === active ? "true" : undefined}
                  className="flex w-[82cqw] shrink-0 snap-center transition duration-300 ease-out data-[active=false]:scale-[0.93] sm:w-[50cqw]"
                >
                  {!lite || Math.abs(i - active) <= 2 ? (
                    <QuestionModal
                      questionId={item.id}
                      href={item.href}
                      triggerClassName="flex w-full flex-col overflow-hidden rounded-3xl border border-line bg-surface text-left shadow-sm transition hover:border-accent hover:shadow-lg in-data-[active=true]:shadow-lg [-webkit-user-drag:none]"
                      trigger={<QuestionCardFace {...item} me={mePerson?.id} schoolOf={schoolOf} />}
                      tabIndex={i === active ? 0 : -1}
                      title={item.title}
                    />
                  ) : (
                    // 화면 밖 카드: 제목 링크만(높이는 줄 높이로 늘어남). 누르면 위 onClickCapture가 그 카드로 넘긴다
                    <a href={item.href} tabIndex={-1} className="flex w-full flex-col overflow-hidden rounded-3xl border border-line bg-surface text-left shadow-sm transition hover:border-accent hover:shadow-lg in-data-[active=true]:shadow-lg [-webkit-user-drag:none]">
                      <span className="px-5 pt-4 text-xl font-bold leading-snug tracking-tight">{item.title}</span>
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* 위치: 점 없이 숫자만(디자인 리뷰 12/3: 점 19개는 너무 작고 숫자와 겹침. 카드 수가 적어도 같은 규칙) */}
          <p
            className="mt-2 text-center text-xs tabular-nums text-muted"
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
            요즘 무슨 고민이 있어요?
          </h2>
          <ul className="mt-4 space-y-2">
            {[
              ...(mePerson
                ? [
                    {
                      id: ME,
                      name: `${mePerson.name}의 답`,
                      count: meItems.length,
                      sample: `${mePerson.name}${subjectParticle(mePerson.name)} 답한 질문만 넘겨 보기`,
                    },
                  ]
                : []),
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
                  aria-pressed={t.id === ME ? meOnly : !meOnly && topic === t.id}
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

/** 전체보기 목록의 한 줄(질문 + 갈래·대표 카드 한 줄). label이 있으면 대주제 이름을 작게. */
function ListRow({ item, label }: { item: BrowserItem; label?: string }) {
  return (
    <QuestionModal
      questionId={item.id}
      href={item.href}
      triggerClassName="block px-4 py-3.5 transition hover:bg-accent-soft/50"
      trigger={
        <>
          {label && <span className="block text-xs text-muted">{label}</span>}
          <span className="block font-semibold leading-snug">{item.title}</span>
          <span className="mt-1.5 block space-y-0.5 text-xs leading-relaxed text-muted">
            {item.axes.map((a) => (
              <span key={a.name} className="flex gap-1.5">
                <span aria-hidden className="text-muted">
                  ┗
                </span>
                <span className="min-w-0">
                  <span className="text-ink">{a.name}</span> — {a.people.map((p) => p.name).join(" · ")}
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
  );
}
