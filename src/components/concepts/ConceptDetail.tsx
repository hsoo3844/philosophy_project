import Link from "next/link";
import type { ConceptEntry } from "@/lib/concepts/entry";
import { langName } from "@/lib/lang";

/**
 * 개념 사전 한 항목: 낱말·원어 → 정의 한 줄 → 예시 한 줄 → 누구의 말·출처·검수일 → 이 말이 나오는 카드.
 * 팝업(ConceptBrowser)과 단독 페이지(/concepts/<id>/)가 같이 쓴다. 상태가 없어 서버에서 그대로 그린다.
 * 근거(출처·검수일·카드)는 접지 않는다: 짧고, 풀이가 어디서 왔는지가 이 화면의 설명이라서(사용자 12/7 "Explainability가 중요").
 */
export function ConceptDetail({ entry: c, as: Heading = "h1" }: { entry: ConceptEntry; as?: "h1" | "h2" }) {
  const Sub = Heading === "h1" ? "h2" : "h3";
  const titleId = `concept-${c.id}-title`;
  return (
    <article aria-labelledby={titleId}>
      <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <Link href={`/philosophers/${c.philosopher}/`} className="inline-flex min-h-6 items-center underline underline-offset-4 hover:text-ink">
          {c.who}
        </Link>
        의 개념
        {c.draft && <span className="rounded-full bg-draft-soft px-2 py-0.5 text-xs text-draft">초안 · 검수 전</span>}
      </p>
      <Heading id={titleId} className="mt-1 text-2xl font-bold leading-snug tracking-tight">
        {c.term}
      </Heading>
      <p className="mt-0.5 text-sm text-muted">
        <span lang={c.original.lang}>{c.original.text}</span> · {langName(c.original.lang)}
      </p>

      <p className="mt-4 leading-relaxed">{c.definition}</p>
      <p className="mt-2 text-sm leading-relaxed">
        <span className="font-semibold">예)</span> {c.example}
      </p>
      <p className="mt-3 text-xs leading-relaxed text-muted">
        출처: {c.source}
        {c.reviewedAt && <> · 검수 {c.reviewedAt}</>}
        {c.note && (
          <>
            <br />
            {c.note}
          </>
        )}
      </p>

      <section aria-labelledby={`${titleId}-cards`} className="mt-6 border-t border-line pt-3">
        <Sub id={`${titleId}-cards`} className="text-xs font-semibold text-muted">
          이 말이 나오는 카드
        </Sub>
        <ul className="mt-1">
          {c.cards.map((r) => (
            <li key={r.id} className="py-1">
              <Link href={r.href} className="inline-flex min-h-11 items-center text-sm text-accent underline underline-offset-4">
                {r.hook}
              </Link>
              <span className="block text-xs text-muted">
                {r.name} · {r.question}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
