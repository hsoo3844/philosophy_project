/**
 * Cloudflare Pages Function: /api/feedback (POST만)
 * D1 바인딩 이름은 DB(wrangler.toml). 로직은 src/lib/feedback/handler.ts.
 * IP·쿠키 등은 저장하지 않는다. 회선당 하루 상한을 셀 때만 IP를 메모리에서 읽어 그날 솔트의 해시로 바꾼다(src/lib/ratelimit/limit.ts).
 */
import { handleFeedback, type FeedbackDb } from "../../src/lib/feedback/handler";

type Context = { request: Request; env: { DB: FeedbackDb } };

export async function onRequest({ request, env }: Context) {
  return handleFeedback(request, env.DB);
}
