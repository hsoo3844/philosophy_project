"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ActiveTimer, pageKind, scrollBucket, watchVisibility, type PageKind, type ScrollBucket } from "@/lib/analytics/timing";
import { logTiming } from "@/lib/timing/client";

/**
 * 한 화면의 활성 체류 시간(page_time, 12/9). 탭이 보이는 동안만 세고, 화면을 떠날 때 한 번 보낸다:
 * 다른 화면으로 이동(언마운트) 또는 탭 닫기·문서 이동(pagehide). 뒤로 가기 캐시로 돌아오면(pageshow persisted) 새로 센다.
 * scroll: 결과 화면만, 가장 깊이 내려간 구간(25% 단위). 스크롤 처리는 passive + 프레임당 한 번.
 * disabled: 랜덤 결과처럼 기록하지 않는 화면(언마운트 때는 표시 요소가 이미 사라져 logTiming이 못 거른다).
 * 보내는 곳은 우리 D1(/api/timing, src/lib/timing/client.ts). GA4로는 보내지 않는다.
 */
export function TrackPageTime({ page, scroll = false, disabled = false }: { page: PageKind; scroll?: boolean; disabled?: boolean }) {
  const off = useRef(disabled);
  useEffect(() => {
    off.current = disabled;
  }, [disabled]);

  useEffect(() => {
    let timer = new ActiveTimer();
    let sent = false;
    let depth: ScrollBucket = 0;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const b = scrollBucket(window.scrollY, window.innerHeight, document.documentElement.scrollHeight);
      if (b > depth) depth = b;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const flush = () => {
      if (sent) return;
      sent = true;
      if (off.current) return;
      if (scroll) measure();
      logTiming({ e: "page_time", t: page, ms: timer.elapsed(), ...(scroll ? { scroll: depth } : {}) }, { now: true });
    };
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      timer = new ActiveTimer();
      sent = false;
    };
    const unwatch = watchVisibility(() => [timer]);
    window.addEventListener("pagehide", flush);
    window.addEventListener("pageshow", onShow);
    if (scroll) {
      measure();
      window.addEventListener("scroll", onScroll, { passive: true });
    }
    return () => {
      flush();
      unwatch();
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("pageshow", onShow);
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [page, scroll]);

  return null;
}

/** 레이아웃에 하나: 지금 경로의 페이지 종류로 잰다(결과 화면은 ResultView가 따로). 경로가 바뀌면 앞 화면을 보내고 새로 센다. */
export function PageTimeByPath() {
  const path = usePathname() ?? "/";
  const kind = pageKind(path);
  return kind ? <TrackPageTime key={path} page={kind} /> : null;
}
