import { QuoteTypeLabel } from "@/components/explain/QuoteTypeLabel";
import type { Card, Philosopher } from "@/lib/content/schema";

/** 카드 표면: 후킹 문장, 철학자, 태그, 인용 수준 라벨만. 상세 내용은 M4에서 펼친다. */
export function CardSurface({ card, philosopher }: { card: Card; philosopher: Philosopher }) {
  return (
    <article id={card.id} className="scroll-mt-6 rounded-xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center gap-2">
        <QuoteTypeLabel type={card.quoteType} />
        {card.status !== "approved" && (
          <span className="rounded-full bg-draft-soft px-2 py-0.5 text-xs text-draft">초안 · 검수 전</span>
        )}
      </div>
      <h3 className="mt-3 text-lg font-semibold leading-snug [text-wrap:balance]">{card.hook}</h3>
      <p className="mt-3 text-sm">
        {philosopher.name} <span className="text-muted">· {philosopher.years}</span>
      </p>
      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="키워드">
        {card.tags.map((tag) => (
          <li key={tag} className="rounded bg-accent-soft px-1.5 py-0.5 text-xs text-accent">
            #{tag}
          </li>
        ))}
      </ul>
    </article>
  );
}
