import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { WhyButton } from "@/components/explain/WhyButton";
import type { Philosopher, Thinker } from "@/lib/content/schema";

/**
 * 철학자 페이지의 '남긴 생각' + 주장 펼쳐보기(사용자 결정 2026-12-02).
 * 생각마다 "왜 그렇게 봤나?" → 근거 → 원문 한 문장(있을 때) → 반론·한계. 한 번에 하나만 펼친다(ExplainProvider).
 */
export function ClaimList({
  ideas,
  thinker,
}: {
  ideas: Philosopher["ideas"];
  thinker: Thinker;
}) {
  return (
    <ul className="space-y-4">
      {ideas.map((idea, i) => {
        const claim = thinker.claims[i];
        const panel = `claim-${thinker.id}-${i}`;
        return (
          <li key={idea.text} className="flex gap-2 leading-relaxed">
            <span aria-hidden className="text-accent">
              “
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{idea.text}</p>
              <p className="text-xs text-muted">{idea.source}</p>
              <WhyButton panelId={panel} kind="claim">
                왜 그렇게 봤나?
              </WhyButton>
              <ExplainPanel id={panel}>
                <p>{claim.why}</p>
                {claim.quote && (
                  <figure className="mt-3 border-t border-accent/30 pt-3">
                    <blockquote>
                      <p>&ldquo;{claim.quote.ko}&rdquo;</p>
                      <p
                        lang={claim.quote.lang}
                        className="mt-1 text-xs text-muted"
                      >
                        {claim.quote.original}
                      </p>
                    </blockquote>
                    <figcaption className="mt-1 text-xs text-muted">
                      {claim.quote.location} · 원어에서 직접 옮김
                    </figcaption>
                  </figure>
                )}
                <p className="mt-3 text-xs">
                  <span className="font-semibold">반론·한계</span>{" "}
                  {claim.limits}
                </p>
              </ExplainPanel>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
