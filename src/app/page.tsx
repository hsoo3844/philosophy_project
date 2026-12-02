import Link from "next/link";
import { Avatar } from "@/components/avatar/Avatar";
import { getContent, philosopherById, publishedCards } from "@/lib/content/data";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

export default function Home() {
  const content = getContent();
  const cards = publishedCards(content);
  const people = philosopherById(content);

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
          {/* 질문 하나 = 카드 한 장(3:4 직사각형). 열기 전에 누가 답하는지, 몇 갈래로 갈리는지 보인다. */}
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {topic.questions.map((q, i) => {
              const n = cards.filter((c) => c.question === q.id).length;
              const whoP = q.axes.flatMap((a) => a.philosophers).map((pid) => people.get(pid)!);
              const who = whoP.map((p) => p.name);
              return (
                <li key={q.id}>
                  <Link
                    href={`/q/${q.id}/`}
                    className="flex aspect-[3/4] flex-col justify-between rounded-2xl border border-line bg-surface p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-accent hover:shadow-md"
                  >
                    <div>
                      <span className="text-xs font-semibold text-accent">질문 {i + 1}</span>
                      <p className="mt-2 line-clamp-4 font-semibold leading-snug [text-wrap:pretty]">{q.title}</p>
                      <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-muted sm:text-sm">{q.divide}</p>
                    </div>
                    <div className="text-xs leading-relaxed text-muted">
                      <div className="mb-1.5 flex -space-x-2" aria-hidden>
                        {whoP.slice(0, 5).map((p) => (
                          <span key={p.id} className="rounded-full ring-2 ring-surface">
                            <Avatar spec={p.avatar} name={p.name} size={26} />
                          </span>
                        ))}
                      </div>
                      <p className="line-clamp-2">{who.join(" · ")}</p>
                      <p className="mt-1 tabular-nums">
                        관점 {q.axes.length}갈래 · {n > 0 ? `카드 ${n}장` : "준비 중"}
                      </p>
                    </div>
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
