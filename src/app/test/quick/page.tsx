import type { Metadata } from "next";
import { QuickFlow } from "@/components/quick/QuickFlow";
import { getContent, publishedCards, resultCandidates } from "@/lib/content/data";
import { SHOW_ENDING_SHORTCUTS } from "@/lib/quick/dev";
import { endingOdds } from "@/lib/quick/flow";
import { loadQuickTest } from "@/lib/quick/load";

/**
 * 초안(사용자 12/8). 12/10부터 본 사이트에 있고, 12/10 사용자 "테스트 기본을 이지선다로"·"메인 페이지의 테스트 링크도 이지선다로"부터
 * /test/ 시작 화면의 주 버튼 '시작하기'와 홈 아래쪽 테스트 버튼이 여기로 온다. 화면 이름은 '이지선다 테스트'(진입과 같은 이름).
 * 공개 예정이 아니라 검색 제외(noindex)·사이트맵 제외는 그대로.
 */
export const metadata: Metadata = {
  title: "이지선다 테스트(초안)",
  description: "카드를 한 장씩 좌우로 넘기며 인생을 걸어가 보는 이지선다 테스트 초안",
  robots: { index: false, follow: false },
};

/**
 * 1단계 테스트(스와이프 카드). 설계·분기·결말 표는 docs/content/quick-test.md.
 * 결말 비율은 빌드 때 모든 길(2^15가지)을 세어 넣는다(약 1초).
 */
export default function QuickTestPage() {
  const content = getContent();
  const quick = loadQuickTest();
  const candidates = resultCandidates(content);
  const cards = publishedCards(content);
  const questionTitle = new Map(content.topics.flatMap((t) => t.questions).map((q) => [q.id, q.title]));
  const people = candidates.map((p) => ({
    id: p.id,
    name: p.name,
    years: p.years,
    intro: p.intro,
    profile: p.profile,
    // 공개 카드 앞 두 장(카드 id 순). 결말에서 질문 팝업(/q/<질문>/#<카드>)으로 열림
    cards: cards
      .filter((c) => c.philosopher === p.id)
      .sort((a, b) => a.id.localeCompare(b.id))
      .slice(0, 2)
      .map((c) => ({ id: c.id, hook: c.hook, questionId: c.question, question: questionTitle.get(c.question) ?? "" })),
  }));
  const schools = content.schools.map((s) => ({ id: s.id, persona: s.persona }));
  const odds = endingOdds(quick, schools, people);
  return (
    <div className="mx-auto max-w-xl">
      <QuickFlow
        quick={quick}
        schools={schools}
        people={people}
        odds={odds.endings}
        samples={SHOW_ENDING_SHORTCUTS ? odds.samples : {}}
        shortcuts={SHOW_ENDING_SHORTCUTS}
      />
    </div>
  );
}
