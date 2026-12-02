import Link from "next/link";
import { getContent, publishedCards } from "@/lib/content/data";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

export default function Home() {
  const content = getContent();
  const cards = publishedCards(content);

  return (
    <div className="space-y-12">
      <section>
        <p className="text-sm font-semibold text-accent">{SITE_NAME}</p>
        <h1 className="mt-1 text-3xl font-semibold leading-tight [text-wrap:balance]">{SITE_TAGLINE}</h1>
        <p className="mt-3 max-w-prose leading-relaxed text-muted">
          일, 관계, 불안에 대한 질문 하나를 두고 철학자들이 어디서 갈리는지 나란히 봅니다. 모든 카드에는 근거가 된 책과
          원문 위치가 붙어 있습니다.
        </p>
        <p className="mt-5">
          <Link
            href="/test/"
            className="inline-block rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-surface"
          >
            사유 성향 테스트 · {content.test.questions.length}문항
          </Link>
        </p>
      </section>

      {content.topics.map((topic) => (
        <section key={topic.id} aria-labelledby={`topic-${topic.id}`}>
          <h2 id={`topic-${topic.id}`} className="text-sm font-semibold tracking-wide text-muted">
            <Link href={`/topics/${topic.id}/`} className="hover:text-ink">
              {topic.name}
            </Link>
          </h2>
          <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-surface">
            {topic.questions.map((q) => {
              const n = cards.filter((c) => c.question === q.id).length;
              return (
                <li key={q.id}>
                  <Link href={`/q/${q.id}/`} className="flex items-baseline justify-between gap-4 px-5 py-4 hover:bg-accent-soft">
                    <span className="leading-snug">{q.title}</span>
                    <span className="shrink-0 text-xs text-muted tabular-nums">
                      {n > 0 ? `카드 ${n}장` : "준비 중"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
