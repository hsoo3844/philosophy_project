/**
 * Cloudflare Pages Function: /api/feedback (POST만)
 * D1 바인딩 이름은 DB(wrangler.toml). 로직은 src/lib/feedback/handler.ts.
 * 요청의 IP·쿠키 등은 읽지도 저장하지도 않는다.
 */
import { handleFeedback, type FeedbackDb } from "../../src/lib/feedback/handler";

type Context = { request: Request; env: { DB: FeedbackDb } };

export async function onRequest({ request, env }: Context) {
  return handleFeedback(request, env.DB);
}
