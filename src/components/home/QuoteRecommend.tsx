"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { preload } from "react-dom";
import { RouteDialogFrame, plainClick, useRouteDialog } from "@/components/modal/RouteDialog";
import { ScrollTo } from "@/components/modal/ScrollTo";
import { LazyQuestionDetail, loadQuestion } from "@/components/question/LazyQuestionDetail";
import { TrackQuestionView } from "@/components/TrackView";
import { kstDateKey } from "@/lib/content/daily";
import type { BuiltDaily, DailyItem } from "@/lib/content/daily-payload";
import { advanceMs, recommendOrder, recommendPool } from "@/lib/content/recommend";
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
/** 손가락으로 이만큼 넘게 옆으로 밀면 넘긴다(px). */
const SWIPE_PX = 40;

type Opened = { question: string; card: string; title: string; href: string };
const hrefOf = (item: DailyItem) => `/q/${item.question}/#${item.id}`;

/**
 * 홈 '문장 추천'(12/9 사용자 결정, 옛 '오늘의 한 문장'). 공개 카드의 원문 발췌를 한 문장씩, 첫 문장은 그날(KST) 문장.
 * - 일정 시간마다 다음 문장(간격은 문장 길이, recommend.ts advanceMs). 양옆 화살표·키보드 ←→·손가락 밀기로 넘긴다(끝에서 처음으로 돈다).
 * - 자동 넘김 멈춤: 마우스를 올림, 포커스가 안에 있음(팝업이 열린 동안 포함), 넘긴 직후(HOLD_MS), 탭 숨김, 화면 밖. 동작 줄이기 설정이면 자동 넘김 없음.
 * - 문장을 누르면 그 카드를 펼친 질문 팝업(/q/<질문>/#<카드>): 그 문장이 답한 질문에서 다른 철학자와 나란히 본다(docs/design.md 4장).
 * - 인용 수준 라벨('원문 발췌')과 '철학자 · 책'은 늘 보인다(설명 가능성: 출처는 빼지 않는다). 원어·'왜 이 문장?'은 뺐다(사용자 12/9), 원어는 팝업 카드에 있다.
 * - 첫 문장은 HTML에 미리 그린다(LCP). 문장 칸 높이는 고정(모바일 3줄·640px 이상 2줄)이라 어느 문장으로 넘어가도 아래가 밀리지 않는다.
 */
export function QuoteRecommend({ built }: { built: BuiltDaily }) {
  // 다른 날짜·넘기기에 쓸 목록: <head> preload로 JS와 함께 받아 둔다(fetch와 같은 모드). 첫 문장은 HTML에 있으니 낮은 우선순위.
  preload(DAILY_URL, { as: "fetch", crossOrigin: "anonymous", fetchPriority: "low" });
  const key = useSyncExternalStore(subscribeDay, todayKey, () => built.day);
  const reduce = useSyncExternalStore(subscribeMotion, reducedMotion, () => true);
  const box = useRef<HTMLElement>(null);
  const [list, setList] = useState<DailyItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [pos, setPos] = useState({ day: built.day, i: 0, manual: false });
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [hidden, setHidden] = useState(false);
  const dialog = useRouteDialog<Opened>("quote:q");
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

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
  const running = !reduce && n > 1 && !hover && !focus && onScreen && !hidden && dialog.item === null;
  const wait = item ? advanceMs(item.excerpt.ko) + (pos.manual ? HOLD_MS : 0) : 0;

  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => setPos({ day: key, i: i + 1, manual: false }), wait);
    return () => window.clearTimeout(t);
  }, [running, key, i, wait]);

  // 다른 날인데 받기에 실패하면 옛 문장을 그날 추천으로 두지 않고 접는다(홈의 다른 내용은 그대로).
  if (!item) return null;

  const step = (dir: 1 | -1) => n > 1 && setPos({ day: key, i: (i + dir + n) % n, manual: true });

  const open = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (swiped.current) {
      e.preventDefault();
      swiped.current = false;
      return;
    }
    if (!plainClick(e)) return;
    e.preventDefault();
    const href = hrefOf(item);
    dialog.show({ question: item.question, card: item.id, title: item.questionTitle, href }, href);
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
      className="relative rounded-2xl border border-line bg-surface px-[3.25rem] py-1 shadow-sm sm:py-2.5"
    >
      <figure
        className="touch-pan-y"
        // 넘긴 문장 알림: 자동으로 넘어갈 때는 읽어 주지 않고(off), 직접 넘겼을 때만(polite)
        aria-live={pos.manual ? "polite" : "off"}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") swipe.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const s = swipe.current;
          swipe.current = null;
          if (!s) return;
          const dx = e.clientX - s.x;
          if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(e.clientY - s.y)) {
            swiped.current = true; // 밀고 난 뒤 따라오는 클릭은 팝업을 열지 않는다
            window.setTimeout(() => (swiped.current = false), 400);
            step(dx < 0 ? 1 : -1);
          }
        }}
        onPointerCancel={() => (swipe.current = null)}
      >
        {/* 머리 한 줄(팀장 검토 12/9: 높이 줄이기): 제목 · 인용 수준 라벨 · '철학자 · 책'. 라벨과 출처는 늘 보인다(설명 가능성), 길면 책 이름이 잘린다 */}
        <figcaption className="flex min-w-0 items-center gap-x-2 text-xs leading-4 text-muted">
          <h2 id="quote-title" className="shrink-0 font-semibold">
            문장 추천
          </h2>
          {/* 이 문장은 카드의 원문 발췌(번역)라는 사실(외부 감사 2차: '그대로'·'직접 인용'이라 단정하지 않음). 카드 인용 수준 라벨과 같은 칩 */}
          <span className="shrink-0 whitespace-nowrap rounded-full border border-line px-1.5">
            원문 발췌<span className="sr-only">: 카드에 실린 원문 발췌를 우리말로 옮긴 것입니다</span>
          </span>
          {/* key: 바뀔 때 출처는 새로 그린다(같은 글자 노드가 자리를 옮겨 다니면 레이아웃 흔들림이 크게 잡힘). 이름 앞 결 색 점 + 결 색 이름(2026-12-03 시각 보강) */}
          <span key={item.id} data-source className="min-w-0 truncate">
            <span data-school={item.school || undefined} className="font-semibold text-sc">
              <span aria-hidden className="mr-1 inline-block size-1.5 rounded-full bg-sc align-middle" />
              {item.philosopher}
            </span>{" "}
            · {item.source.book}
            <span className="hidden sm:inline">, {item.source.location}</span>
          </span>
        </figcaption>
        {/* 문장 칸 높이 고정(모바일 3줄 14px·360px 미만 4줄·640px 이상 2줄, 가장 긴 60자 발췌가 들어감, 모든 공개 발췌로 실측): 넘겨도 아래가 밀리지 않게. 문장은 칸 아래쪽에 붙인다 */}
        <blockquote className="-mt-0.5 flex h-[3.54375rem] flex-col max-[359px]:h-[4.725rem] justify-end text-sm font-semibold leading-[1.35] [text-wrap:pretty] sm:mt-1 sm:h-[3.3rem] sm:text-lg sm:leading-[1.45]">
          <a
            href={hrefOf(item)}
            onClick={open}
            onPointerEnter={(e) => e.pointerType === "mouse" && void loadQuestion(item.question).catch(() => {})}
            onPointerDown={() => void loadQuestion(item.question).catch(() => {})}
            className="line-clamp-3 rounded-sm hover:text-accent max-[359px]:line-clamp-4 sm:line-clamp-2"
          >
            {/* 따옴표까지 글자 노드 하나로(레이아웃 흔들림). 넘길 때만 떠오르는 움직임(첫 문장은 LCP라 그대로) */}
            <span key={item.id} className={pos.i > 0 || pos.manual ? "animate-rise inline-block" : undefined}>{`\u201C${item.excerpt.ko}\u201D`}</span>
            <span className="sr-only">: 이 문장의 카드 보기</span>
          </a>
        </blockquote>
      </figure>

      {/* 양옆 화살표: 홈 카드 넘기기와 같은 모양·위치 규칙(DeckArrow, 틀 안 양끝 4px), 누르는 영역 44px. 상자 안이라 화면 가장자리에 닿지 않는다(팀장 검토 12/9).
          문장은 화살표 자리만큼 안쪽(px 3.25rem)에서 시작. 끝에서 처음으로 돌아 늘 누를 수 있다(목록을 받기 전엔 숨김) */}
      <DeckArrow dir={-1} label="이전 문장" onClick={() => step(-1)} disabled={n < 2} size="size-11" className="left-1" />
      <DeckArrow dir={1} label="다음 문장" onClick={() => step(1)} disabled={n < 2} size="size-11" className="right-1" />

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
