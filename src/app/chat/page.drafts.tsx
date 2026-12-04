import type { Metadata } from "next";
import { ChatDraft } from "@/components/chat/ChatDraft";
import { findQuestion, getContent } from "@/lib/content/data";
import type { ChatScenario } from "@/lib/chat/types";
import { josa, josaOnly } from "@/lib/ko/josa";

/**
 * /chat/ — '철학자에게 물어보기' 메신저형 미리보기(사용자 지시 2026-12-04: "진짜 채팅처럼").
 * 파일 이름이 page.drafts.tsx라 미리보기 빌드(SHOW_DRAFTS=1)·개발 서버에서만 라우트가 된다(next.config.ts pageExtensions).
 * 배포 빌드에는 이 페이지가 없고, check:built가 확인한다. AI 호출 코드는 없다: 미리 만든 예시 답만 흘려 보여 준다.
 */
export const metadata: Metadata = {
  title: "철학자에게 물어보기(미리보기)",
  robots: { index: false, follow: false },
};

/** 빠른 질문과 예시 답의 근거 카드. 답 문장은 카드의 굵은 한 줄로 만든다(새 철학 문장을 짓지 않음). */
const SCENARIOS: { id: string; chip: string; keywords: string[]; question: string; cards: string[] }[] = [
  {
    id: "quit",
    chip: "퇴사하고 싶어요",
    keywords: ["퇴사", "그만두", "회사", "직장", "출근"],
    question: "work-quit",
    cards: ["work-quit-marcus-aurelius", "work-quit-marx", "work-quit-simone-weil"],
  },
  {
    id: "breakup",
    chip: "이별 후가 힘들어요",
    keywords: ["이별", "헤어", "전 애인", "연애", "차였"],
    question: "relation-breakup",
    cards: ["relation-breakup-marcus-aurelius", "relation-breakup-seneca", "relation-breakup-plato"],
  },
  {
    id: "anger",
    chip: "화가 나는데 참아야 할까요?",
    keywords: ["화가", "화나", "분노", "짜증", "열받"],
    question: "anxiety-anger",
    cards: ["anxiety-anger-seneca", "anxiety-anger-aristotle"],
  },
  {
    id: "compare",
    chip: "자꾸 남과 비교하게 돼요",
    keywords: ["비교", "시선", "남들", "부러"],
    question: "relation-gaze",
    cards: ["relation-gaze-laozi", "relation-gaze-nietzsche"],
  },
];

export default function ChatPage() {
  const content = getContent();
  // 미리보기 빌드라도 예시 답은 검수 통과(approved) 카드만으로 만든다
  const cards = new Map(content.cards.filter((c) => c.status === "approved").map((c) => [c.id, c]));
  const people = new Map(content.philosophers.map((p) => [p.id, p]));
  const scenarios: ChatScenario[] = SCENARIOS.flatMap((s) => {
    const q = findQuestion(content, s.question)?.question;
    const answers = s.cards.flatMap((id) => {
      const c = cards.get(id);
      const p = c && people.get(c.philosopher);
      if (!c || !p) return [];
      return [
        {
          philosopher: p.id,
          name: p.name,
          school: p.school,
          text: `${josa(p.name, "은")} '${c.hook}'${josaOnly(c.hook, "이") === "이" ? "이라고" : "라고"} 봤어요.`,
          evidence: [{ cardId: c.id, href: `/q/${c.question}/#${c.id}`, quoteType: c.quoteType, source: c.source }],
        },
      ];
    });
    return q && answers.length
      ? [{ id: s.id, chip: s.chip, keywords: s.keywords, question: { title: q.title, href: `/q/${q.id}/` }, answers }]
      : [];
  });

  return (
    <ChatDraft
      philosophers={content.philosophers.map((p) => ({ id: p.id, name: p.name, school: p.school }))}
      scenarios={scenarios}
    />
  );
}
