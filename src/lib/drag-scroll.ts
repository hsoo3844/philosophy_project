"use client";

import { useEffect, type RefObject } from "react";

/** 이만큼(px) 넘게 끌면 드래그로 보고, 손을 뗄 때의 클릭(카드 팝업)을 취소한다. */
const THRESHOLD = 5;
/** 놓을 때 속도(px/ms)에 곱해 조금 더 나아간 자리에서 가장 가까운 스냅 지점을 고른다(관성은 이 정도만). */
const FLING_MS = 120;

/**
 * 가로 스크롤 목록을 데스크톱 마우스로 누르고 끌어 넘기게 한다(사용자 12/16 "생각 스타일 7가지 드래그 스크롤 기능 넣어주셈").
 * - 마우스(pointerType === "mouse")만 다룬다. 터치·펜은 브라우저 기본 스크롤 그대로.
 * - 끄는 동안 `data-dragging`을 달고(커서 grabbing은 쓰는 쪽 CSS), 글자 선택·그림 끌기는 막는다, CSS 스냅은 잠시 끈다.
 *   놓으면 살짝 나아간 자리에서 가까운 스냅 지점으로 옮긴 뒤 스냅을 되돌린다(동작 줄이기면 바로 이동).
 * - THRESHOLD를 넘겨 끈 뒤에 오는 클릭은 목록에서 가로채 버린다(카드 팝업이 열리지 않게). 그냥 클릭은 그대로.
 * - 키보드·화면 읽기 동작은 건드리지 않는다.
 */
export function useDragScroll(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let id: number | null = null;
    let startX = 0;
    let startLeft = 0;
    let dragging = false;
    let suppressClick = false;
    let lastX = 0;
    let lastT = 0;
    let velocity = 0; // px/ms, 손가락(마우스) 방향
    let restoreTimer = 0;

    const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const restoreSnap = () => {
      window.clearTimeout(restoreTimer);
      el.removeEventListener("scrollend", restoreSnap);
      el.style.scrollSnapType = "";
    };

    /** 스냅 지점(각 칸 왼쪽 - scroll-padding, 끝)에서 target에 가장 가까운 곳. */
    const nearestSnap = (target: number) => {
      const max = el.scrollWidth - el.clientWidth;
      const pad = parseFloat(getComputedStyle(el).scrollPaddingLeft) || 0;
      const base = el.getBoundingClientRect().left - el.scrollLeft;
      const points = [...el.children].map((c) => c.getBoundingClientRect().left - base - pad);
      points.push(max);
      let best = 0;
      for (const p of points) {
        const v = Math.min(max, Math.max(0, p));
        if (Math.abs(v - target) < Math.abs(best - target)) best = v;
      }
      return best;
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      if (el.scrollWidth <= el.clientWidth) return;
      restoreSnap();
      id = e.pointerId;
      startX = lastX = e.clientX;
      lastT = e.timeStamp;
      startLeft = el.scrollLeft;
      velocity = 0;
      dragging = false;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - startX;
      if (!dragging) {
        if (Math.abs(dx) <= THRESHOLD) return;
        dragging = true;
        el.setPointerCapture(e.pointerId);
        el.dataset.dragging = "";
        el.style.scrollSnapType = "none";
        window.getSelection()?.removeAllRanges();
      }
      const dt = e.timeStamp - lastT;
      if (dt > 0) velocity = 0.8 * ((e.clientX - lastX) / dt) + 0.2 * velocity;
      lastX = e.clientX;
      lastT = e.timeStamp;
      el.scrollLeft = startLeft - dx;
    };

    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = null;
      if (!dragging) return;
      dragging = false;
      delete el.dataset.dragging;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      // 이 뒤에 오는 클릭 하나만 버린다. 클릭이 안 오면(목록 밖에서 놓음) 다음 차례에 풀린다
      suppressClick = true;
      window.setTimeout(() => (suppressClick = false), 0);
      // 손을 멈췄다 놓으면 관성 없음
      const v = e.timeStamp - lastT > 80 ? 0 : velocity;
      const left = nearestSnap(el.scrollLeft - v * FLING_MS);
      if (reduced() || Math.abs(left - el.scrollLeft) < 1) {
        el.scrollLeft = left;
        restoreSnap();
        return;
      }
      el.addEventListener("scrollend", restoreSnap);
      restoreTimer = window.setTimeout(restoreSnap, 600); // scrollend가 없는 브라우저
      el.scrollTo({ left, behavior: "smooth" });
    };

    const onClick = (e: MouseEvent) => {
      if (!suppressClick) return;
      suppressClick = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const onDragStart = (e: DragEvent) => e.preventDefault(); // 아바타 그림 끌기 막기
    const onSelectStart = (e: Event) => {
      if (id !== null) e.preventDefault(); // 마우스로 누른 채 끌 때 글자 선택 막기
    };

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("click", onClick, true);
    el.addEventListener("dragstart", onDragStart);
    el.addEventListener("selectstart", onSelectStart);
    return () => {
      restoreSnap();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("click", onClick, true);
      el.removeEventListener("dragstart", onDragStart);
      el.removeEventListener("selectstart", onSelectStart);
    };
  }, [ref]);
}
