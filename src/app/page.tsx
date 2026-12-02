import Link from "next/link";
import { Avatar } from "@/components/avatar/Avatar";
import { ExplainProvider } from "@/components/explain/ExplainContext";
import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { WhyButton } from "@/components/explain/WhyButton";
import { getContent, philosopherById, publishedCards } from "@/lib/content/data";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

/**
 * 홈. 설명 가능성 기준(docs/design.md): 카드를 열기 전에도 '어디서 갈리는지, 누가 어느 편인지'가 보이고,
 * 숫자(카드 수)와 테스트 결과가 어떻게 나오는지 그 자리에서 알 수 있게 한다.
 */
export default function Home() {
  const content = getContent();
  const cards = publishedCards(content);
  const people = philosopherById(content);
  const published = new Set(cards.map((c) => c.id));
  const nq = content.test.questions.length;

  return (
    <ExplainProvider>
      <div className="space-y-12">
        <section>
          <p className="text-sm font-semibold text-accent">{SITE_NAME}</p>
          <h1 className="mt-1 text-3xl font-semibold leading-tight [text-wrap:balance]">{SITE_TAGLINE}</h1>
          <p className="mt-3 max-w-prose leading-relaxed text-muted">
            일, 관계, 불안에 대한 질문 하나를 두고 철학자들이 어디서 갈리는지 나란히 봅니다.
          </p>

          {/* 읽는 법: 모달·튜토리얼 대신 늘 보이는 세 단계 */}
          <ol aria-label="읽는 법" className="mt-5 grid gap-2 text-sm sm:grid-cols-3">
            {[
              ["질문 하나", "일상에서 한 번쯤 해 본 질문"],
              ["어디서 갈리나", "생각이 갈라지는 지점과 갈래마다 선 철학자"],
              ["철학자 카드", "한 문장 요약, 직접 인용·의역·해석 표시, 원문 위치"],
            ].map(([title, desc], i) => (
              <li key={title} className="flex gap-2 rounded-lg border border-line bg-surface px-3 py-2">
                <span aria-hidden className="font-semibold tabular-nums text-accent">
                  {i + 1}
                </span>
                <span>
                  <span className="font-semibold">{title}</span>
                  <span className="block text-xs leading-relaxed text-muted">{desc}</span>
                </span>
              </li>
            ))}
          </ol>

          <div className="mt-6">
            <Link
              href="/test/"
              className="inline-block rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-surface"
            >
              나와 닮은 철학자 찾기 · {nq}문항
            </Link>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              답 {nq}개로 철학자 {content.philosophers.length}명 가운데 가장 닮은 사람을 찾고, 어떤 답 때문인지 함께
              보여 줘요.{" "}
              <WhyButton panelId="home-method" kind="method">
                어떻게 계산하나?
              </WhyButton>
            </p>
            <ExplainPanel id="home-method">
              선택지마다 사상 계열(스토아·에피쿠로스·실존 등 {content.schools.length}개) 점수가 정해져 있습니다. 고른 답의
              점수를 계열별로 더해 내 비율을 만들고, 철학자마다 매긴 성향(계열별 100점)과 모양이 가장 비슷한 사람을
              고릅니다. 누구나 고르기 쉬운 평균적인 답의 몫은 조금 덜어 내고 견줍니다. 결과 화면에는 점수를 준 내 답이 그대로
              나오고, 답은 서버에 저장하지 않습니다.
            </ExplainPanel>
          </div>
        </section>

        <p className="text-xs text-muted">
          대주제와 질문은 편집한 순서대로 놓았습니다. 인기순이 아니고, 어느 관점이 더 옳다는 뜻도 아닙니다.
        </p>

        {content.topics.map((topic) => (
          <section key={topic.id} aria-labelledby={`topic-${topic.id}`}>
            <h2 id={`topic-${topic.id}`} className="text-sm font-semibold tracking-wide text-muted">
              <Link href={`/topics/${topic.id}/`} className="hover:text-ink">
                {topic.name}
              </Link>
            </h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-3">
              {topic.questions.map((q, i) => {
                const total = q.axes.reduce((n, a) => n + a.philosophers.length, 0);
                const open = q.axes.reduce(
                  (n, a) => n + a.philosophers.filter((pid) => published.has(`${q.id}-${pid}`)).length,
                  0,
                );
                return (
                  <li key={q.id}>
                    <Link
                      href={`/q/${q.id}/`}
                      className="flex h-full min-h-72 flex-col rounded-2xl border border-line bg-surface p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-accent hover:shadow-md"
                    >
                      <span className="text-xs font-semibold text-accent">질문 {i + 1}</span>
                      <p className="mt-2 font-semibold leading-snug [text-wrap:pretty]">{q.title}</p>
                      {/* 관점 축 문장: 항상 보인다 */}
                      <p className="mt-2 text-xs leading-relaxed text-muted sm:text-sm">{q.divide}</p>

                      {/* 갈림길: 갈래마다 관점 이름과 그 편 철학자 */}
                      <ul aria-label="갈래" className="mt-3 space-y-2 border-l-2 border-line pl-3">
                        {q.axes.map((axis) => (
                          <li key={axis.id} className="relative">
                            <span aria-hidden className="absolute -left-3 top-2 h-0.5 w-2 bg-line" />
                            <p className="text-xs font-semibold leading-snug">{axis.name}</p>
                            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                              <span className="flex -space-x-1.5" aria-hidden>
                                {axis.philosophers.map((pid) => (
                                  <span key={pid} className="rounded-full ring-2 ring-surface">
                                    <Avatar id={pid} name={people.get(pid)!.name} size={22} />
                                  </span>
                                ))}
                              </span>
                              {axis.philosophers.map((pid) => people.get(pid)!.name).join(" · ")}
                            </p>
                          </li>
                        ))}
                      </ul>

                      <p className="mt-auto pt-3 text-xs tabular-nums text-muted">
                        {open > 0 ? `공개된 철학자 카드 ${open}/${total}장` : "철학자 카드 준비 중"}
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </ExplainProvider>
  );
}
