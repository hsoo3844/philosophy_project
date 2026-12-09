import Link from "next/link";
import { ExplainProvider } from "@/components/explain/ExplainContext";
import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { WhyButton } from "@/components/explain/WhyButton";
import { DailySentence } from "@/components/home/DailySentence";
import { HomeBrowser } from "@/components/home/HomeBrowser";
import { MeBand } from "@/components/home/MeBand";
import { QuoteTicker } from "@/components/home/QuoteTicker";
import { StyleGallery } from "@/components/home/StyleGallery";
import {
  getContent,
  philosopherById,
  publishedCards,
  resultCandidates,
  visibleTopics,
  showDrafts,
} from "@/lib/content/data";
import { SITE_TAGLINE } from "@/lib/site";
import { orderQuestions } from "@/lib/content/question-order";
import { loadQuestionViews } from "@/lib/content/question-views";
import seedOrder from "@/lib/content/seed-order.json";
import { builtDaily } from "@/lib/content/daily-payload";

/**
 * 홈(사용자 요청 2026-12-02): 카테고리는 팝업에서 고르고, 그 질문 카드를 한 장씩 옆으로 넘긴다. 테스트는 아래.
 * 카드 표면에는 질문과 갈래(누가 어느 편인지)만. 누르면 페이지를 옮기지 않고 상세가 팝업으로 열린다.
 */
/** 대주제 안 질문 키워드를 최대 4개 '·'로(키워드가 없는 질문은 건너뜀, 다 없으면 첫 질문 제목). */
/** 빌드한 시각. e2e 빌드만 E2E_DAILY_DAY(YYYY-MM-DD, scripts/e2e-daily-day.ts)로 '오늘의 한 문장' 기준일을 고정한다. 없으면 지금. */
function buildTime() {
  const day = process.env.E2E_DAILY_DAY;
  return day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? new Date(`${day}T12:00:00+09:00`) : new Date();
}

function keywordLine(questions: { title: string; keyword?: string }[]) {
  const words = questions.flatMap((q) => (q.keyword ? [q.keyword] : []));
  if (words.length === 0) return questions[0].title;
  return words.slice(0, 4).join(" · ") + (words.length > 4 ? " …" : "");
}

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
  /** 철학자마다 공개 카드가 있는 (목록에 보이는) 질문 수: 테스트 마친 사람의 띠 '{철학자}가 답한 질문 n개'. */
  const visibleQ = new Set(topics.flatMap((t) => t.questions.map((q) => q.id)));
  const answeredCount = new Map<string, number>();
  for (const c of cardsById.values())
    if (visibleQ.has(c.question)) answeredCount.set(c.philosopher, (answeredCount.get(c.philosopher) ?? 0) + 1);

  // 홈 질문 순서(사용자 결정 2026-12-04): 열람 수 순, 적은 동안은 고정 무작위 순서
  const order = orderQuestions(
    topics.flatMap((topic) =>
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
          answered: q.axes.flatMap((a) => a.philosophers.filter((pid) => published.has(`${q.id}-${pid}`))),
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
    ),
    seedOrder,
    loadQuestionViews(),
  );

  return (
    <ExplainProvider>
      {/* 모바일은 첫 화면에 질문 카드가 보이도록 간격을 줄인다(메인 담당 결정 12/3: 375×812에서 첫 카드 위끝 450px 이하) */}
      <div className="-mt-2 space-y-6 sm:mt-0 sm:space-y-12">
        {/* 히어로: 사이트 이름은 머리글 로고에 있으니 여기선 부제만(외부 감사 2026-12-03: 이름 중복).
            테스트 버튼은 두지 않는다(사용자 결정 2026-12-03: 홈은 테스트를 이미 한 사람이 결과 링크로 들어오는 곳이 기본, 테스트 진입은 아래쪽 섹션) */}
        {/* 모바일: 히어로·오늘의 한 문장 아래 간격을 16px로(오늘의 한 문장에 라벨·출처 줄이 늘어도 첫 카드 위끝 396px 이하, 12/3) */}
        <section className="max-sm:mb-4">
          <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight [text-wrap:balance] sm:text-4xl">
            {SITE_TAGLINE}
          </h1>
          <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-muted sm:mt-3 sm:text-base">
            질문 하나를 두고 철학자들이 어디서 갈리는지 나란히 봅니다.{" "}
            {/* 모바일은 첫 화면에 카드가 더 보이도록 사용법 문장을 줄인다(카드에 '눌러서 보기'가 있다) */}
            <span className="hidden sm:inline">
              카테고리를 고르고 카드를 옆으로 넘겨 보세요. 누르면 철학자별 카드와
              원문 근거가 열려요.
            </span>
          </p>
        </section>

        {/* 결과 화면 '홈으로'(#me=철학자)로 온 사람만: 그 철학자가 답한 질문 띠(디자인 리뷰 12/3).
            오늘의 한 문장(사용자 결정 2026-12-03): 원문 발췌 하나, 한국 날짜로 모두에게 같게 */}
        <div className="max-sm:mb-4">
          <MeBand
            people={content.philosophers
              .filter((p) => answeredCount.has(p.id))
              .map((p) => ({ id: p.id, name: p.name, count: answeredCount.get(p.id)! }))}
          />
          {/* 빌드한 날(KST)의 문장을 HTML에 미리 그린다(LCP). 매일 00:05 KST 예약 배포(daily-order.yml) */}
          <DailySentence built={builtDaily(content, buildTime())} />
          {/* 흐르는 문장 띠(12/9 사용자 결정, 목적·위치·경로는 docs/design.md 4장): 오늘의 한 문장 바로 아래 붙여 같은 '원문 발췌' 묶음으로.
              active: 지금 사이트에 나오는 철학자(명단이 줄면 띠의 문장도 따라 준다) */}
          <div className="mt-2 sm:mt-3">
            <QuoteTicker active={content.philosophers.map((p) => p.id)} />
          </div>
        </div>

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
            // 카테고리 팝업: 그 안 질문 키워드 2~4개(사용자 승인 2026-12-03, 예: 일·진로 — 취업·돈·쉼·퇴사)
            sample: keywordLine(t.questions),
          }))}
          // 질문 순서(사용자 결정 2026-12-04) = 최근 14일 열람 수 순, 열람이 적은 동안은 고정 무작위 순서(question-order.ts). 공감 수 아님.
          // 대주제별 보기·전체보기는 이 순서에서 걸러 쓰므로 그 안에서도 같은 순서다.
          orderMode={order.mode}
          items={order.items}
        />


        {/* 순서 안내는 사실대로 한 줄(사용자 결정 2026-12-04): 처음엔 고정 무작위, 열람이 쌓이면 최근 2주 많이 연 순 */}
        <p className="text-xs text-muted">
          {order.mode === "views" ? "최근 2주 동안 많이 열어 본 질문부터예요." : "순서는 무작위로 정해 두었어요."}{" "}
          <WhyButton panelId="home-order" kind="sort" inline>
            왜?
          </WhyButton>
        </p>
        <ExplainPanel id="home-order">
          {order.mode === "views"
            ? "질문을 연 횟수를 매일 새벽에 모아 다시 정해요. 날짜별 합계 숫자만 세고, 누가 열었는지는 남기지 않아요. 공감 수나 어느 관점이 옳은지와는 상관없어요."
            : "아직 열어 본 횟수가 적어서, 한 번 섞어 둔 순서를 모두에게 똑같이 보여 줘요. 횟수가 쌓이면 최근 2주 동안 많이 열어 본 질문부터 보여 줄 거예요."}
        </ExplainPanel>

        {/* 생각 스타일 7가지(사용자 결정 2026-12-03): 생각의 결 페르소나 카드 → 팝업 */}
        <StyleGallery
          testQuestions={nq}
          styles={content.schools.map((s) => ({
            id: s.id,
            name: s.name,
            persona: s.persona,
            summary: s.summary,
            roots: s.roots,
            thinking: s.thinking,
            strength: s.strength,
            watchOut: s.watchOut,
            people: s.philosophers.flatMap((pid) => {
              const p = people.get(pid);
              return p ? [{ id: p.id, name: p.name }] : [];
            }),
          }))}
        />

        {/* 테스트: 홈에서 테스트로 가는 곳은 여기 하나(사용자 결정 2026-12-03). 계산 방식은 "왜?"로 */}
        <section aria-labelledby="test-title" className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
          <h2 id="test-title" className="text-lg font-bold">
            나와 닮은 철학자는 누구일까?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            답 {nq}개로 철학자 {resultCandidates(content).length}명 가운데 가장 닮은 사람을 찾고, 어떤 답 때문인지 함께 보여 줘요.{" "}
            <WhyButton panelId="home-method" kind="method" inline>
              어떻게 계산하나?
            </WhyButton>
          </p>
          <ExplainPanel id="home-method">
            선택지마다 생각의 결({content.schools
              .slice(0, 3)
              .map((s) => `‘${s.name}’`)
              .join("·")} 등 {content.schools.length}가지) 점수가 정해져 있습니다. 고른 답의
            점수를 결마다 더해 내 비율을 만들고, 철학자마다 매긴 성향(결마다 100점)과 모양이 가장 비슷한 사람을
            고릅니다. 누구나 고르기 쉬운 평균적인 답의 몫은 조금 덜어 내고 견줍니다. 결과 화면에는 점수를 준 내 답이
            그대로 나오고, 답은 서버에 저장하지 않습니다.
          </ExplainPanel>
          <p className="mt-4">
            <Link
              href="/test/"
              className="btn-primary"
            >
              테스트 시작 · {nq}문항
            </Link>
          </p>
        </section>

        {/* 물어보기(채팅) 입구: 초안, 미리보기 빌드에서만(사용자 지시 2026-12-04). 테스트 섹션 아래, 홈 위쪽에는 두지 않는다 */}
        {showDrafts() && (
          <section aria-labelledby="chat-title" className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6">
            <p>
              <span className="rounded-full bg-draft-soft px-2 py-0.5 text-xs font-semibold text-draft">준비 중</span>
            </p>
            <h2 id="chat-title" className="mt-2 text-lg font-bold">
              내 고민을 철학자들에게 물어보기
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              적어 주면 철학자들의 생각과 근거 카드로 답해요.
            </p>
            <p className="mt-4">
              <Link href="/chat/" className="btn-secondary inline-flex min-h-11 items-center px-4">
                물어보러 가기 →
              </Link>
            </p>
          </section>
        )}

        {/* 읽는 법: 한 줄로 */}
        <p className="text-xs leading-relaxed text-muted">
          <span className="font-semibold">읽는 법</span> 질문을 열면 먼저 생각이 어디서 갈리는지와 갈래마다 선 철학자가
          보이고, 그 아래 철학자 카드에 한 줄 요약과 인용 수준(직접 인용·의역·해석), 원문과 위치가 있어요.
        </p>
      </div>
    </ExplainProvider>
  );
}
