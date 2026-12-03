import { getContent } from "@/lib/content/data";
import { dailyPayload } from "@/lib/content/daily-payload";

export const dynamic = "force-static";

/** 홈 '오늘의 한 문장' 후보(공개 카드, id 순). 브라우저가 한국 날짜로 하나를 고른다(src/lib/content/daily.ts). */
export function GET() {
  return Response.json(dailyPayload(getContent()));
}
