"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { preload } from "react-dom";
import { RouteDialogFrame, plainClick, useRouteDialog } from "@/components/modal/RouteDialog";
import { ScrollTo } from "@/components/modal/ScrollTo";
import { LazyQuestionDetail, loadQuestion } from "@/components/question/LazyQuestionDetail";
import { TrackQuestionView } from "@/components/TrackView";
import { kstDateKey } from "@/lib/content/daily";
import type { BuiltDaily, DailyItem } from "@/lib/content/daily-payload";
import { advanceMs, dragStep, recommendOrder, recommendPool } from "@/lib/content/recommend";
import { DeckArrow } from "./DeckArrow";

// 오늘 날짜는 브라우저에서만 안다(정적 사이트). 서버 HTML과 하이드레이션은 빌드한 날(KST)의 문장(built) →
// 방문 날짜가 다르면 하이드레이션 뒤 그날 문장으로 바꾼다(예약 배포가 늦거나 실패해도). 1분마다 다시 읽어 자정을 넘기면 바뀐다.
function subscribeDay(onChange: () => void) {
  const t = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(t);
}
const todayKey = () => kstDateKey(new Date());

function subscribeMotion(onChange: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const DAILY_URL = "/data/daily.json";
let listPromise: Promise<DailyItem[]> | null = null;
function loadList() {
  listPromise ??= fetch(DAILY_URL)
    .then((r) => (r.ok ? (r.json() as Promise<DailyItem[]>) : Promise.reject(new Error(String(r.status)))))
    .catch((e) => {
      listPromise = null;
      throw e;
    });
  return listPromise;
}

/** 화살표·밀기로 넘긴 직후에는 자동 넘김을 이만큼 더 늦춘다(읽으려고 고른 문장이 곧바로 넘어가지 않게). */
const HOLD_MS = 10_000;
/** 이만큼 옆으로 움직여야 끌기로 본다(px). 그 전에 세로로 더 움직이면 스크롤로 두고 끌기를 시작하지 않는다. */
const DRAG_START_PX = 8;

type Drag = {
  id: number;
  x: number;
  y: number;
  /** 끌기로 정해졌는지(가로로 DRAG_START_PX 넘게) */
  on: boolean;
  dx: number;
  /** 속도 계산용 직전 위치·시각 */
  lx: number;
  lt: number;
  v: number;
};

type Opened = { question: string; card: string; title: string; href: string };
const hrefOf = (item: DailyItem) => `/q/${item.question}/#${item.id}`;

/**
 * 홈 '문장 추천'(12/9 사용자 결정, 옛 '오늘의 한 문장'). 공개 카드의 원문 발췌를 한 문장씩, 첫 문장은 그날(KST) 문장.
 * - 일정 시간마다 다음 문장(간격은 문장 길이, recommend.ts advanceMs). 상자 양옆 바깥 화살표·키보드 ←→·끌기(손가락·마우스, Pointer Events)로 넘긴다(끝에서 처음으로 돈다).
 * - 끌기(12/10 사용자 "드래그 해도 넘길 수 있게"): 끄는 동안 문장이 따라 움직이고, 폭의 20% 넘게 또는 빠르게 튕기면 넘김, 아니면 제자리로(recommend.ts dragStep).
 *   끌었으면 뒤따르는 클릭(팝업 열기)은 무시. 세로 스크롤은 막지 않는다(touch-action: pan-y). 동작 줄이기면 따라오는 움직임 없이 넘김만.
 * - 자동 넘김 멈춤: 마우스를 올림, 포커스가 안에 있음(팝업이 열린 동안 포함), 넘긴 직후(HOLD_MS), 탭 숨김, 화면 밖. 동작 줄이기 설정이면 자동 넘김 없음.
 * - 문장을 누르면 그 카드를 펼친 질문 팝업(/q/<질문>/#<카드>): 그 문장이 답한 질문에서 다른 철학자와 나란히 본다(docs/design.md 4장).
 * - 위에 제목 '문장 추천', 말한 사람은 문장 상자 오른쪽 아래 '— 니체'(12/10 사용자). 출처·인용 수준·원어는 문장을 눌러 여는 카드에 있다(12/9 "이름만 남겨").
 * - 넘길 때 좌우로 미끄러진다: 다음(›·왼쪽 밀기·자동)은 오른쪽에서, 이전(‹·오른쪽 밀기)은 왼쪽에서 들어온다. 동작 줄이기면 움직임 없이 바로 바뀐다.
 * - 첫 문장은 HTML에 미리 그린다(LCP). 문장 칸 높이는 고정(모바일 3줄·640px 이상 2줄)이고 문장은 칸 세로 가운데(12/10 "아래쪽 정렬이라 이상해")라 어느 문장으로 넘어가도 아래가 밀리지 않는다.
 */
export function QuoteRecommend({ built }: { built: BuiltDaily }) {
  // 다른 날짜·넘기기에 쓸 목록: <head> preload로 JS와 함께 받아 둔다(fetch와 같은 모드). 첫 문장은 HTML에 있으니 낮은 우선순위.
  preload(DAILY_URL, { as: "fetch", crossOrigin: "anonymous", fetchPriority: "low" });
  const key = useSyncExternalStore(subscribeDay, todayKey, () => built.day);
  const reduce = useSyncExternalStore(subscribeMotion, reducedMotion, () => true);
  const box = useRef<HTMLElement>(null);
  const [list, setList] = useState<DailyItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [pos, setPos] = useState<{ day: string; i: number; manual: boolean; dir: 1 | -1 }>({ day: built.day, i: 0, manual: false, dir: 1 });
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [hidden, setHidden] = useState(false);
  const dialog = useRouteDialog<Opened>("quote:q");
  const slide = useRef<HTMLElement>(null);
  const drag = useRef<Drag | null>(null);
  const dragged = useRef(false);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    let alive = true;
    loadList().then(
      (l) => {
        if (!alive) return;
        setList(l);
        setFailed(false);
      },
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [key]); // 날짜가 바뀌었는데 앞서 받기에 실패했으면 다시 받는다

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    io.observe(el);
    const onVis = () => setHidden(document.hidden);
    onVis();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const order = list ? recommendOrder(recommendPool(list), key) : null;
  const n = order?.length ?? 0;
  const i = pos.day === key ? pos.i : 0; // 날짜가 바뀌면 그날 문장부터
  // 빌드한 날이면 목록이 오기 전에도 HTML의 문장. 다른 날이면 목록에서, 받는 동안만 HTML의 문장을 둔다.
  const item = order && n > 0 ? order[i % n] : key !== built.day && failed ? null : built.item;
  const running = !reduce && n > 1 && !hover && !focus && !dragging && onScreen && !hidden && dialog.item === null;
  const wait = item ? advanceMs(item.excerpt.ko) + (pos.manual ? HOLD_MS : 0) : 0;

  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => setPos({ day: key, i: i + 1, manual: false, dir: 1 }), wait);
    return () => window.clearTimeout(t);
  }, [running, key, i, wait]);

  // 다른 날인데 받기에 실패하면 옛 문장을 그날 추천으로 두지 않고 접는다(홈의 다른 내용은 그대로).
  if (!item) return null;

  const step = (dir: 1 | -1) => n > 1 && setPos({ day: key, i: (i + dir + n) % n, manual: true, dir });

  const open = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (dragged.current) {
      e.preventDefault(); // 끌고 난 뒤 따라오는 클릭은 팝업을 열지 않는다
      dragged.current = false;
      return;
    }
    if (!plainClick(e)) return;
    e.preventDefault();
    const href = hrefOf(item);
    dialog.show({ question: item.question, card: item.id, title: item.questionTitle, href }, href);
  };

  /** 끈 만큼 문장(figure)을 옮긴다. back: 놓은 뒤 제자리로 돌아가는 움직임 */
  const follow = (dx: number, back = false) => {
    const el = slide.current;
    if (!el || reduce) return;
    el.style.transition = back ? "transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)" : "";
    el.style.transform = dx ? `translateX(${dx}px)` : "";
  };

  const endDrag = (e: React.PointerEvent<HTMLElement>, cancel: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.on) return;
    setDragging(false);
    dragged.current = true; // 놓은 뒤 오는 click 무시(다음 pointerdown·잠시 뒤 풀림)
    window.setTimeout(() => (dragged.current = false), 400);
    const dir = cancel ? 0 : dragStep(d.dx, e.currentTarget.clientWidth, d.v);
    if (dir) {
      follow(0); // 새 문장은 넘김 움직임(slide-next/prev)으로 들어온다
      step(dir);
    } else follow(0, true);
  };

  return (
    <section
      ref={box}
      aria-labelledby="quote-title"
      data-day={order || key === built.day ? key : built.day}
      data-run={running}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setFocus(false)}
      onKeyDown={(e) => {
        if (dialog.item || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
        e.preventDefault();
        step(e.key === "ArrowRight" ? 1 : -1);
      }}
      // 화살표는 상자 양옆 바깥(12/10 사용자). 이 틀이 화살표 자리(44px)까지 품는다: 모바일은 본문 여백 16px 중 8px를 빌려(-mx-2) 화면 끝 8px 안,
      // 상자는 양옆 48px 안쪽. 문장 폭은 예전(상자 안 화살표 자리 52px씩)과 같아 고정 높이 그대로 맞는다.
      // 1024px 이상은 본문 밖 여백이 넉넉해 화살표를 본문 칸 밖에 두고 상자는 아래 카드와 같은 폭.
      className="relative -mx-2 px-12 lg:-mx-14 lg:px-14"
    >
      <div
        // 끌기 영역: 상자 전체. 가로 끌기만 받고 세로 스크롤은 브라우저에(touch-pan-y), 끄는 동안 글자 선택·링크 끌기 없음
        className={`touch-pan-y select-none overflow-hidden rounded-2xl border border-line bg-surface px-3 py-1 shadow-sm sm:py-2.5 lg:px-6 ${dragging ? "cursor-grabbing" : ""}`}
        onDragStart={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (n < 2 || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
          dragged.current = false;
          drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, dx: 0, lx: e.clientX, lt: e.timeStamp, v: 0 };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          const dx = e.clientX - d.x;
          if (!d.on) {
            const dy = e.clientY - d.y;
            if (Math.abs(dy) > DRAG_START_PX && Math.abs(dy) >= Math.abs(dx)) {
              drag.current = null; // 세로로 움직였다: 스크롤
              return;
            }
            if (Math.abs(dx) <= DRAG_START_PX) return;
            d.on = true;
            setDragging(true);
            try {
              e.currentTarget.setPointerCapture(e.pointerId); // 상자 밖으로 끌고 나가도 계속 받는다
            } catch {
              // 이미 끝난 포인터 등: 캡처 없이도 끌기는 된다
            }
          }
          const dt = e.timeStamp - d.lt;
          if (dt > 0) d.v = (e.clientX - d.lx) / dt;
          d.lx = e.clientX;
          d.lt = e.timeStamp;
          d.dx = dx;
          follow(dx);
        }}
        onPointerUp={(e) => endDrag(e, false)}
        onPointerCancel={(e) => endDrag(e, true)}
      >
        <h2 id="quote-title" className="text-xs font-semibold leading-4 text-muted">
          문장 추천
        </h2>
        <figure
          ref={slide}
          // 넘긴 문장 알림: 자동으로 넘어갈 때는 읽어 주지 않고(off), 직접 넘겼을 때만(polite)
          aria-live={pos.manual ? "polite" : "off"}
        >
          {/* 문장 칸 높이 고정(모바일 3줄 14px·360px 미만 4줄·640px 이상 2줄, 가장 긴 60자 발췌가 들어감, 모든 공개 발췌로 실측): 넘겨도 아래가 밀리지 않게.
              문장은 칸 세로 가운데(12/10 사용자 "아래쪽 정렬이라 보기 이상해") */}
          <blockquote className="flex h-[3.54375rem] flex-col justify-center text-sm font-semibold leading-[1.35] [text-wrap:pretty] max-[359px]:h-[4.725rem] sm:h-[3.3rem] sm:text-lg sm:leading-[1.45]">
            <a
              href={hrefOf(item)}
              onClick={open}
              draggable={false}
              onPointerEnter={(e) => e.pointerType === "mouse" && void loadQuestion(item.question).catch(() => {})}
              onPointerDown={() => void loadQuestion(item.question).catch(() => {})}
              className="line-clamp-3 rounded-sm hover:text-accent max-[359px]:line-clamp-4 sm:line-clamp-2"
            >
              {/* 따옴표까지 글자 노드 하나로(레이아웃 흔들림). 넘길 때만 좌우로 들어오는 움직임(첫 문장은 LCP라 그대로, 동작 줄이기면 없음).
                  칸(a, line-clamp)이 overflow hidden이라 미끄러지는 동안 상자 밖으로 넘치지 않는다 */}
              <span
                key={item.id}
                data-dir={pos.dir > 0 ? "next" : "prev"}
                className={!reduce && (pos.i > 0 || pos.manual) ? (pos.dir > 0 ? "animate-slide-next inline-block" : "animate-slide-prev inline-block") : undefined}
              >{`\u201C${item.excerpt.ko}\u201D`}</span>
              {/* 화면 읽기 이름: "“문장” — 니체, 이 문장의 카드 보기"(말한 사람은 아래 줄에 보이지만 링크 이름에 넣어 한 번만 읽는다) */}
              <span className="sr-only">{` — ${item.philosopher}, 이 문장의 카드 보기`}</span>
            </a>
          </blockquote>
          {/* 말한 사람: 문장 상자 오른쪽 아래(12/10 사용자). key: 바뀔 때 새로 그린다(같은 글자 노드가 자리를 옮기면 레이아웃 흔들림이 크게 잡힘) */}
          <figcaption key={item.id} aria-hidden className="text-right text-xs font-semibold leading-4 text-ink sm:text-sm sm:leading-5">
            — <span data-source>{item.philosopher}</span>
          </figcaption>
        </figure>
      </div>

      {/* 양옆 화살표: 상자 바깥(12/10 사용자 "화살표는 박스 양옆 바깥쪽으로"), 누르는 영역 44px, 틀(section)의 양끝.
          끝에서 처음으로 돌아 늘 누를 수 있다(목록을 받기 전엔 숨김) */}
      <DeckArrow dir={-1} label="이전 문장" onClick={() => step(-1)} disabled={n < 2} size="size-11" className="left-0" />
      <DeckArrow dir={1} label="다음 문장" onClick={() => step(1)} disabled={n < 2} size="size-11" className="right-0" />

      <RouteDialogFrame dialog={dialog} href={dialog.item?.href ?? "/"} labelledBy={dialog.item ? `q-${dialog.item.question}-title` : undefined}>
        {dialog.item && (
          <>
            <TrackQuestionView question={dialog.item.question} />
            <LazyQuestionDetail questionId={dialog.item.question} title={dialog.item.title} href={dialog.item.href} />
            <ScrollTo dialog={dialog.ref} id={dialog.item.card} />
          </>
        )}
      </RouteDialogFrame>
    </section>
  );
}
