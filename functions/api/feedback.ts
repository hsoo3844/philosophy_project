/**
 * Cloudflare Pages Function: /api/feedback (POST만)
 * D1 바인딩 이름은 DB(wrangler.toml). 로직은 src/lib/feedback/handler.ts.
 * IP·쿠키 등은 저장하지 않는다. 회선당 하루 상한을 셀 때만 IP를 메모리에서 읽어 그날 솔트의 해시로 바꾼다(src/lib/ratelimit/limit.ts).
 * 선택 비밀값 RATE_SECRET이 있으면 솔트에 섞는다.
 * 미리보기 주소(drafts 등)는 저장하지 않는다. staging(develop 주소)만 staging D1에 저장한다(readOnly, src/lib/deploy-host.ts).
 */
import { isReadOnlyDeployment } from "../../src/lib/deploy-host";
import { handleFeedback, type FeedbackDb } from "../../src/lib/feedback/handler";

type Context = { request: Request; env: { DB: FeedbackDb; RATE_SECRET?: string; D1_ENV?: string } };

export async function onRequest({ request, env }: Context) {
  return handleFeedback(request, env.DB, { secret: env.RATE_SECRET, readOnly: isReadOnlyDeployment(request.url, env.D1_ENV) });
}
