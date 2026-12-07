"use client";

import Link from "next/link";
import { useContext, useState, useSyncExternalStore } from "react";
import { RestoredOpenCards } from "@/components/modal/restored";
import { Avatar } from "@/components/avatar/Avatar";
import { QuoteTypeLabel } from "@/components/explain/QuoteTypeLabel";
import { track } from "@/lib/analytics/events";
import { cardIdFromHash } from "@/lib/explain/state";
import type { CardCorrection } from "@/lib/content/corrections";
import type { ConceptView } from "@/lib/concepts/marks";
import type { Axis, Card, Philosopher } from "@/lib/content/schema";

/** 카드에 필요한 철학자 정보만(홈 팝업이 질문별 JSON으로 받을 때 크기를 줄인다). */
export type PersonRef = Pick<Philosopher, "id" | "name" | "years"> & Partial<Pick<Philosopher, "school">>;
import { CardDetail } from "./CardDetail";
import { EmpathyButtons, empathyEnabled } from "./EmpathyButtons";

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

/**
 * 카드 표면(후킹 문장·철학자·태그·인용 수준)과, 같은 자리에서 펼치는 상세.
 * `#카드id` 링크로 들어오면 그 카드가 펼쳐진 채로 보인다.
 * 카드 상세는 여러 장을 동시에 펼칠 수 있다(나란히 비교). "왜?" 설명만 하나씩 열린다.
 */
export function CardSurface({
  card,
  philosopher,
  axis,
  corrections,
  concepts,
}: {
  card: Card;
  philosopher: PersonRef;
  axis: Axis;
  corrections?: CardCorrection[];
  concepts?: ConceptView[];
}) {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => "");
  const [toggled, setToggled] = useState<boolean | null>(null);
  // 팝업 안 링크로 갔다가 뒤로 와 다시 연 팝업이면 그때 펼쳐 두었던 카드도 펼친 채로(RouteDialog, 12/7)
  const restored = useContext(RestoredOpenCards);
  const open = toggled ?? (cardIdFromHash(hash) === card.id || !!restored?.has(card.id));
  const toggle = () => {
    if (!open) track("card_open", { card: card.id });
    setToggled(!open);
  };
  // 아래쪽 '접기': 접으면 카드 머리가 화면 위로 사라질 수 있어 카드 위끝으로 데려간다
  const foldFromBottom = (e: React.MouseEvent<HTMLButtonElement>) => {
    setToggled(false);
    const article = e.currentTarget.closest("article");
    requestAnimationFrame(() => {
      if (article && article.getBoundingClientRect().top < 0) article.scrollIntoView({ block: "start" });
      document.getElementById(`${card.id}-toggle`)?.focus({ preventScroll: true });
    });
  };
  const detailId = `${card.id}-detail`;
  // 카드 머리(라벨·굵은 한 줄·초상·이름 줄)를 눌러도 펼치고 접는다(사용자 12/7). 마우스·터치용 보조 동작이라
  // 키보드·스크린리더 컨트롤은 '자세히' 버튼 하나 그대로(article에 role·tabindex를 주지 않아 중첩 인터랙티브가 없다).
  // 펼친 본문 안은 읽기·글자 선택·개념어·원문 펼치기·공감 자리라 눌러도 접지 않는다(접기는 머리 또는 '접기' 버튼).
  const onCardClick = (e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as Element;
    // 카드 안의 링크·버튼 등은 그 동작만(카드를 감싼 질문 팝업 <dialog> 같은 바깥 요소는 보지 않는다)
    const control = target.closest("a, button, input, select, textarea, summary, label, dialog, [role='button']");
    if (control && e.currentTarget.contains(control)) return;
    const detail = document.getElementById(detailId);
    // 본문 안, 그리고 펼쳤을 때 본문 아래 여백(카드 안쪽 여백)도 본문 쪽으로 본다
    if (detail && (detail.contains(target) || (open && e.clientY >= detail.getBoundingClientRect().top))) return;
    if ((window.getSelection()?.toString() ?? "") !== "") return; // 글자 드래그 선택 중
    toggle();
  };

  return (
    <article
      id={card.id}
      data-school={philosopher.school}
      onClick={onCardClick}
      className="scroll-mt-6 cursor-pointer rounded-2xl border border-line bg-surface p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-2">
        <QuoteTypeLabel type={card.quoteType} />
        {card.status !== "approved" && (
          <span className="rounded-full bg-draft-soft px-2 py-0.5 text-xs text-draft">초안 · 검수 전</span>
        )}
      </div>
      <h3 className="mt-3 text-lg font-bold leading-snug tracking-tight [text-wrap:balance]">{card.hook}</h3>
      <p className="mt-3 flex items-center gap-2 text-sm">
        {/* 초상과 이름을 링크 하나로(사용자 12/7: 사진을 눌러도 철학자 페이지로). 초상은 alt=""라 링크 이름은 철학자 이름 그대로 */}
        <Link
          href={`/philosophers/${philosopher.id}/`}
          className="-my-3 inline-flex items-center gap-2 py-3 hover:text-accent"
        >
          <Avatar id={philosopher.id} name={philosopher.name} size={28} />
          <span className="underline decoration-line underline-offset-4">{philosopher.name}</span>
        </Link>
        <span className="text-muted">· {philosopher.years}</span>
      </p>
      {/* 해시태그(card.tags)는 표면에 보이지 않음(12/4 사용자 결정: 누를 수 없는 장식이라 덜어냄). 데이터는 유지 */}

      {/* 자세히: 전폭 회색 버튼 대신 텍스트 링크 모양(디자인 리뷰 12/3), 누르는 높이는 44px */}
      <button
        type="button"
        id={`${card.id}-toggle`}
        aria-expanded={open}
        aria-controls={detailId}
        onClick={toggle}
        className="btn-quiet mt-2 -mb-2"
      >
        <span className="btn-quiet-face">
          {open ? "접기" : "자세히"}
          <span className="sr-only">: {philosopher.name} 카드</span>
          <span aria-hidden className="btn-quiet-mark text-[0.625rem]">
            {open ? "▲" : "▼"}
          </span>
        </span>
      </button>

      <div id={detailId} hidden={!open} className="mt-4 cursor-auto border-t border-line pt-5">
        <CardDetail card={card} axis={axis} corrections={corrections} concepts={concepts} />
        {/* 근거 끝(공감 버튼 위)에서도 접을 수 있게 */}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={detailId}
          onClick={foldFromBottom}
          className="btn-quiet mt-3"
        >
          <span className="btn-quiet-face">
            접기<span className="sr-only">: {philosopher.name} 카드</span>
            <span aria-hidden className="btn-quiet-mark text-[0.625rem]">
              ▲
            </span>
          </span>
        </button>
        {open && empathyEnabled && card.status === "approved" && <EmpathyButtons card={card.id} />}
      </div>
    </article>
  );
}
