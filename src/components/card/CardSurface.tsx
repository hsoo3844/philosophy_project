"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Avatar } from "@/components/avatar/Avatar";
import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { QuoteTypeLabel, quoteTypeMeaning } from "@/components/explain/QuoteTypeLabel";
import { WhyButton } from "@/components/explain/WhyButton";
import { track } from "@/lib/analytics/events";
import { cardIdFromHash } from "@/lib/explain/state";
import type { CardCorrection } from "@/lib/content/corrections";
import type { Axis, Card, Philosopher } from "@/lib/content/schema";

/** 카드에 필요한 철학자 정보만(홈 팝업이 질문별 JSON으로 받을 때 크기를 줄인다). */
export type PersonRef = Pick<Philosopher, "id" | "name" | "years"> & Partial<Pick<Philosopher, "school">>;
import { CardDetail } from "./CardDetail";
import { EmpathyButtons, empathyEnabled } from "./EmpathyButtons";

const QUOTE_TYPE_WHY: Record<Card["quoteType"], string> = {
  direct: "위 문장은 원문을 그대로 옮긴 것입니다. 원문과 위치는 '자세히'에 있습니다.",
  paraphrase: "위 문장은 원문을 짧게 풀어 쓴 것입니다. 실제 원문은 '자세히'에서 비교해 볼 수 있습니다.",
  interpretation: "위 문장은 철학자가 직접 한 말이 아니라, 생각을 요약한 문장입니다. 근거가 된 원문은 '자세히'에 있습니다.",
};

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
}: {
  card: Card;
  philosopher: PersonRef;
  axis: Axis;
  corrections?: CardCorrection[];
}) {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => "");
  const [toggled, setToggled] = useState<boolean | null>(null);
  const open = toggled ?? cardIdFromHash(hash) === card.id;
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
  const quotePanel = `${card.id}-quote`;

  return (
    <article id={card.id} data-school={philosopher.school} className="scroll-mt-6 rounded-2xl border border-line bg-surface p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <QuoteTypeLabel type={card.quoteType} />
        {card.status !== "approved" && (
          <span className="rounded-full bg-draft-soft px-2 py-0.5 text-xs text-draft">초안 · 검수 전</span>
        )}
      </div>
      <h3 className="mt-3 text-lg font-bold leading-snug tracking-tight [text-wrap:balance]">{card.hook}</h3>
      <div className="mt-1">
        <WhyButton panelId={quotePanel} kind="quote_type" card={card.id}>
          이 문장은 누구의 말인가?
        </WhyButton>
        <ExplainPanel id={quotePanel}>
          <strong className="font-semibold">{quoteTypeMeaning(card.quoteType)}.</strong> {QUOTE_TYPE_WHY[card.quoteType]}
        </ExplainPanel>
      </div>
      <p className="mt-3 flex items-center gap-2 text-sm">
        <Avatar id={philosopher.id} name={philosopher.name} size={28} />
        <Link href={`/philosophers/${philosopher.id}/`} className="-my-3 inline-block py-3 underline decoration-line underline-offset-4 hover:text-accent">
          {philosopher.name}
        </Link>{" "}
        <span className="text-muted">· {philosopher.years}</span>
      </p>
      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="키워드">
        {card.tags.map((tag) => (
          <li key={tag} className="rounded border border-line px-1.5 py-0.5 text-xs text-muted">
            #{tag}
          </li>
        ))}
      </ul>

      {/* 자세히: 전폭 회색 버튼 대신 텍스트 링크 모양(디자인 리뷰 12/3), 누르는 높이는 44px */}
      <button
        type="button"
        id={`${card.id}-toggle`}
        aria-expanded={open}
        aria-controls={detailId}
        onClick={toggle}
        className="mt-2 -mb-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent underline-offset-4 hover:underline"
      >
        {open ? "접기" : "자세히"}
        <span className="sr-only">: {philosopher.name} 카드</span>
        <span aria-hidden className="text-[0.7em]">
          {open ? "▲" : "▼"}
        </span>
      </button>

      <div id={detailId} hidden={!open} className="mt-4 border-t border-line pt-5">
        <CardDetail card={card} axis={axis} corrections={corrections} />
        {/* 근거 끝(공감 버튼 위)에서도 접을 수 있게 */}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={detailId}
          onClick={foldFromBottom}
          className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent underline-offset-4 hover:underline"
        >
          접기<span className="sr-only">: {philosopher.name} 카드</span>
          <span aria-hidden className="text-[0.7em]">
            ▲
          </span>
        </button>
        {open && empathyEnabled && card.status === "approved" && <EmpathyButtons card={card.id} />}
      </div>
    </article>
  );
}
