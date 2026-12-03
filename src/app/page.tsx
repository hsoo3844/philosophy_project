import Link from "next/link";
import { Avatar } from "@/components/avatar/Avatar";
import { ExplainProvider } from "@/components/explain/ExplainContext";
import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { WhyButton } from "@/components/explain/WhyButton";
import { HomeBrowser } from "@/components/home/HomeBrowser";
import {
  getContent,
  philosopherById,
  publishedCards,
  visibleTopics,
} from "@/lib/content/data";
import { SITE_TAGLINE } from "@/lib/site";

/**
 * 홈(사용자 요청 2026-12-02): 카테고리는 팝업에서 고르고, 그 질문 카드를 한 장씩 옆으로 넘긴다. 테스트는 아래.
 * 카드 표면에는 질문과 갈래(누가 어느 편인지)만. 누르면 페이지를 옮기지 않고 상세가 팝업으로 열린다.
 */
export default function Home() {
  const content = getContent();
  const people = philosopherById(content);
  const published = new Set(publishedCards(content).map((c) => c.id));
  const nq = content.test.questions.length;
  const topics = visibleTopics(content);

  return (
    <ExplainProvider>
      <div className="space-y-8 sm:space-y-12">
        {/* 히어로: 사이트 이름은 머리글 로고에 있으니 여기선 부제만(외부 감사 2026-12-03: 이름 중복) */}
        <section>
          <h1 className="text-2xl font-semibold leading-tight [text-wrap:balance] sm:text-3xl">
            {SITE_TAGLINE}
          </h1>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted sm:mt-3 sm:text-base">
            질문 하나를 두고 철학자들이 어디서 갈리는지 나란히 봅니다.{" "}
            {/* 모바일은 첫 화면에 카드가 더 보이도록 사용법 문장을 줄인다(카드에 '눌러서 보기'가 있다) */}
            <span className="hidden sm:inline">
              카테고리를 고르고 카드를 옆으로 넘겨 보세요. 누르면 철학자별 카드와
              원문 근거가 열려요.
            </span>
          </p>
          {/* 첫 화면 테스트 진입점(외부 감사 2026-12-03). 카드가 첫 화면에서 밀리지 않게 한 줄짜리 작은 버튼. */}
          <Link
            href="/test/"
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-surface sm:mt-4"
          >
            나와 닮은 철학자 찾기
            <span className="font-normal">· {nq}문항</span>
            <span aria-hidden>→</span>
          </Link>
        </section>

        <HomeBrowser
          people={content.philosophers.map((p) => ({
            id: p.id,
            name: p.name,
            school: p.school,
          }))}
          schools={content.schools.map((s) => ({ id: s.id, name: s.name }))}
          topics={topics.map((t) => ({
            id: t.id,
            name: t.name,
            count: t.questions.length,
            sample: t.questions[0].title,
          }))}
          items={topics.flatMap((topic) =>
            topic.questions.map((q, i) => {
              const total = q.axes.reduce(
                (n, a) => n + a.philosophers.length,
                0,
              );
              const open = q.axes.reduce(
                (n, a) =>
                  n +
                  a.philosophers.filter((pid) =>
                    published.has(`${q.id}-${pid}`),
                  ).length,
                0,
              );
              return {
                id: q.id,
                topic: topic.id,
                href: `/q/${q.id}/`,
                title: q.title,
                axes: q.axes.map((a) => ({
                  name: a.name,
                  who: a.philosophers
                    .map((pid) => people.get(pid)!.name)
                    .join(" · "),
                })),
                card: (
                  <>
                    <span className="blur-side-soft flex items-center justify-between bg-accent-soft px-5 py-2.5 text-xs font-semibold text-accent">
                      <span>{topic.name}</span>
                      <span className="tabular-nums">질문 {i + 1}</span>
                    </span>
                    <span className="flex flex-1 flex-col px-5 pb-5 pt-4">
                      <span className="blur-side-soft text-xl font-semibold leading-snug [text-wrap:pretty]">
                        {q.title}
                      </span>

                      {/* 갈림길: 갈래를 왼쪽·오른쪽 칸으로(사용자 요청 2026-12-02), 칸마다 관점 이름과 그 편 철학자 */}
                      <span
                        role="list"
                        aria-label="갈래"
                        className="mt-5 grid divide-x divide-line rounded-2xl border border-line blur-side"
                        style={{
                          gridTemplateColumns: `repeat(${q.axes.length}, minmax(0, 1fr))`,
                        }}
                      >
                        {q.axes.map((axis) => (
                          <span
                            role="listitem"
                            key={axis.id}
                            className="flex flex-col items-center px-2 py-3 text-center"
                          >
                            <span className="text-sm font-semibold leading-snug [text-wrap:balance]">
                              {axis.name}
                            </span>
                            <span
                              className="mt-2.5 flex -space-x-2"
                              aria-hidden
                            >
                              {axis.philosophers.map((pid) => (
                                <span
                                  key={pid}
                                  className="rounded-full ring-2 ring-surface"
                                >
                                  <Avatar
                                    id={pid}
                                    name={people.get(pid)!.name}
                                    size={34}
                                  />
                                </span>
                              ))}
                            </span>
                            <span className="mt-1.5 text-xs leading-snug text-muted">
                              {axis.philosophers
                                .map((pid) => people.get(pid)!.name)
                                .join(" · ")}
                            </span>
                          </span>
                        ))}
                      </span>

                      <span className="blur-side mt-auto flex items-center justify-between pt-5 text-xs text-muted">
                        {/* 사용자용 문구(외부 감사 2026-12-03: '공개된 카드 n/m장'은 운영 용어) */}
                        <span className="tabular-nums">
                          {open < total
                            ? `철학자 ${total}명 · ${total - open}명은 준비 중`
                            : `철학자 ${total}명`}
                        </span>
                        <span className="font-semibold text-accent">
                          눌러서 보기 →
                        </span>
                      </span>
                    </span>
                  </>
                ),
              };
            }),
          )}
        />

        <p className="text-xs text-muted">
          대주제와 질문은 편집한 순서대로 놓았습니다. 인기순이 아니고, 어느
          관점이 더 옳다는 뜻도 아닙니다.
        </p>

        {/* 테스트와 읽는 법: 카드 아래 */}
        <section
          aria-labelledby="test-title"
          className="rounded-2xl border border-line bg-surface p-5"
        >
          <h2 id="test-title" className="font-semibold">
            나와 닮은 철학자는 누구일까?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            답 {nq}개로 철학자 {content.philosophers.length}명 가운데 가장 닮은
            사람을 찾고, 어떤 답 때문인지 함께 보여 줘요.{" "}
            <WhyButton panelId="home-method" kind="method">
              어떻게 계산하나?
            </WhyButton>
          </p>
          <ExplainPanel id="home-method">
            선택지마다 사상 계열(스토아·에피쿠로스·실존 등{" "}
            {content.schools.length}개) 점수가 정해져 있습니다. 고른 답의 점수를
            계열별로 더해 내 비율을 만들고, 철학자마다 매긴 성향(계열별 100점)과
            모양이 가장 비슷한 사람을 고릅니다. 누구나 고르기 쉬운 평균적인 답의
            몫은 조금 덜어 내고 견줍니다. 결과 화면에는 점수를 준 내 답이 그대로
            나오고, 답은 서버에 저장하지 않습니다.
          </ExplainPanel>
          <p className="mt-4">
            <Link
              href="/test/"
              className="block rounded-xl bg-accent px-5 py-3.5 text-center font-semibold text-surface sm:inline-block sm:rounded-lg sm:py-3 sm:text-sm"
            >
              테스트 시작 · {nq}문항
            </Link>
          </p>
        </section>

        <section aria-labelledby="howto-title">
          <h2
            id="howto-title"
            className="text-sm font-semibold tracking-wide text-muted"
          >
            읽는 법
          </h2>
          <ol className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
            {[
              ["질문 하나", "일상에서 한 번쯤 해 본 질문"],
              ["어디서 갈리나", "생각이 갈라지는 지점과 갈래마다 선 철학자"],
              [
                "철학자 카드",
                "한 문장 요약, 직접 인용·의역·해석 표시, 원문 위치",
              ],
            ].map(([title, desc], i) => (
              <li
                key={title}
                className="flex gap-2 rounded-lg border border-line bg-surface px-3 py-2"
              >
                <span
                  aria-hidden
                  className="font-semibold tabular-nums text-accent"
                >
                  {i + 1}
                </span>
                <span>
                  <span className="font-semibold">{title}</span>
                  <span className="block text-xs leading-relaxed text-muted">
                    {desc}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </ExplainProvider>
  );
}
