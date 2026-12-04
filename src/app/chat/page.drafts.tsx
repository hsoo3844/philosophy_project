import type { Metadata } from "next";
import { ChatDraft } from "@/components/chat/ChatDraft";
import { getContent, publishedCards } from "@/lib/content/data";
import type { ChatAnswer, ChatExample } from "@/lib/chat/types";
import { josa } from "@/lib/ko/josa";

/**
 * /chat/ — '내 고민을 철학자들에게 물어보기' 화면 틀(사용자 지시 2026-12-04, 초안).
 * 파일 이름이 page.drafts.tsx라 미리보기 빌드(SHOW_DRAFTS=1)·개발 서버에서만 라우트가 된다(next.config.ts pageExtensions).
 * 배포 빌드에는 이 페이지가 없고, check:built가 확인한다. AI 호출 코드는 없다(src/lib/chat/types.ts에 모양만).
 */
export const metadata: Metadata = {
  title: "철학자들에게 물어보기(준비 중)",
  robots: { index: false, follow: false },
};

/** 예시 대화: 실제 공개 카드의 굵은 한 줄로 3인칭 답을 만든다(새 철학 문장을 짓지 않음). */
const EXAMPLES: { question: string; cards: string[] }[] = [
  { question: "팀장이 회의에서 내 의견을 무시했어요. 화를 참아야 할까요?", cards: ["anxiety-anger-seneca", "anxiety-anger-aristotle"] },
  { question: "회사를 그만두고 싶은데, 버텨야 할지 모르겠어요.", cards: ["work-quit-marcus-aurelius", "work-quit-marx"] },
];

export default function ChatPage() {
  const content = getContent();
  const cards = new Map(publishedCards(content).map((c) => [c.id, c]));
  const people = new Map(content.philosophers.map((p) => [p.id, p]));
  const examples: ChatExample[] = EXAMPLES.map((ex) => ({
    question: ex.question,
    answers: ex.cards.flatMap((id): ChatAnswer[] => {
      const c = cards.get(id);
      const p = c && people.get(c.philosopher);
      if (!c || !p) return [];
      return [
        {
          philosopher: p.id,
          name: p.name,
          text: `${josa(p.name, "은")} '${c.hook}'라고 봤어요.`,
          evidence: [{ cardId: c.id, href: `/q/${c.question}/#${c.id}`, quoteType: c.quoteType, source: c.source }],
        },
      ];
    }),
  })).filter((ex) => ex.answers.length > 0);

  return (
    <ChatDraft
      philosophers={content.philosophers.map((p) => ({ id: p.id, name: p.name }))}
      examples={examples}
    />
  );
}
