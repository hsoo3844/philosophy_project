"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { RouteDialogFrame, plainClick, useRouteDialog } from "@/components/modal/RouteDialog";
import { ScrollTo } from "@/components/modal/ScrollTo";
import { LazyQuestionDetail, loadQuestion } from "@/components/question/LazyQuestionDetail";
import { TrackQuestionView } from "@/components/TrackView";
import { kstDateKey } from "@/lib/content/daily";
import type { DailyItem } from "@/lib/content/daily-payload";
import { tickerOrder } from "@/lib/content/ticker";
import { loadList } from "./DailySentence";

/** 흐르는 빠르기(px/초)와 문장 사이 간격(px). 한 문장(한국어 60자 이내)이 휴대폰 띠를 지나는 데 10~15초. */
const SPEED = 48;
const GAP = 56;
/** 동작 줄이기 설정이면 흐르지 않고 이만큼마다 다음 문장으로 바꾼다. */
const STEP_MS = 8000;

function subscribeMotion(onChange: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Entry = { seq: number; at: number; from: number };
type Opened = { question: string; card: string; title: string; href: string };

const hrefOf = (item: DailyItem) => `/q/${item.question}/#${item.id}`;

/**
 * 홈 '흐르는 문장' 띠(12/9 사용자 결정: 명언 자체를 뉴스 아래 띠처럼, 구석에 멈추기 버튼).
 * 목적·위치·경로는 docs/design.md 4장 홈 항목.
 * - 문장은 '오늘의 한 문장'과 같은 목록(공개 카드의 원문 발췌, /data/daily.json — 홈이 이미 미리 받는 파일)에서 오늘 문장을 뺀 나머지.
 *   active(지금 사이트의 철학자)에 든 사람의 문장만.
 * - 한 문장씩 오른쪽에서 들어와 왼쪽으로 지나간다. 앞 문장 끝이 GAP만큼 들어오면 다음 문장이 들어온다(띠가 오래 비지 않게).
 *   움직임은 transform 애니메이션 하나(레이아웃을 다시 계산하지 않음). 띠 높이는 처음부터 고정(문장을 받아도 아래가 밀리지 않음).
 * - 멈춤: 구석 버튼, 마우스를 올리거나 키보드 포커스가 있을 때, 띠가 화면 밖이거나 탭이 숨었을 때, 띠에서 연 팝업이 열린 동안.
 * - 동작 줄이기 설정: 흐르지 않고 한 문장을 두고 8초마다 바꾼다(같은 멈춤 조건).
 * - 문장을 누르면 홈 질문 팝업과 같은 팝업이 그 카드를 펼친 채 열린다(결과 화면 카드 링크와 같은 경로 /q/<질문>/#<카드>).
 */
export function QuoteTicker({ active }: { active: string[] }) {
  const [items, setItems] = useState<DailyItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const reduce = useSyncExternalStore(subscribeMotion, reducedMotion, () => false);
  const band = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const dialog = useRouteDialog<Opened>("ticker:q");
  const activeKey = active.join(",");

  useEffect(() => {
    let alive = true;
    loadList().then(
      (list) => alive && setItems(tickerOrder(list, kstDateKey(new Date()), new Set(activeKey.split(",")))),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [activeKey]);

  useEffect(() => {
    const el = band.current;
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

  const running = !paused && !hover && !focus && onScreen && !hidden && dialog.item === null;
  const count = items?.length ?? 0;

  // 흐르는 모드: 띠 안에 있는 문장들. at = items 안 순번(돌고 돈다), from = 시작 위치(px, 띠 왼끝 기준)
  const [entries, setEntries] = useState<Entry[]>([]);
  const seq = useRef(0);
  useEffect(() => {
    if (count === 0 || reduce) return;
    seq.current += 1;
    // 처음 문장은 띠 왼끝에서 시작해 바로 읽히게(띠가 비어 있다 오른쪽에서 들어오길 기다리지 않게)
    setEntries([{ seq: seq.current, at: 0, from: 0 }]);
  }, [count, reduce]);
  const spawn = useCallback((after: Entry, from: number) => {
    setEntries((list) => {
      if (list.some((e) => e.seq > after.seq)) return list; // 이미 다음 문장이 있다
      seq.current += 1;
      return [...list, { seq: seq.current, at: after.at + 1, from }];
    });
  }, []);
  const remove = useCallback((done: Entry) => setEntries((list) => list.filter((e) => e.seq !== done.seq)), []);

  // 동작 줄이기 모드: 한 문장, 멈추지 않은 동안 STEP_MS마다 다음
  const [still, setStill] = useState(0);
  useEffect(() => {
    if (!reduce || !running || count < 2) return;
    const t = window.setInterval(() => setStill((i) => i + 1), STEP_MS);
    return () => window.clearInterval(t);
  }, [reduce, running, count]);

  const open = (e: React.MouseEvent<HTMLAnchorElement>, item: DailyItem) => {
    if (!plainClick(e)) return;
    e.preventDefault();
    const href = hrefOf(item);
    dialog.show({ question: item.question, card: item.id, title: item.questionTitle, href }, href);
  };

  const link = (item: DailyItem) => (
    <a
      href={hrefOf(item)}
      onClick={(e) => open(e, item)}
      onPointerEnter={(e) => e.pointerType === "mouse" && void loadQuestion(item.question).catch(() => {})}
      onPointerDown={() => void loadQuestion(item.question).catch(() => {})}
      className="inline-flex min-h-11 items-center whitespace-nowrap rounded-md px-1 text-sm hover:underline hover:underline-offset-4"
    >
      <span>{`“${item.excerpt.ko}”`}</span>
      <span className="ml-2 text-muted">— {item.philosopher}</span>
      <span className="sr-only">: 이 문장의 카드 보기</span>
    </a>
  );

  return (
    <section
      ref={band}
      aria-labelledby="ticker-title"
      data-run={running}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHover(false)}
      // 포커스 멈춤은 문장 링크에 있을 때만(멈춤 버튼에 포커스가 남아 '다시 흐르게'를 눌러도 멈춰 있지 않게). 팝업이 열린 동안은 dialog.item으로 멈춘다
      onFocus={(e) => setFocus(!!view.current?.contains(e.target))}
      onBlur={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
        setFocus(false);
        if (view.current) view.current.scrollLeft = 0; // 포커스가 문장을 보이게 띠를 밀었으면 되돌린다
      }}
      className={`ticker flex h-11 items-stretch overflow-hidden rounded-xl border border-line bg-surface ${failed ? "invisible" : ""}`}
    >
      {/* 무엇이 흐르는지: 카드의 원문 발췌를 옮긴 문장이라는 사실(오늘의 한 문장과 같은 라벨). 흐르지 않고 늘 보인다 */}
      <h2 id="ticker-title" className="flex shrink-0 items-center border-r border-line px-2.5 text-xs font-semibold text-muted">
        원문 발췌<span className="sr-only">: 철학자 카드에 실린 문장이 차례로 흘러가요</span>
      </h2>
      <div ref={view} className="ticker-view relative min-w-0 flex-1 overflow-hidden">
        {reduce
          ? count > 0 && (
              <div className="absolute inset-y-0 left-0 right-0 flex items-center truncate px-2">{link(items![still % count])}</div>
            )
          : count > 0 &&
            entries.map((e) => (
              <Moving key={e.seq} entry={e} view={view} onSpawn={spawn} onDone={remove}>
                {link(items![e.at % count])}
              </Moving>
            ))}
      </div>
      <button
        type="button"
        onClick={() => setPaused(!paused)}
        aria-label={paused ? "흐르는 문장 다시 흐르게" : "흐르는 문장 멈추기"}
        className="flex size-11 shrink-0 items-center justify-center border-l border-line text-muted hover:text-ink"
      >
        {paused ? (
          <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="currentColor">
            <path d="M4 2.5v11l9-5.5z" />
          </svg>
        ) : (
          <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="currentColor">
            <rect x="3.5" y="2.5" width="3" height="11" rx="0.5" />
            <rect x="9.5" y="2.5" width="3" height="11" rx="0.5" />
          </svg>
        )}
      </button>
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

/**
 * 흐르는 문장 하나. 그리기 전에 너비를 재서 두 애니메이션 시간을 정한다(globals.css의 ticker-cross·ticker-spawn):
 * ticker-cross = from에서 자기 너비만큼 왼쪽 밖으로(끝나면 지움), ticker-spawn = 뒤끝이 띠 오른끝에서 GAP만큼 들어올 때까지(끝나면 다음 문장).
 * 둘 다 띠의 data-run이 false면 멈춘다.
 */
function Moving({
  entry,
  view,
  onSpawn,
  onDone,
  children,
}: {
  entry: Entry;
  view: React.RefObject<HTMLDivElement | null>;
  onSpawn: (after: Entry, from: number) => void;
  onDone: (done: Entry) => void;
  children: React.ReactNode;
}) {
  const el = useRef<HTMLDivElement>(null);
  const width = useRef(0);
  useLayoutEffect(() => {
    const box = el.current;
    const vw = view.current?.clientWidth ?? 0;
    if (!box) return;
    const w = box.offsetWidth;
    width.current = w;
    const wait = entry.from + w + GAP - vw; // 뒤끝이 띠 오른끝 - GAP에 닿을 때까지 갈 거리
    box.style.setProperty("--from", `${entry.from}px`);
    box.style.setProperty("--cross", `${(entry.from + w) / SPEED}s`);
    box.style.setProperty("--spawn", `${Math.max(wait, 0) / SPEED}s`);
    if (wait <= 0) onSpawn(entry, entry.from + w + GAP); // 띠가 아직 비어 있으면 바로 옆에 이어 붙인다
  }, [entry, view, onSpawn]);
  return (
    <div
      ref={el}
      className="ticker-item absolute inset-y-0 left-0 flex items-center"
      onAnimationEnd={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.animationName === "ticker-spawn") onSpawn(entry, (view.current?.clientWidth ?? 0));
        else if (e.animationName === "ticker-cross") onDone(entry);
      }}
    >
      {children}
    </div>
  );
}
