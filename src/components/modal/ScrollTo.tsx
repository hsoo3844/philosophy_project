"use client";

import { useEffect } from "react";

/** 내용을 받아 그린 뒤 팝업 안에서 그 요소(펼친 카드·'오늘 해 볼 것')로 스크롤한다. 맨 위 띠에 가리지 않게 띠 높이만큼 덜 내려간다. */
export function ScrollTo({ dialog, id }: { dialog: React.RefObject<HTMLDialogElement | null>; id: string }) {
  useEffect(() => {
    const box = dialog.current;
    if (!box) return;
    const go = () => {
      const el = box.querySelector(`[id="${CSS.escape(id)}"]`);
      if (!el) return false;
      const band = box.firstElementChild?.getBoundingClientRect().height ?? 0;
      box.scrollBy({ top: el.getBoundingClientRect().top - box.getBoundingClientRect().top - band - 8 });
      return true;
    };
    if (go()) return;
    const mo = new MutationObserver(() => go() && mo.disconnect());
    mo.observe(box, { childList: true, subtree: true });
    const stop = window.setTimeout(() => mo.disconnect(), 10_000);
    return () => {
      mo.disconnect();
      window.clearTimeout(stop);
    };
  }, [dialog, id]);
  return null;
}
