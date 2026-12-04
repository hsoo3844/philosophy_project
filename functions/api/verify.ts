/**
 * Cloudflare Pages Function: /api/verify (POST만) — 지인 검증 설문.
 * D1 바인딩 이름은 DB(wrangler.toml). 로직은 src/lib/verify/handler.ts.
 * 설문 답과 받은 시각만 저장한다. 회선당 하루 상한은 공감·의견과 같은 src/lib/ratelimit/limit.ts(IP는 저장하지 않음).
 * 미리보기 주소(drafts 등)는 저장하지 않는다. staging(develop 주소)만 staging D1에 저장한다(readOnly, src/lib/deploy-host.ts).
 */
import { isReadOnlyDeployment } from "../../src/lib/deploy-host";
import { handleVerify } from "../../src/lib/verify/handler";
import type { LimitDb } from "../../src/lib/ratelimit/limit";

type Context = { request: Request; env: { DB: LimitDb; RATE_SECRET?: string; D1_ENV?: string } };

export async function onRequest({ request, env }: Context) {
  return handleVerify(request, env.DB, { secret: env.RATE_SECRET, readOnly: isReadOnlyDeployment(request.url, env.D1_ENV) });
}
