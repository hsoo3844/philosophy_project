import Link from "next/link";
import { ExplainProvider } from "@/components/explain/ExplainContext";
import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { WhyButton } from "@/components/explain/WhyButton";
import { DailySentence } from "@/components/home/DailySentence";
import { HomeBrowser } from "@/components/home/HomeBrowser";
import { StyleGallery } from "@/components/home/StyleGallery";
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
  const cardsById = new Map(publishedCards(content).map((c) => [c.id, c]));
  const published = new Set(cardsById.keys());
  /** 갈래마다 대표 카드 한 장: 그 갈래 철학자 순서대로 첫 공개 카드(홈 카드 '철학자 한 줄'). */
  const leadCard = (qid: string, pids: string[]) => {
    for (const pid of pids) {
      const c = cardsById.get(`${qid}-${pid}`);
      if (c) return c;
    }
    return null;
  };
  const nq = content.test.questions.length;
  const topics = visibleTopics(content);

  return (
    <ExplainProvider>
      {/* 모바일은 첫 화면에 질문 카드가 보이도록 간격을 줄인다(메인 담당 결정 12/3: 375×812에서 첫 카드 위끝 450px 이하) */}
      <div className="-mt-2 space-y-6 sm:mt-0 sm:space-y-12">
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
            className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-surface sm:mt-4"
          >
            나와 닮은 철학자 찾기
            <span className="font-normal">· {nq}문항</span>
            <span aria-hidden>→</span>
          </Link>
        </section>

        {/* 오늘의 한 문장(사용자 결정 2026-12-03): 원문 발췌 하나, 한국 날짜로 모두에게 같게 */}
        <DailySentence />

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
                topicName: topic.name,
                index: i + 1,
                href: `/q/${q.id}/`,
                title: q.title,
                total,
                open,
                axes: q.axes.map((a) => {
                  const lead = leadCard(q.id, a.philosophers);
                  return {
                    name: a.name,
                    people: a.philosophers.map((pid) => ({ id: pid, name: people.get(pid)!.name })),
                    lead: lead && {
                      hook: lead.hook,
                      by: people.get(lead.philosopher)!.name,
                      quote: lead.quoteType,
                    },
                  };
                }),
              };
            }),
          )}
        />

        <p className="text-xs text-muted">
          대주제와 질문은 편집한 순서대로 놓았습니다. 인기순이 아니고, 어느
          관점이 더 옳다는 뜻도 아닙니다.
        </p>

        {/* 생각 스타일 7가지(사용자 결정 2026-12-03): 계열 페르소나 카드 → 팝업 */}
        <StyleGallery
          testQuestions={nq}
          styles={content.schools.map((s) => ({
            id: s.id,
            name: s.name,
            persona: s.persona,
            summary: s.summary,
            thinking: s.thinking,
            strength: s.strength,
            watchOut: s.watchOut,
            people: s.philosophers.flatMap((pid) => {
              const p = people.get(pid);
              return p ? [{ id: p.id, name: p.name }] : [];
            }),
          }))}
        />

        {/* 테스트: 시작 버튼은 히어로에 있으니 여기서는 계산 방식 설명 위주 */}
        <section aria-labelledby="test-title" className="rounded-2xl border border-line bg-surface p-5">
          <h2 id="test-title" className="font-semibold">
            나와 닮은 철학자는 어떻게 찾나?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            답 {nq}개로 철학자 {content.philosophers.length}명 가운데 가장 닮은 사람을 찾고, 어떤 답 때문인지 함께 보여 줘요.{" "}
            <WhyButton panelId="home-method" kind="method">
              어떻게 계산하나?
            </WhyButton>
          </p>
          <ExplainPanel id="home-method">
            선택지마다 사상 계열(스토아·에피쿠로스·실존 등 {content.schools.length}개) 점수가 정해져 있습니다. 고른 답의
            점수를 계열별로 더해 내 비율을 만들고, 철학자마다 매긴 성향(계열별 100점)과 모양이 가장 비슷한 사람을
            고릅니다. 누구나 고르기 쉬운 평균적인 답의 몫은 조금 덜어 내고 견줍니다. 결과 화면에는 점수를 준 내 답이
            그대로 나오고, 답은 서버에 저장하지 않습니다.
          </ExplainPanel>
          <p className="mt-3">
            <Link href="/test/" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline underline-offset-4">
              테스트 시작 · {nq}문항 →
            </Link>
          </p>
        </section>

        {/* 읽는 법: 한 줄로 */}
        <p className="text-xs leading-relaxed text-muted">
          <span className="font-semibold">읽는 법</span> 질문 하나 → 어디서 갈리나(생각이 갈라지는 지점과 갈래마다 선
          철학자) → 철학자 카드(한 줄 요약, 직접 인용·의역·해석 표시, 원문과 위치)
        </p>
      </div>
    </ExplainProvider>
  );
}
