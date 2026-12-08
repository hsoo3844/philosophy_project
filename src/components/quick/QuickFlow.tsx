"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { quickResult, totalSteps, walk, type Swipe } from "@/lib/quick/flow";
import type { QuickTest } from "@/lib/quick/schema";
import { EndingList } from "./EndingList";
import { QuickEndingView, type PersonInfo } from "./QuickEnding";
import { DepthScene } from "./DepthScene";

type Props = {
  quick: QuickTest;
  schools: { id: string; name: string }[];
  people: PersonInfo[];
  /** 결말마다 닿는 비율(무작위 기준, 빌드 때 모든 길을 셈). */
  odds: Record<string, number>;
  /** 결말마다 실제로 닿는 길 하나(개발용 바로가기). */
  samples: Record<string, Swipe[]>;
  /** 개발용 결말 바로가기를 보일지(SHOW_ENDING_SHORTCUTS). */
  shortcuts: boolean;
};

/** 이만큼(px) 또는 카드 폭의 30% 넘게 끌면 넘어간다. */
const THRESHOLD = 90;
const LABEL: Record<Swipe, string> = { yes: "나다", no: "아니다" };

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * 1단계 테스트(스와이프 카드, 12/8 초안): 시작 → 카드 한 장씩(오른쪽 '나다' / 왼쪽 '아니다') → 결말.
 * 넘기는 방법 셋: 끌기(포인터: 터치·마우스) · 아래 버튼 · 키보드 ←/→. 넘길 때마다 1인칭 장면(DepthScene)이 화면 안쪽으로 한 걸음 나아간다.
 * 답은 이 화면 상태에만 있다(기록·이벤트·서버 전송 없음, 초안).
 */
export function QuickFlow({ quick, schools, people, odds, samples, shortcuts }: Props) {
  const [started, setStarted] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [fromList, setFromList] = useState(false);
  const [swipes, setSwipes] = useState<Swipe[]>([]);
  const [lastStory, setLastStory] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const total = totalSteps(quick);
  const { next } = useMemo(() => walk(quick, swipes), [quick, swipes]);
  const done = started && !next;
  const stageOf = useMemo(() => quick.stages.flatMap((s, i) => s.slots.map(() => i)), [quick]);

  const cardRef = useRef<HTMLDivElement>(null);
  const hintYes = useRef<HTMLSpanElement>(null);
  const hintNo = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const busy = useRef(false);
  const drag = useRef<{ id: number; x: number; y: number; dx: number; horizontal: boolean | null } | null>(null);

  const setOffset = (dx: number, cls = "") => {
    const el = cardRef.current;
    if (!el) return;
    el.className = el.className.replace(/\s?quick-(fly|back|card-in)/g, "") + (cls ? ` ${cls}` : "");
    el.style.transform = dx ? `translate3d(${dx}px, 0, 0) rotate(${dx / 18}deg)` : "";
    const r = Math.min(1, Math.abs(dx) / THRESHOLD);
    if (hintYes.current) hintYes.current.style.opacity = String(dx > 0 ? r : 0);
    if (hintNo.current) hintNo.current.style.opacity = String(dx < 0 ? r : 0);
  };

  const commit = useCallback(
    (sw: Swipe) => {
      if (!next) return;
      const story = next.card[sw].story;
      const after = [...swipes, sw];
      const following = walk(quick, after).next;
      setSwipes(after);
      setLastStory(story);
      setAnnounce(
        following
          ? `${LABEL[sw]}. ${story} 다음 카드, ${following.stageName} ${after.length + 1}/${total}: ${following.card.text}`
          : `${LABEL[sw]}. ${story} 마지막 카드였어요. 결말을 보여 드려요.`,
      );
      busy.current = false;
    },
    [next, swipes, quick, total],
  );

  /** 카드를 그 방향으로 날려 보낸 뒤 다음 카드로. 동작 줄이기면 바로. */
  const fly = useCallback(
    (sw: Swipe) => {
      if (busy.current || !next) return;
      busy.current = true;
      if (reducedMotion() || !cardRef.current) {
        commit(sw);
        return;
      }
      const w = cardRef.current.offsetWidth + 160;
      setOffset(sw === "yes" ? w : -w, "quick-fly");
      window.setTimeout(() => commit(sw), 240);
    },
    [next, commit],
  );

  // 새 카드: 가운데로 되돌리고 들어오는 모양
  useEffect(() => {
    if (!started || !next) return;
    setOffset(0, reducedMotion() ? "" : "quick-card-in");
  }, [started, next]);

  // 키보드 ←/→(입력 칸·수정 키 조합은 건드리지 않음)
  useEffect(() => {
    if (!started || done) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        fly("yes");
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        fly("no");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started, done, fly]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (busy.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, horizontal: null };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    // 처음 움직인 방향으로 판단: 세로면 화면 스크롤에 맡긴다
    if (d.horizontal === null && Math.hypot(dx, dy) > 6) {
      d.horizontal = Math.abs(dx) > Math.abs(dy);
      if (d.horizontal) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    if (!d.horizontal) return;
    d.dx = dx;
    setOffset(dx);
  };
  const onPointerEnd = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.horizontal) return;
    const limit = Math.min(THRESHOLD, (cardRef.current?.offsetWidth ?? 300) * 0.3);
    if (Math.abs(d.dx) >= limit) fly(d.dx > 0 ? "yes" : "no");
    else setOffset(0, "quick-back");
  };

  /** 개발용: 그 결말에 닿는 길로 결과 화면을 바로 연다(주소 #ending=<id>). */
  const openEnding = useCallback(
    (id: string) => {
      const path = samples[id];
      if (!path) return;
      const { steps } = walk(quick, path);
      setSwipes(path);
      setLastStory(steps.at(-1)?.card[path[steps.length - 1]].story ?? null);
      setStarted(true);
      setFromList(true);
      setAnnounce("");
      history.replaceState(history.state, "", `#ending=${id}`);
      window.setTimeout(() => {
        document.getElementById("quick-ending-title")?.focus();
        window.scrollTo(0, 0);
      }, 0);
    },
    [quick, samples],
  );

  useEffect(() => {
    if (!shortcuts) return;
    const id = decodeURIComponent(location.hash.match(/^#ending=([a-z0-9-]+)$/)?.[1] ?? "");
    if (id && samples[id]) queueMicrotask(() => openEnding(id));
  }, [shortcuts, samples, openEnding]);

  // 끝까지 넘기면 결말 제목으로 초점
  useEffect(() => {
    if (done && !fromList) document.getElementById("quick-ending-title")?.focus();
  }, [done, fromList]);

  function reset(toList: boolean) {
    setStarted(false);
    setSwipes([]);
    setLastStory(null);
    setAnnounce("");
    setFromList(false);
    setListOpen(toList);
    if (location.hash) history.replaceState(history.state, "", location.pathname + location.search);
    if (toList) window.setTimeout(() => document.getElementById("ending-list")?.scrollIntoView(), 0);
  }

  function start() {
    setFromList(false);
    setStarted(true);
    setSwipes([]);
    setLastStory(null);
    const first = walk(quick, []).next!;
    setAnnounce(`${first.stageName} 1/${total}: ${first.card.text}`);
    window.setTimeout(() => textRef.current?.focus(), 0);
  }

  const result = useMemo(
    () => (done ? quickResult(quick, schools, people, swipes) : null),
    [done, quick, schools, people, swipes],
  );

  return (
    <div>
      {started && <h1 className="sr-only">1단계 테스트</h1>}
      <div aria-live="polite" className="sr-only">
        {announce}
      </div>

      {/* 1인칭 장면: 시작 전엔 낮게, 넘기는 동안은 크게(표지판·이야기·카드가 장면 위에), 결말에선 노을에 멈춘 낮은 띠 */}
      <div
        className={`relative -mx-4 overflow-hidden border-y border-line bg-bg select-none sm:mx-0 sm:rounded-2xl sm:border ${
          !started ? "h-52" : next ? "h-[30rem]" : "h-44"
        }`}
      >
        <DepthScene stageOf={stageOf} steps={swipes.length} />
        {started && next && (
          <>
            {/* 매달린 표지판 */}
            <div className="absolute top-0 left-1/2 flex -translate-x-1/2 flex-col items-center">
              <div aria-hidden className="flex w-28 justify-between px-3">
                <span className="h-3 w-px bg-muted" />
                <span className="h-3 w-px bg-muted" />
              </div>
              <p className="rounded-md border border-muted bg-surface px-3 py-1 text-sm whitespace-nowrap text-muted shadow-sm">
                <strong className="font-semibold text-ink">{next.stageName}</strong> · {swipes.length + 1} / {total}
              </p>
            </div>
            {/* 바로 앞 선택의 이야기(두 줄 높이 고정) */}
            <p className="absolute inset-x-6 top-[4.25rem] line-clamp-2 min-h-[3em] text-center text-[0.9rem] leading-snug text-muted">
              <span className="rounded bg-bg/85 box-decoration-clone px-1">{lastStory ?? "아직 아무것도 없어요. 첫 장을 넘겨 보세요."}</span>
            </p>
            <div
              ref={cardRef}
              key={next.card.id}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerEnd}
              onPointerCancel={onPointerEnd}
              className="absolute inset-x-8 bottom-4 flex h-56 cursor-grab touch-pan-y flex-col rounded-2xl border border-line bg-surface p-5 shadow-md active:cursor-grabbing"
              data-card={next.card.id}
            >
              <span ref={hintNo} aria-hidden className="absolute top-3 right-3 rotate-6 rounded-md border-2 border-accent px-2 py-0.5 text-sm font-bold text-accent opacity-0">
                아니다
              </span>
              <span ref={hintYes} aria-hidden className="absolute top-3 left-3 -rotate-6 rounded-md border-2 border-accent px-2 py-0.5 text-sm font-bold text-accent opacity-0">
                나다
              </span>
              <p
                ref={textRef}
                tabIndex={-1}
                className="my-auto text-xl font-bold leading-snug tracking-tight outline-none! [word-break:keep-all]"
              >
                {next.card.text}
              </p>
              <p className="text-center text-xs text-muted">이게 나라면 오른쪽, 아니면 왼쪽으로</p>
            </div>
          </>
        )}
      </div>

      {!started && (
        <div className="mt-6">
          <p className="text-sm text-muted">
            카드 {total}장 · 약 2분 · 정답 없음 <span className="text-draft">· 초안</span>
          </p>
          <h1 className="mt-2 text-[1.75rem] font-bold leading-snug tracking-tight sm:text-3xl">1단계 테스트</h1>
          <p className="mt-2 leading-relaxed">{quick.intro}</p>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            끝에 닿으면 당신 인생의 결말과, 그 삶과 닮은 철학자를 보여 드려요. 답은 어디에도 저장하지 않아요.
          </p>
          <button type="button" className="btn-primary mt-6" onClick={start}>
            출발하기
          </button>
          {shortcuts && (
            <div className="mt-8 border-t border-dashed border-line pt-4">
              <button type="button" className="btn-quiet" aria-expanded={listOpen} aria-controls="ending-list-wrap" onClick={() => setListOpen(!listOpen)}>
                <span className="btn-quiet-face">
                  엔딩 바로가기(개발용)
                  <span className="btn-quiet-mark" aria-hidden>
                    {listOpen ? "▲" : "▼"}
                  </span>
                </span>
              </button>
              <div id="ending-list-wrap" hidden={!listOpen}>
                {listOpen && <EndingList quick={quick} schools={schools} odds={odds} onOpen={openEnding} />}
              </div>
            </div>
          )}
        </div>
      )}

      {started && next && (
        <div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button type="button" className="btn-secondary w-full" onClick={() => fly("no")}>
              <span aria-hidden>←&nbsp;</span>아니다
            </button>
            <button type="button" className="btn-secondary w-full" onClick={() => fly("yes")}>
              나다<span aria-hidden>&nbsp;→</span>
            </button>
          </div>
        </div>
      )}

      {result && (
        <QuickEndingView
          result={result}
          schools={schools}
          people={people}
          odds={odds[result.ending.id] ?? 0}
          onRestart={() => reset(false)}
          onBackToList={fromList ? () => reset(true) : undefined}
        />
      )}
    </div>
  );
}
