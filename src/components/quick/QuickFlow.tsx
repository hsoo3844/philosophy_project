"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  quickResult,
  totalSteps,
  walk,
  walkerState,
  type Swipe,
} from "@/lib/quick/flow";
import {
  QUICK_NICKNAME_KEY,
  QUICK_NICKNAME_MAX,
  cleanQuickNickname,
  withName,
} from "@/lib/quick/name";
import type { QuickTest } from "@/lib/quick/schema";
import { EndingList } from "./EndingList";
import { QuickEndingView, type PersonInfo } from "./QuickEnding";
import { DepthScene } from "./DepthScene";
import { POSE_MS, QuickDefs, RoadCharacter } from "./RoadCharacter";
import { buildLook } from "@/lib/quick/look";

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

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * 1단계 테스트(스와이프 카드, 12/8 초안): 시작 → 카드 한 장씩(오른쪽 '나다' / 왼쪽 '아니다') → 결말.
 * 넘기는 방법 셋: 끌기(포인터: 터치·마우스) · 아래 버튼 · 키보드 ←/→. 넘길 때마다 1인칭 장면(DepthScene)이 화면 안쪽으로 한 걸음 나아간다.
 * 답은 이 화면 상태에만 있다(기록·이벤트·서버 전송 없음, 초안).
 */
export function QuickFlow({
  quick,
  schools,
  people,
  odds,
  samples,
  shortcuts,
}: Props) {
  const [started, setStarted] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [fromList, setFromList] = useState(false);
  const [swipes, setSwipes] = useState<Swipe[]>([]);
  const [lastStory, setLastStory] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [nickInput, setNickInput] = useState("");
  const [rest, setRest] = useState(false);
  const total = totalSteps(quick);
  const { next } = useMemo(() => walk(quick, swipes), [quick, swipes]);
  const done = started && !next;
  const nick = cleanQuickNickname(nickInput);
  const who = nick ?? "당신";
  const order = useMemo(() => schools.map((s) => s.id), [schools]);
  const walker = useMemo(
    () => walkerState(quick, schools, swipes),
    [quick, schools, swipes],
  );
  const built = useMemo(() => buildLook(walker, order), [walker, order]);
  const look = built.look;
  const stageOf = useMemo(
    () => quick.stages.flatMap((s, i) => s.slots.map(() => i)),
    [quick],
  );

  const cardRef = useRef<HTMLDivElement>(null);
  const hintYes = useRef<HTMLSpanElement>(null);
  const hintNo = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const busy = useRef(false);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    dx: number;
    horizontal: boolean | null;
  } | null>(null);

  const setOffset = (dx: number, cls = "") => {
    const el = cardRef.current;
    if (!el) return;
    el.className =
      el.className.replace(/\s?quick-(fly|back|card-in)/g, "") +
      (cls ? ` ${cls}` : "");
    el.style.transform = dx
      ? `translate3d(${dx}px, 0, 0) rotate(${dx / 18}deg)`
      : "";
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
      setRest(false);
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

  // 새 카드: 가운데로 되돌리고 들어오는 모양, 다 들어오면(CSS 지연) 장면을 흐리게
  useEffect(() => {
    if (!started || !next) return;
    setOffset(0, reducedMotion() ? "" : "quick-card-in");
    queueMicrotask(() => setRest(true));
  }, [started, next]);

  /** 이전 카드로: 마지막 답을 빼면 점수·플래그·이야기·장면(뒤로 한 걸음)·캐릭터가 모두 그 앞 상태로 돌아간다. */
  const back = useCallback(() => {
    if (busy.current || !swipes.length || !next) return;
    const before = swipes.slice(0, -1);
    const { steps, next: card } = walk(quick, before);
    const last = steps.at(-1);
    setRest(false);
    setSwipes(before);
    setLastStory(last ? last.card[before[steps.length - 1]].story : null);
    setAnnounce(
      `이전 카드로 돌아왔어요. ${card!.stageName} ${before.length + 1}/${total}: ${card!.card.text}`,
    );
    if (!before.length) window.setTimeout(() => textRef.current?.focus(), 0);
  }, [swipes, next, quick, total]);

  // 키보드 ←/→(입력 칸·수정 키 조합은 건드리지 않음)
  useEffect(() => {
    if (!started || done) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
      )
        return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        fly("yes");
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        fly("no");
      } else if (e.key === "Backspace" || e.key === "ArrowUp") {
        e.preventDefault();
        back();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started, done, fly, back]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (busy.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      dx: 0,
      horizontal: null,
    };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    // 처음 움직인 방향으로 판단: 세로면 화면 스크롤에 맡긴다
    if (d.horizontal === null && Math.hypot(dx, dy) > 6) {
      d.horizontal = Math.abs(dx) > Math.abs(dy);
      if (d.horizontal)
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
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
    const limit = Math.min(
      THRESHOLD,
      (cardRef.current?.offsetWidth ?? 300) * 0.3,
    );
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
    const id = decodeURIComponent(
      location.hash.match(/^#ending=([a-z0-9-]+)$/)?.[1] ?? "",
    );
    if (id && samples[id]) queueMicrotask(() => openEnding(id));
  }, [shortcuts, samples, openEnding]);

  // 끝까지 넘기면 결말 제목으로 초점
  useEffect(() => {
    if (done && !fromList)
      document.getElementById("quick-ending-title")?.focus();
  }, [done, fromList]);

  function reset(toList: boolean) {
    setStarted(false);
    setSwipes([]);
    setLastStory(null);
    setAnnounce("");
    setFromList(false);
    setListOpen(toList);
    if (location.hash)
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
    if (toList)
      window.setTimeout(
        () => document.getElementById("ending-list")?.scrollIntoView(),
        0,
      );
  }

  function start() {
    setFromList(false);
    setStarted(true);
    setSwipes([]);
    setLastStory(null);
    try {
      if (nick) localStorage.setItem(QUICK_NICKNAME_KEY, nick);
      else localStorage.removeItem(QUICK_NICKNAME_KEY);
    } catch {}
    const first = walk(quick, []).next!;
    setAnnounce(`${first.stageName} 1/${total}: ${first.card.text}`);
    window.setTimeout(() => textRef.current?.focus(), 0);
  }

  // 닉네임은 이 브라우저(localStorage)에만: 마운트 뒤에 읽는다
  useEffect(() => {
    try {
      const v = cleanQuickNickname(localStorage.getItem(QUICK_NICKNAME_KEY));
      if (v) queueMicrotask(() => setNickInput(v));
    } catch {}
  }, []);

  const result = useMemo(
    () => (done ? quickResult(quick, schools, people, swipes) : null),
    [done, quick, schools, people, swipes],
  );

  return (
    <div>
      <QuickDefs />
      {started && <h1 className="sr-only">1단계 테스트</h1>}
      <div aria-live="polite" className="sr-only">
        {announce}
      </div>

      {/* 1인칭 장면: 시작 전엔 낮게, 넘기는 동안은 크게(표지판·이야기·캐릭터·카드가 장면 위에), 결말에선 노을 앞에 선 캐릭터 */}
      <div
        className={`relative -mx-4 overflow-hidden border-y border-line bg-bg select-none sm:mx-0 sm:rounded-2xl sm:border ${
          !started ? "h-52" : next ? "h-[34rem]" : "h-56"
        }`}
      >
        <DepthScene
          stageOf={stageOf}
          steps={swipes.length}
          walkDelay={POSE_MS}
        />
        {/* 카드가 멈춰 있는 동안만 장면을 종이색으로 덮는다(걸을 땐 걷힘) */}
        <div
          aria-hidden
          className="quick-dim absolute inset-0 bg-bg"
          data-on={started && !!next && rest}
        />
        <RoadCharacter
          state={walker}
          look={look}
          pose={walker.marks.at(-1)?.pose}
          steps={swipes.length}
          className={`absolute bottom-0 left-1/2 -translate-x-1/2 ${started && next ? "h-[11.5rem]" : "h-40"}`}
        />
        {started && next && (
          <>
            {/* 매달린 표지판 */}
            <div className="absolute top-0 left-1/2 flex -translate-x-1/2 flex-col items-center">
              <div aria-hidden className="flex w-28 justify-between px-3">
                <span className="h-3 w-px bg-muted" />
                <span className="h-3 w-px bg-muted" />
              </div>
              <p className="rounded-md border border-muted bg-surface px-3 py-1 text-sm whitespace-nowrap text-muted shadow-sm">
                <strong className="font-semibold text-ink">
                  {next.stageName}
                </strong>{" "}
                · {swipes.length + 1} / {total}
              </p>
              <p className="mt-0.5 text-xs text-muted" data-nickname>
                {who}의 인생
              </p>
            </div>
            <button
              type="button"
              className="btn-quiet absolute top-1 left-1 text-sm disabled:opacity-40"
              onClick={back}
              disabled={!swipes.length}
              aria-keyshortcuts="Backspace ArrowUp"
              aria-label="이전 카드로 돌아가기"
            >
              <span className="btn-quiet-face">
                <span aria-hidden>←</span> 이전 카드
              </span>
            </button>
            {/* 바로 앞 선택의 이야기(두 줄 높이 고정) */}
            <p className="absolute inset-x-6 top-[5rem] line-clamp-2 min-h-[3em] text-center text-[0.9rem] leading-snug text-muted">
              <span className="rounded bg-bg box-decoration-clone px-1.5 py-0.5">
                {lastStory
                  ? withName(lastStory, nick)
                  : "아직 아무것도 없어요."}
              </span>
            </p>
            <div
              ref={cardRef}
              key={next.card.id}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerEnd}
              onPointerCancel={onPointerEnd}
              className="absolute inset-x-[10%] top-[calc(50%-70px)] flex h-[140px] cursor-grab touch-pan-y flex-col rounded-2xl border border-line bg-surface px-4 py-3 shadow-md active:cursor-grabbing"
              data-card={next.card.id}
            >
              <span
                ref={hintNo}
                aria-hidden
                className="absolute top-2 right-3 rotate-6 rounded-md border-2 border-accent px-2 py-0.5 text-sm font-bold text-accent opacity-0"
              >
                아니다
              </span>
              <span
                ref={hintYes}
                aria-hidden
                className="absolute top-2 left-3 -rotate-6 rounded-md border-2 border-accent px-2 py-0.5 text-sm font-bold text-accent opacity-0"
              >
                나다
              </span>
              <p
                ref={textRef}
                tabIndex={-1}
                className="my-auto text-[17px] font-bold leading-snug tracking-tight outline-none! [word-break:keep-all]"
              >
                {next.card.text}
              </p>
              {!swipes.length && (
                <p className="text-center text-xs text-muted">
                  ← 아니다 · 나다 →
                </p>
              )}
            </div>
          </>
        )}
      </div>

      {!started && (
        <div className="mt-6">
          <p className="text-sm text-muted">
            카드 {total}장 · 약 2분 <span className="text-draft">· 초안</span>
          </p>
          <h1 className="mt-2 text-[1.75rem] font-bold leading-snug tracking-tight sm:text-3xl">
            1단계 테스트
          </h1>
          <p className="mt-2 leading-relaxed">{quick.intro}</p>
          <div className="mt-5">
            <label htmlFor="quick-nickname" className="text-sm font-semibold">
              닉네임 <span className="font-normal text-muted">(선택)</span>
            </label>
            <input
              id="quick-nickname"
              type="text"
              value={nickInput}
              onChange={(e) =>
                setNickInput(
                  Array.from(e.target.value)
                    .slice(0, QUICK_NICKNAME_MAX)
                    .join(""),
                )
              }
              maxLength={QUICK_NICKNAME_MAX}
              placeholder="당신"
              autoComplete="off"
              className="mt-1 block w-full max-w-xs rounded-lg border border-line bg-surface px-3 py-2"
            />
          </div>
          <button type="button" className="btn-primary mt-6" onClick={start}>
            출발하기
          </button>
          {shortcuts && (
            <div className="mt-8 border-t border-dashed border-line pt-4">
              <button
                type="button"
                className="btn-quiet"
                aria-expanded={listOpen}
                aria-controls="ending-list-wrap"
                onClick={() => setListOpen(!listOpen)}
              >
                <span className="btn-quiet-face">
                  엔딩 바로가기(개발용)
                  <span className="btn-quiet-mark" aria-hidden>
                    {listOpen ? "▲" : "▼"}
                  </span>
                </span>
              </button>
              <div id="ending-list-wrap" hidden={!listOpen}>
                {listOpen && (
                  <EndingList
                    quick={quick}
                    schools={schools}
                    odds={odds}
                    samples={samples}
                    onOpen={openEnding}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {started && next && (
        <div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              className="btn-secondary w-full"
              onClick={() => fly("no")}
            >
              <span aria-hidden>←&nbsp;</span>아니다
            </button>
            <button
              type="button"
              className="btn-secondary w-full"
              onClick={() => fly("yes")}
            >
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
          nickname={nick}
          belongings={built.origins.map((o) => ({
            name: o.name,
            stageName: walker.marks[o.mark].stageName,
            story: walker.marks[o.mark].story,
          }))}
          onRestart={() => reset(false)}
          onBackToList={fromList ? () => reset(true) : undefined}
        />
      )}
    </div>
  );
}
