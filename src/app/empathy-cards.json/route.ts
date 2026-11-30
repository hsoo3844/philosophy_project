import { getContent, publishedCards } from "@/lib/content/data";

export const dynamic = "force-static";

/** 공감을 받을 수 있는 카드 id 목록. 공감 API(functions/api/empathy.ts)가 대조한다. */
export function GET() {
  return Response.json(publishedCards(getContent()).map((c) => c.id));
}
