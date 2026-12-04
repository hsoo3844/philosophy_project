import { findQuestion, getContent, publishedCards } from "@/lib/content/data";
import type { ChatCard } from "@/lib/chat/protocol";

export const dynamic = "force-static";

/**
 * /data/chat-cards.json — /api/chat(functions/api/chat.ts)이 근거 카드를 검증할 공개 카드 목록.
 * 친구 서버가 보낸 카드 id가 여기 없으면 버리고, 인용 수준·출처는 여기 값으로 채운다. 사이트에 이미 공개된 내용만 담는다.
 */
export function GET() {
  const content = getContent();
  const people = new Map(content.philosophers.map((p) => [p.id, p]));
  const cards: ChatCard[] = publishedCards(content).flatMap((c) => {
    const p = people.get(c.philosopher);
    const q = findQuestion(content, c.question)?.question;
    if (!p || !q) return [];
    return [
      {
        id: c.id,
        question: q.id,
        questionTitle: q.title,
        philosopher: p.id,
        name: p.name,
        school: p.school,
        hook: c.hook,
        quoteType: c.quoteType,
        source: c.source,
      },
    ];
  });
  return Response.json(cards);
}
