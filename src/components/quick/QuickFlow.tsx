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
import { actionLines, actionText, type QuickTest } from "@/lib/quick/schema";
import { EndingList } from "./EndingList";
import { QuickEndingView, type PersonInfo } from "./QuickEnding";
import { DepthScene } from "./DepthScene";
import { ScenePreview } from "./ScenePreview";
import {
  CARD_AFTER_MS,
  POSE_MS,
  STORY_HOLD_MS,
  QuickDefs,
  RoadCharacter,
  STILL_MS,
  TURN_MS,
} from "./RoadCharacter";
import { buildLook } from "@/lib/quick/look";
import { TrackPageTime } from "@/components/PageTime";
import { ActiveTimer, watchVisibility } from "@/lib/analytics/timing";
import { logTiming, newRun } from "@/lib/timing/client";

type Props = {
  quick: QuickTest;
  schools: { id: string; persona: string }[];
  people: PersonInfo[];
  /** 결말마다 닿는 비율(무작위 기준, 빌드 때 모든 길을 셈). */
  odds: Record<string, number>;
  /** 결말마다 실제로 닿는 길 하나(개발용 바로가기). */
  samples: Record<string, Swipe[]>;
  /** 개발용 결말 바로가기를 보일지(SHOW_ENDING_SHORTCUTS). */
  shortcuts: boolean;
};

/**
 * 완주 기록에 닿은 결말 id를 함께 남길지(test_complete t = "quick:<결말 id>", 끄면 "quick"만).
 * 개인정보 처리방침 '머문 시간 기록'이 "고른 답·닉네임·결과…는 보내지도 저장하지도 않습니다"라서 방침 문구를 고치기 전까지 끈다(12/16, 사용자 결정 대기).
 */
const QUICK_ENDING_TIMING: boolean = false;

/** 이만큼(px) 또는 카드 폭의 30% 넘게 끌면 넘어간다. */
const THRESHOLD = 90;
/** 결과 되살리기(이 탭에만, 아래 설명): 답·마지막 이야기, 링크로 떠날 때의 스크롤 자리. */
const QUICK_RESULT_KEY = "quick-result:v1";
const QUICK_SCROLL_KEY = "quick-result-scroll:v1";
/** 결말을 본 그 history 항목에만 남기는 표시. 뒤로·앞으로 돌아온 항목에만 있고, 새로 들어온 항목(홈·탭·버튼·주소 입력)엔 없다. */
const QUICK_BACK_MARK = "quickResult";

/** 지금 history 항목에 결말 표시를 붙이거나 뗀다(Next의 내부 상태는 그대로 둔다). */
function markEntry(on: boolean) {
  try {
    const state = { ...(history.state ?? {}) } as Record<string, unknown>;
    if (on) state[QUICK_BACK_MARK] = 1;
    else delete state[QUICK_BACK_MARK];
    history.replaceState(state, "");
  } catch {}
}

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * 1단계 테스트(스와이프 카드, 12/8 초안): 시작 → 카드 한 장씩(양쪽에 행동 문장, 12/9 사용자 결정: 오른쪽 = 나서는 쪽 / 왼쪽 = 머무는 쪽) → 결말.
 * 넘기는 방법 셋: 끌기(포인터: 터치·마우스) · 아래 버튼 · 키보드 ←/→. 넘길 때마다 1인칭 장면(DepthScene)이 화면 안쪽으로 한 걸음 나아간다.
 * 답은 이 화면 상태와, 결과에 닿으면 이 탭의 sessionStorage에만 있다(서버로 보내지 않음, 초안).
 * 시간 기록(12/16, D1 /api/timing, docs/analytics.md): 카드별 고민 시간(question_time, 카드 id·순번·ms)·완주(test_complete, "quick"·ms, 결말 id는 QUICK_ENDING_TIMING)·
 * 결말 화면 시간(page_time quick_result). 고른 쪽(오른쪽/왼쪽)·닉네임은 담지 않는다. GA4 이벤트는 없음(하루 합계 '테스트 완주'에 섞지 않음).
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
  // 몸짓 컷 중(다음 카드는 숨김). 화면을 누르거나 넘기면 남은 연출을 건너뛴다(skip이 바뀜)
  const [cut, setCut] = useState(false);
  // 이야기 줄 자리: 답 뒤(컷·걷기)엔 카드가 들어올 자리(이 걸음 수일 때), 컷 없이 카드가 바로 뜨는 첫 카드·'이전 카드'는 위쪽 원래 자리
  const [storyMid, setStoryMid] = useState(-1);
  const [skip, setSkip] = useState(0);
  const cutRef = useRef(false);
  const cutTimer = useRef(0);
  // 시간 기록: run = 이번 회차 무작위 값('출발하기'에서, 결말에 닿거나 처음부터 다시 하면 새로), 회차 전체·지금 카드 타이머(탭이 보일 때만)
  const run = useRef<string | null>(null);
  const testTimer = useRef<ActiveTimer | null>(null);
  const cardTimer = useRef<{ id: string; pos: number; timer: ActiveTimer; revisit: boolean; ms?: number } | null>(null);
  const passed = useRef(new Set<string>());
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
  const sceneRef = useRef<HTMLDivElement>(null);
  const hintYes = useRef<HTMLSpanElement>(null);
  const hintNo = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const busy = useRef(false);
  const drag = useRef<{
    id: number;
    x: number;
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

  const endCut = useCallback(() => {
    window.clearTimeout(cutTimer.current);
    cutRef.current = false;
    setCut(false);
  }, []);

  /** 몸짓 컷·걷기 건너뛰기: 남은 연출 없이 걸음 끝 자리로 가서 다음 카드를 보인다. */
  const skipCut = useCallback(() => {
    if (!cutRef.current) return;
    endCut();
    setSkip((n) => n + 1);
  }, [endCut]);

  const commit = useCallback(
    (sw: Swipe) => {
      if (!next) return;
      const story = next.card[sw].story;
      const after = [...swipes, sw];
      const following = walk(quick, after).next;
      // 카드 고민 시간(카드가 보인 때부터 고를 때까지). 모아 두었다가 결말·탭 숨김·떠날 때 묶어 보냄
      const c = cardTimer.current;
      cardTimer.current = null;
      if (c && c.id === next.card.id && run.current) {
        passed.current.add(c.id);
        logTiming(
          { e: "question_time", t: c.id, ms: c.ms ?? c.timer.elapsed(), pos: c.pos, changes: 0, revisit: c.revisit },
          { run: run.current },
        );
      }
      // 마지막 카드: 회차 전체 시간(+ 켜 두면 닿은 결말 id). 다음 '출발하기'는 새 회차
      if (!following && run.current) {
        const t = QUICK_ENDING_TIMING
          ? `quick:${quickResult(quick, schools, people, after).ending.id}`
          : "quick";
        logTiming(
          { e: "test_complete", t, ms: testTimer.current?.elapsed() ?? 0 },
          { run: run.current, now: true },
        );
        run.current = null;
        testTimer.current = null;
        passed.current = new Set();
      }
      // 장면 컷 동안 다음 카드(마지막이면 결말)를 숨긴다. 마지막 카드도 넘기는 화면 그대로(큰 칸)에서 보여 준 뒤 결말로
      // 12/10 사용자 "걸어가는 중엔 카드 팝업 시키지 말고 다 걸어간 다음에": 다음 카드는 컷 + 걷기가 끝난 뒤(CARD_AFTER_MS).
      // 그때까지 '컷 중'이라 누르면 걸음 끝 자리로 건너뛰고 카드. 마지막 카드도 걷기가 끝난 뒤 결말(12/11 사용자 "마지막 선택지 뒤 걷는 중에 밑에 결과가 나와 몰입이 끊김"):
      // 걷는 동안 결말은 DOM에 없고, 끝나기 0.4초 전부터 플레이 화면이 흐려지며 사라진 뒤 결말이 맨 위부터 나타남(건너뛰면 바로)
      cutRef.current = true;
      setCut(true);
      window.clearTimeout(cutTimer.current);
      cutTimer.current = window.setTimeout(
        endCut,
        reducedMotion() ? STILL_MS : CARD_AFTER_MS,
      );
      setSwipes(after);
      setStoryMid(after.length);
      setLastStory(story);
      setAnnounce(
        following
          ? `${actionText(next.card[sw].action)}. ${story} 다음 카드, ${following.stageName} ${after.length + 1}/${total}: ${following.card.text}`
          : `${actionText(next.card[sw].action)}. ${story} 마지막 카드였어요. 결말을 보여 드려요.`,
      );
      busy.current = false;
    },
    [next, swipes, quick, schools, people, total, endCut],
  );

  /** 카드를 그 방향으로 날려 보낸 뒤 다음 카드로. 동작 줄이기면 바로. */
  const fly = useCallback(
    (sw: Swipe) => {
      // 컷 중 넘기기·버튼·키: 보지 못한 카드에 답하지 않게, 남은 연출만 건너뛰고 카드를 보인다
      if (cutRef.current) return skipCut();
      if (busy.current || !next) return;
      busy.current = true;
      // 고민 시간은 고른 순간까지(날아가는 0.24초는 빼고)
      if (cardTimer.current) cardTimer.current.ms ??= cardTimer.current.timer.elapsed();
      setRest(false);
      if (reducedMotion() || !cardRef.current) {
        commit(sw);
        return;
      }
      const w = cardRef.current.offsetWidth + 160;
      setOffset(sw === "yes" ? w : -w, "quick-fly");
      window.setTimeout(() => commit(sw), 240);
    },
    [next, commit, skipCut],
  );

  // 새 카드: 몸짓 컷이 끝나면(또는 건너뛰면) 가운데로 들어오고, 다 들어오면(CSS 지연) 장면을 흐리게
  useEffect(() => {
    if (!started || !next || cut) return;
    setOffset(0, reducedMotion() ? "" : "quick-card-in");
    queueMicrotask(() => setRest(true));
  }, [started, next, cut]);

  /*
   * 이야기 줄 사라짐(12/10 사용자 "카드가 나타나고 1초 정도 있다가 스르르" → 걷기를 2배(1.4초)로 늘린 뒤 "카드 나올 때 사라지게"):
   * 답 뒤엔 컷·걷기 동안(약 3.3초) 보이고, 카드가 들어오기 시작할 때 0.7초 페이드(카드 들어오는 동작과 함께). 동작 줄이기면 바로 숨김.
   * 컷 없이 카드가 바로 뜨는 경우(첫 카드 '아직 아무것도 없어요.'·'이전 카드'로 돌아옴)는 읽을 틈이 없으므로 STORY_HOLD_MS(1초) 뒤 사라짐.
   * 자리(12/11 사용자 "카드 위치 중간에서 보이면 좋을 듯, 시선이 많이 안 움직이게"): 답 뒤엔 카드가 들어올 자리의 세로·가로 가운데(12/11 "카드 높이의 중간까지 조금 더 낮춰", 가리던 장면 컷은 장면 쪽에서 내림) → 카드가 같은 자리에서
   * 작게 → 커지며 덮고 이야기는 0.7초에 걸쳐 사라짐(크로스페이드). 첫 카드·'이전 카드'는 카드가 이미 그 자리라 위쪽 원래 자리에서 1초.
   * 화면에서만 사라지고(opacity) DOM·낭독 순서엔 남는다: 답 직후 aria-live가 이미 이야기를 읽고, 다시 듣고 싶으면 그대로 찾을 수 있게.
   */
  const storyKey = `${swipes.length}${cut ? "c" : ""}`;
  const [storyGone, setStoryGone] = useState("");
  const mid = started && storyMid === swipes.length;
  useEffect(() => {
    if (!started || !next || cut) return;
    const t = window.setTimeout(
      () => setStoryGone(storyKey),
      mid ? 0 : STORY_HOLD_MS,
    );
    return () => window.clearTimeout(t);
  }, [started, next, cut, storyKey, mid]);

  useEffect(() => () => window.clearTimeout(cutTimer.current), []);

  // 카드가 보이기 시작하면(컷·걷기가 끝나 카드가 들어올 때) 그 카드 타이머를 새로 건다. '이전 카드'로 돌아온 카드는 revisit
  const cardId = started && next && !cut ? next.card.id : null;
  const cardPos = swipes.length + 1;
  useEffect(() => {
    if (!cardId || !run.current) return;
    cardTimer.current = { id: cardId, pos: cardPos, timer: new ActiveTimer(), revisit: passed.current.has(cardId) };
  }, [cardId, cardPos]);
  useEffect(() => watchVisibility(() => [testTimer.current, cardTimer.current?.timer]), []);

  /** 이전 카드로: 마지막 답을 빼면 점수·플래그·이야기·장면(뒤로 한 걸음)·캐릭터가 모두 그 앞 상태로 돌아간다. */
  const back = useCallback(() => {
    if (busy.current || !next) return;
    if (!swipes.length) {
      // 1번 카드에서 뒤로: 테스트 준비 화면(닉네임)으로
      endCut();
      setStarted(false);
      setRest(false);
      setAnnounce("테스트 준비 화면으로 돌아왔어요.");
      window.setTimeout(
        () => document.getElementById("quick-nickname")?.focus(),
        0,
      );
      return;
    }
    const before = swipes.slice(0, -1);
    const { steps, next: card } = walk(quick, before);
    const last = steps.at(-1);
    endCut();
    setRest(false);
    setSwipes(before);
    setLastStory(last ? last.card[before[steps.length - 1]].story : null);
    setAnnounce(
      `이전 카드로 돌아왔어요. ${card!.stageName} ${before.length + 1}/${total}: ${card!.card.text}`,
    );
    if (!before.length) window.setTimeout(() => textRef.current?.focus(), 0);
  }, [swipes, next, quick, total, endCut]);

  // 브라우저·안드로이드 뒤로가기: 플레이 중엔 기록 한 칸을 깔아 두고, 뒤로가기마다 이전 카드(1번 카드면 준비 화면)로
  const playing = started && (!!next || cut);
  const backRef = useRef(back);
  useEffect(() => {
    backRef.current = back;
  }, [back]);
  const firstRef = useRef(true);
  useEffect(() => {
    firstRef.current = !swipes.length;
  }, [swipes.length]);
  useEffect(() => {
    if (!playing) return;
    if (!history.state?.quickPlay)
      history.pushState({ ...history.state, quickPlay: true }, "");
    const onPop = () => {
      const first = firstRef.current;
      backRef.current();
      if (!first) history.pushState({ ...history.state, quickPlay: true }, "");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [playing]);
  // 개발용 장면 컷 미리보기(?scene=q1-yes): 탭 숨김에도 쓰므로 여기서 선언
  const [scene, setScene] = useState<string | null>(null);
  // 플레이 중·장면 미리보기엔 모바일 아래 고정 탭을 숨긴다(버튼과 겹치지 않게, globals.css data-quick-play)
  useEffect(() => {
    const el = document.documentElement;
    if (playing || scene) el.dataset.quickPlay = "";
    else delete el.dataset.quickPlay;
    return () => {
      delete el.dataset.quickPlay;
    };
  }, [playing, scene]);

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

  /**
   * 끌기는 카드가 아니라 장면 칸 전체에서 받는다(사용자 12/10 모바일 "끌면 화면이 올라갔다 내려갔다 함, 터치 영역 넓히고 화면 드래그 막기").
   * 넘기는 동안 장면 칸은 touch-action: none이라 그 안의 손가락 움직임은 페이지 스크롤·바운스가 되지 않고, 카드는 가로로만 움직인다.
   * 장면 칸 밖(답 버튼·이전 카드 줄)은 그대로 스크롤된다. 컷 중 누르기는 전처럼 연출만 건너뛰고 답으로 치지 않는다.
   */
  const onPointerDown = (e: React.PointerEvent) => {
    if (cutRef.current) return skipCut();
    if (!next || busy.current || (e.pointerType === "mouse" && e.button !== 0))
      return;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      dx: 0,
      horizontal: null,
    };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    // 장면 칸은 스크롤이 없으니 방향을 가려 받지 않는다: 손가락의 가로 성분만 카드에(세로·비스듬히 흔들려도 카드는 가로로만)
    if (d.horizontal === null && Math.abs(dx) > 6) d.horizontal = true;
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

  const restored = useRef(false);
  // 끝까지 넘기면 결말 제목으로 초점(되살린 결과는 초점 대신 떠날 때의 스크롤 자리로)
  useEffect(() => {
    if (done && !cut && !fromList && !restored.current) {
      // 결말은 맨 위부터(걷는 동안 아래로 스크롤했어도)
      document
        .getElementById("quick-ending-title")
        ?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [done, cut, fromList]);

  /*
   * 결과 되살리기(사용자 12/10 "결과 페이지에서 철학자 버튼 누르고 뒤로 가면 테스트 처음 화면으로 돌아감 → 결과 화면 유지"):
   * 결과에 닿으면 답(오른쪽·왼쪽 15개)·마지막 이야기를 이 탭의 sessionStorage에만 두고, 결과 안 링크를 누를 때 스크롤 자리도 둔다.
   * 뒤로 와서 이 화면이 다시 열리면 같은 결과·캐릭터·스크롤로. 주소(#)에 넣지 않는 이유: 공유할 결과가 아니고(초안) 답이 주소에 드러나지 않게.
   * 되살리는 건 결말을 봤던 history 항목(뒤로·앞으로·새로고침)일 때만: 그 항목 history.state에 표시를 붙여 둔다(12/16 사용자 "테스트 완료 후 홈 -> 다시 테스트 누르면 이전 결과가 유지됨").
   * 홈·탭·버튼·주소 입력으로 새로 들어오면 새 항목이라 표시가 없어 준비 화면부터. 탭을 닫거나 새 탭도 시작 화면, '처음부터 다시 걷기'·'출발하기'는 지운다. 서버로 보내지 않는다.
   */
  useEffect(() => {
    if (!done || cut) return;
    try {
      sessionStorage.setItem(
        QUICK_RESULT_KEY,
        JSON.stringify({ swipes, story: lastStory, fromList }),
      );
    } catch {}
    markEntry(true);
    const onClick = (e: MouseEvent) => {
      if (!(e.target as Element | null)?.closest?.("a[href]")) return;
      try {
        sessionStorage.setItem(
          QUICK_SCROLL_KEY,
          String(Math.round(window.scrollY)),
        );
      } catch {}
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [done, cut, swipes, lastStory, fromList]);
  useEffect(() => {
    if (/^#ending=/.test(location.hash) || new URLSearchParams(location.search).has("scene"))
      return;
    // 새 진입(홈·탭·버튼·주소 입력)은 늘 준비 화면부터(사용자 12/16). 결말을 봤던 항목으로 뒤로·앞으로·새로고침해 온 때만 되살린다.
    if ((history.state as Record<string, unknown> | null)?.[QUICK_BACK_MARK] !== 1) return;
    let saved: {
      swipes?: unknown;
      story?: unknown;
      fromList?: unknown;
    } | null = null;
    try {
      saved = JSON.parse(sessionStorage.getItem(QUICK_RESULT_KEY) ?? "null");
    } catch {}
    const sw = saved?.swipes;
    if (
      !Array.isArray(sw) ||
      !sw.every((x) => x === "yes" || x === "no") ||
      walk(quick, sw as Swipe[]).next ||
      walk(quick, sw as Swipe[]).steps.length !== sw.length
    )
      return;
    let y = 0;
    try {
      y = Number(sessionStorage.getItem(QUICK_SCROLL_KEY)) || 0;
    } catch {}
    restored.current = true;
    queueMicrotask(() => {
      setSwipes(sw as Swipe[]);
      setLastStory(typeof saved?.story === "string" ? saved.story : null);
      setFromList(saved?.fromList === true);
      setStarted(true);
      // 한꺼번에 15걸음 건너온 것이라 마지막 장면 컷·걷기는 바로 끝낸다
      setSkip((n) => n + 1);
      window.setTimeout(() => window.scrollTo(0, y), 0);
    });
  }, [quick]);
  const forgetResult = () => {
    restored.current = false;
    markEntry(false);
    try {
      sessionStorage.removeItem(QUICK_RESULT_KEY);
      sessionStorage.removeItem(QUICK_SCROLL_KEY);
    } catch {}
  };

  function reset(toList: boolean) {
    forgetResult();
    run.current = null;
    testTimer.current = null;
    cardTimer.current = null;
    passed.current = new Set();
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
    forgetResult();
    // 1번 카드에서 준비 화면으로 돌아갔다 다시 출발하면 같은 회차(자세한 테스트와 같음)
    run.current ??= newRun();
    testTimer.current ??= new ActiveTimer();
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
    window.setTimeout(() => {
      // 넘기는 화면(장면 + 답 버튼 + 뒤로)이 한 화면에 들어오게 장면 칸을 맨 위로(375×667에서 머리글을 밀어 올림)
      sceneRef.current?.scrollIntoView({ block: "start" });
      textRef.current?.focus({ preventScroll: true });
    }, 0);
  }

  // 닉네임은 이 브라우저(localStorage)에만: 마운트 뒤에 읽는다
  useEffect(() => {
    try {
      const v = cleanQuickNickname(localStorage.getItem(QUICK_NICKNAME_KEY));
      if (v) queueMicrotask(() => setNickInput(v));
    } catch {}
  }, []);

  // 개발용 장면 컷 미리보기(?scene=q1-right 또는 q1-yes, 바로가기 켤 때만)
  useEffect(() => {
    if (!shortcuts) return;
    const v = new URLSearchParams(location.search).get("scene");
    // -right/-left(12/9 좌우 이름)도 받는다: 오른쪽 = yes, 왼쪽 = no
    const m = v?.match(/^(q\d+[ab]?)-(yes|no|right|left)$/);
    if (m) {
      const sw = m[2] === "right" ? "yes" : m[2] === "left" ? "no" : m[2];
      queueMicrotask(() => setScene(`${m[1]}-${sw}`));
    }
  }, [shortcuts]);

  const result = useMemo(
    () => (done ? quickResult(quick, schools, people, swipes) : null),
    [done, quick, schools, people, swipes],
  );

  if (scene)
    return (
      <div>
        <QuickDefs />
        <h1 className="sr-only">장면 컷 미리보기(개발용)</h1>
        <ScenePreview quick={quick} schools={schools} scene={scene} />
      </div>
    );

  return (
    <div>
      <QuickDefs />
      {started && <h1 className="sr-only">이지선다 테스트</h1>}
      <div aria-live="polite" className="sr-only">
        {announce}
      </div>

      {/* 1인칭 장면: 시작 전엔 낮게, 넘기는 동안은 크게(표지판·이야기·캐릭터·카드가 장면 위에).
          결말에선 그리지 않는다(12/11 결말 맨 위 '살아온 삶' 그림이 대신. 예전엔 노을 앞 캐릭터 칸 → CSS로 숨기면 빈 줄이 남아서 아예 빼기) */}
      {!(done && !cut) && (
        <div
          ref={sceneRef}
          style={
            result && cut && !reducedMotion()
              ? {
                  animation: `quick-leave 0.4s ease-in ${CARD_AFTER_MS - 400}ms forwards`,
                }
              : undefined
          }
          className={`relative -mx-4 overflow-hidden border-y border-line bg-bg select-none sm:mx-0 sm:rounded-2xl sm:border ${
            !started ? "h-52" : next || cut ? "h-[32rem]" : "h-56"
          }${started && (next || cut) ? " quick-drag-area" : ""}`}
          data-drag-area={started && !!next ? "" : undefined}
          onPointerDown={started && (next || cut) ? onPointerDown : undefined}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        >
          <DepthScene
            stageOf={stageOf}
            steps={swipes.length}
            walkDelay={POSE_MS - TURN_MS}
            skip={skip}
          />
          {/* 카드가 멈춰 있는 동안만 장면을 종이색으로 덮는다(걸을 땐 걷힘) */}
          <div
            aria-hidden
            className="quick-dim absolute inset-0 bg-bg"
            data-on={started && !!next && rest && !cut}
          />
          <RoadCharacter
            state={walker}
            look={look}
            pose={walker.marks.at(-1)?.pose}
            steps={swipes.length}
            skip={skip}
            tall={started && !!(next || cut)}
            className={`absolute bottom-0 left-1/2 -translate-x-1/2 ${started && (next || cut) ? "h-[11.5rem]" : "h-40"}`}
          />
          {started && (next || cut) && (
            <>
              {/* 바로 앞 선택의 이야기. 12/9 사용자 "글씨가 작아 안 보임" → 17px·본문색, 12/10 "글씨 좀 키우고 글자 배경색, 잘 안 보인다" →
                  19px(긴 문장은 세 줄)·줄마다 띠. 12/10 "배경이 너무 대비돼, 주변이랑 비슷한 톤으로 구분되게만" → 진한 띠·종이색 글자 대신
                  선 색(--line, 종이보다 살짝 어둡게/다크는 살짝 밝게) 띠에 본문색 글자(글자 대비 라이트 12.9:1, 다크 9.7:1). 답 뒤엔 카드 자리 가운데에 보이다 카드가 들어오기 시작할 때 사라짐(첫 카드·이전 카드는 위쪽에서 1초 뒤) */}
              <p
                data-story
                data-gone={storyGone === storyKey ? "" : undefined}
                data-mid={mid ? "" : undefined}
                className={`quick-story absolute inset-x-3 line-clamp-3 text-center ${mid ? "top-[calc(8.75rem+70px)] -translate-y-1/2" : "top-[4.5rem] min-h-[2.6em]"} text-[19px] leading-[1.45] font-semibold text-ink [word-break:keep-all]`}
              >
                <span
                  data-story-text
                  className="rounded-md bg-line box-decoration-clone px-2 py-[0.2em]"
                >
                  {lastStory
                    ? withName(lastStory, nick)
                    : "아직 아무것도 없어요."}
                </span>
              </p>
            </>
          )}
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
              <div
                ref={cardRef}
                key={next.card.id}
                className={`absolute inset-x-[10%] top-[8.75rem] flex h-[140px] cursor-grab flex-col rounded-2xl border border-line bg-surface px-4 py-3 shadow-md active:cursor-grabbing${cut ? " invisible" : ""}`}
                data-card={next.card.id}
              >
                {/* 끌기 힌트: 끄는 쪽의 행동 문장이 도장처럼 떠오름(오른쪽으로 끌면 오른쪽 행동이 왼쪽 위에) */}
                <span
                  ref={hintNo}
                  aria-hidden
                  className="absolute top-2 right-2 max-w-[70%] rotate-3 rounded-md border-2 border-accent bg-surface px-2 py-0.5 text-sm leading-snug font-bold text-accent opacity-0 [word-break:keep-all]"
                >
                  {actionText(next.card.no.action)}
                </span>
                <span
                  ref={hintYes}
                  aria-hidden
                  className="absolute top-2 left-2 max-w-[70%] -rotate-3 rounded-md border-2 border-accent bg-surface px-2 py-0.5 text-sm leading-snug font-bold text-accent opacity-0 [word-break:keep-all]"
                >
                  {actionText(next.card.yes.action)}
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
                    ← 끌거나 아래에서 고르기 →
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {!started && (
        <div className="mt-6">
          <p className="text-sm text-muted">
            카드 {total}장 · 약 2분 <span className="text-draft">· 초안</span>
          </p>
          <h1 className="mt-2 text-[1.75rem] font-bold leading-snug tracking-tight sm:text-3xl">
            이지선다 테스트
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
          {/* 답 버튼 = 그쪽 행동 문장(12/9 사용자 결정, 길면 두 줄). 이름(접근성)도 행동 문장.
              12/11 사용자 "선택지도 전환 진행 중에 안 보이고 카드랑 같이 나타나게, 미리 스포되는 느낌": 컷·걷기 동안엔 자리·높이는 둔 채
              투명 + inert(누르기·포커스·낭독 제외), 카드가 들어올 때 함께 페이드인(건너뛰면 바로). 컷 중 건너뛰기는 장면 누르기·키로 */}
          <div
            className="quick-answers mt-3 grid grid-cols-2 gap-2"
            data-hidden={cut ? "" : undefined}
            inert={cut}
            aria-hidden={cut || undefined}
          >
            {(["no", "yes"] as const).map((sw) => (
              <button
                key={sw}
                type="button"
                data-side={sw}
                aria-label={actionText(next.card[sw].action)}
                className="btn-secondary min-h-14 w-full gap-1 px-2 py-1.5 text-[15px] leading-snug"
                onClick={() => fly(sw)}
              >
                {sw === "no" && (
                  <span aria-hidden className="shrink-0 text-muted">
                    ←
                  </span>
                )}
                {/* 줄은 콘텐츠가 정한 자리(' / ')에서만 나눈다(12/9 '말을 / 건다' 신고): 조각마다 한 줄 */}
                <span className="[word-break:keep-all]">
                  {actionLines(next.card[sw].action).map((l, i) => (
                    <span key={i} className="block">
                      {l}
                    </span>
                  ))}
                </span>
                {sw === "yes" && (
                  <span aria-hidden className="shrink-0 text-muted">
                    →
                  </span>
                )}
              </button>
            ))}
          </div>
          {/* 뒤로: 답 버튼 바로 아래 가운데(사용자 12/8 "잘 안 보임"). 1번 카드면 준비 화면으로 */}
          <div className="flex justify-center">
            <button
              type="button"
              className="btn-quiet min-h-11 px-4 text-sm"
              onClick={back}
              aria-keyshortcuts="Backspace ArrowUp"
              aria-label={
                swipes.length
                  ? "이전 카드로 돌아가기"
                  : "처음 화면(테스트 준비)으로 돌아가기"
              }
            >
              <span className="btn-quiet-face">
                <span aria-hidden>←</span>{" "}
                {swipes.length ? "이전 카드" : "처음으로"}
              </span>
            </button>
          </div>
        </div>
      )}

      {result && !cut && (
        // 결말은 헤더 바로 아래 '살아온 삶' 그림부터(12/11 사용자 "빈 줄 없애고 정리"): 모바일은 본문 위 여백(main py-6)을 상쇄,
        // 그림 위 테두리가 헤더 아래 선과 맞닿는다. 넓은 화면은 그림이 둥근 상자라 여백 그대로
        <div className="quick-fade-in -mt-6 sm:mt-0">
          {/* 결말 화면 시간·스크롤 구간(보이지 않음). 개발용 결말 바로가기로 연 것은 재지 않음 */}
          <TrackPageTime page="quick_result" scroll disabled={fromList} />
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
        </div>
      )}
    </div>
  );
}
