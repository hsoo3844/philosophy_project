import Link from "next/link";
import { MYTH_VERDICTS } from "@/lib/content/myth-labels";
import type { Myth } from "@/lib/content/myths";

export type MythLink = { href: string; label: string; note: string };

/** 판정 칩: 인용 수준 라벨처럼 회색(근거지만 누를 수 없는 표지라 파랑을 쓰지 않는다, docs/design.md 2장). */
export function VerdictChip({ verdict, short = false }: { verdict: Myth["verdict"]; short?: boolean }) {
  const v = MYTH_VERDICTS[verdict];
  return (
    <span className="whitespace-nowrap rounded-full border border-line px-2 py-0.5 text-xs text-muted">
      {v.text}
      {!short && <span className="sr-only">: {v.meaning}</span>}
    </span>
  );
}

/**
 * 가짜 명언 한 항목: 떠도는 문장 → 판정 → 실제 원문(원어·확인한 자료는 접힘) → 실제 뜻 → 함께 보기.
 * 팝업(MythBrowser)과 단독 페이지(/myths/<id>/)가 같이 쓴다. 상태가 없어 서버에서 그대로 그린다.
 */
export function MythDetail({
  myth,
  who,
  links,
  as: Heading = "h1",
}: {
  myth: Myth;
  /** 이 문장이 도는 철학자 이름. */
  who: string;
  /** 함께 볼 곳(공개 카드·철학자 페이지). */
  links: MythLink[];
  as?: "h1" | "h2";
}) {
  const sub = Heading === "h1" ? "h2" : "h3";
  const Sub = sub;
  const titleId = `myth-${myth.id}-title`;
  return (
    <article aria-labelledby={titleId}>
      <p className="text-sm text-muted">{who}의 말로 도는 문장</p>
      <Heading id={titleId} className="mt-1 text-2xl font-bold leading-snug [text-wrap:balance]">
        &ldquo;{myth.claim}&rdquo;
      </Heading>

      <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span className="sr-only">판정:</span>
        <VerdictChip verdict={myth.verdict} />
        {myth.speaker && <span className="text-muted">실제로 쓴 사람: {myth.speaker}</span>}
      </p>
      <p className="mt-2 leading-relaxed">{myth.summary}</p>

      <section aria-labelledby={`${titleId}-quote`} className="mt-7">
        <Sub id={`${titleId}-quote`} className="text-sm font-semibold text-muted">
          실제 원문
        </Sub>
        <figure className="mt-2 rounded-2xl border border-line bg-surface p-4 shadow-sm">
          <blockquote className="leading-relaxed">&ldquo;{myth.quote.ko}&rdquo;</blockquote>
          <figcaption className="mt-2 text-xs leading-relaxed text-muted">{myth.quote.where} · 원어에서 옮김</figcaption>
          {/* 원어와 확인한 자료는 접어 둔다(근거는 한 번에 하나, 자바스크립트 없이도 열림) */}
          <details className="group mt-2">
            <summary className="inline-flex min-h-6 cursor-pointer list-none items-center gap-1 text-xs text-accent underline decoration-dotted underline-offset-4 hover:decoration-solid [&::-webkit-details-marker]:hidden">
              원어 · 확인한 자료
              <span aria-hidden className="text-[0.7em] group-open:hidden">
                ▼
              </span>
              <span aria-hidden className="hidden text-[0.7em] group-open:inline">
                ▲
              </span>
            </summary>
            <div className="mt-2 rounded-lg border-l-2 border-accent bg-accent-soft px-3 py-2 text-sm leading-relaxed">
              <p lang={myth.quote.lang} className="break-words">
                {myth.quote.text}
              </p>
              <ul className="mt-3 space-y-1.5">
                {myth.sources.map((s) => (
                  <li key={s.url}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener"
                      className="inline-flex min-h-6 items-center break-all text-accent underline underline-offset-4"
                    >
                      {s.label}
                      <span className="sr-only"> (새 탭에서 열림)</span>
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted">
                <time dateTime={myth.checkedAt}>{myth.checkedAt.replaceAll("-", ".")}</time>에 직접 열어 확인
              </p>
            </div>
          </details>
        </figure>
      </section>

      <section aria-labelledby={`${titleId}-meaning`} className="mt-7">
        <Sub id={`${titleId}-meaning`} className="text-sm font-semibold text-muted">
          실제 뜻
        </Sub>
        <p className="mt-2 leading-relaxed">{myth.meaning}</p>
      </section>

      {links.length > 0 && (
        <section aria-labelledby={`${titleId}-links`} className="mt-7">
          <Sub id={`${titleId}-links`} className="text-sm font-semibold text-muted">
            함께 보기
          </Sub>
          <ul className="mt-2 divide-y divide-line rounded-2xl border border-line bg-surface shadow-sm">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="flex min-h-12 flex-col justify-center px-4 py-2.5 hover:bg-accent-soft">
                  <span className="font-semibold">{l.label}</span>
                  <span className="text-xs text-muted">{l.note}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
