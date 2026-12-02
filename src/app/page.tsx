import Link from "next/link";
import { Avatar } from "@/components/avatar/Avatar";
import { ExplainProvider } from "@/components/explain/ExplainContext";
import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { WhyButton } from "@/components/explain/WhyButton";
import { QuestionDetail } from "@/components/question/QuestionDetail";
import { QuestionModal } from "@/components/question/QuestionModal";
import { getContent, philosopherById, publishedCards } from "@/lib/content/data";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

/**
 * 홈(사용자 요청 2026-12-02): 질문 카드가 맨 위, 테스트는 아래.
 * 카드 표면에는 질문과 갈래(누가 어느 편인지)만. 누르면 페이지를 옮기지 않고 상세가 팝업으로 열린다.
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
            질문 하나를 두고 철학자들이 어디서 갈리는지 나란히 봅니다. 카드를 누르면 철학자별 카드와 원문 근거가 열려요.
          </p>
        </section>

        {content.topics.map((topic) => (
          <section key={topic.id} aria-labelledby={`topic-${topic.id}`}>
            <h2 id={`topic-${topic.id}`} className="text-sm font-semibold tracking-wide text-muted">
              <Link href={`/topics/${topic.id}/`} className="hover:text-ink">
                {topic.name}
              </Link>
            </h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-3">
              {topic.questions.map((q, i) => {
                const qCards = cards.filter((c) => c.question === q.id);
                const total = q.axes.reduce((n, a) => n + a.philosophers.length, 0);
                const open = q.axes.reduce(
                  (n, a) => n + a.philosophers.filter((pid) => published.has(`${q.id}-${pid}`)).length,
                  0,
                );
                return (
                  <li key={q.id}>
                    <QuestionModal
                      questionId={q.id}
                      href={`/q/${q.id}/`}
                      triggerClassName="flex h-full min-h-64 flex-col rounded-2xl border border-line bg-surface p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-accent hover:shadow-md"
                      trigger={
                        <>
                          <span className="text-xs font-semibold text-accent">질문 {i + 1}</span>
                          <span className="mt-2 font-semibold leading-snug [text-wrap:pretty]">{q.title}</span>

                          {/* 갈림길: 갈래마다 관점 이름과 그 편 철학자 */}
                          <span role="list" aria-label="갈래" className="mt-4 block space-y-2 border-l-2 border-line pl-3">
                            {q.axes.map((axis) => (
                              <span role="listitem" key={axis.id} className="relative block">
                                <span aria-hidden className="absolute -left-3 top-2 h-0.5 w-2 bg-line" />
                                <span className="block text-xs font-semibold leading-snug">{axis.name}</span>
                                <span className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                                  <span className="flex -space-x-1.5" aria-hidden>
                                    {axis.philosophers.map((pid) => (
                                      <span key={pid} className="rounded-full ring-2 ring-surface">
                                        <Avatar id={pid} name={people.get(pid)!.name} size={22} />
                                      </span>
                                    ))}
                                  </span>
                                  {axis.philosophers.map((pid) => people.get(pid)!.name).join(" · ")}
                                </span>
                              </span>
                            ))}
                          </span>

                          <span className="mt-auto block pt-3 text-xs tabular-nums text-muted">
                            {open > 0 ? `공개된 철학자 카드 ${open}/${total}장` : "철학자 카드 준비 중"}
                          </span>
                        </>
                      }
                    >
                      <QuestionDetail question={q} cards={qCards} people={people} as="h2" />
                    </QuestionModal>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        <p className="text-xs text-muted">
          대주제와 질문은 편집한 순서대로 놓았습니다. 인기순이 아니고, 어느 관점이 더 옳다는 뜻도 아닙니다.
        </p>

        {/* 테스트와 읽는 법: 카드 아래 */}
        <section aria-labelledby="test-title" className="rounded-2xl border border-line bg-surface p-5">
          <h2 id="test-title" className="font-semibold">
            나와 닮은 철학자는 누구일까?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            답 {nq}개로 철학자 {content.philosophers.length}명 가운데 가장 닮은 사람을 찾고, 어떤 답 때문인지 함께 보여
            줘요.{" "}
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
          <p className="mt-4">
            <Link
              href="/test/"
              className="inline-block rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-surface"
            >
              테스트 시작 · {nq}문항
            </Link>
          </p>
        </section>

        <section aria-labelledby="howto-title">
          <h2 id="howto-title" className="text-sm font-semibold tracking-wide text-muted">
            읽는 법
          </h2>
          <ol className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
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
        </section>
      </div>
    </ExplainProvider>
  );
}
