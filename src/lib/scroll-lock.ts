"use client";

import { useEffect } from "react";

/**
 * 화면 전체 팝업(<dialog>)이 열린 동안 뒤 페이지(html) 스크롤을 막는다.
 * 잠금을 effect로 걸어 두어, 닫을 때뿐 아니라 팝업이 통째로 내려갈 때(팝업 안 링크로 다른 페이지로 옮겨 갈 때)도 반드시 풀린다.
 * 사용자 12/7 신고 "카드 -> 철학자 들어가면 밑으로 스크롤이 안돼": 홈 질문 팝업이 클릭 핸들러에서 직접 잠그고
 * 닫기에서만 풀어, 팝업 안 이름 링크(next/link)로 옮겨 가면 html의 overflow: hidden이 철학자 페이지까지 남았다.
 * 여러 팝업이 겹쳐도 마지막 것이 닫힐 때 풀리도록 개수를 센다.
 */
let locks = 0;

export function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const html = document.documentElement;
    locks += 1;
    html.style.overflow = "hidden";
    return () => {
      locks = Math.max(0, locks - 1);
      if (locks === 0) html.style.overflow = "";
    };
  }, [locked]);
}
