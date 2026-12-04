/**
 * Cloudflare Pages Function: /api/count (POST만) — 하루 합계 카운터(결정 9-c, 2026-12-04).
 * D1 바인딩 이름은 DB(wrangler.toml). 로직은 src/lib/counter/handler.ts.
 * 날짜·이름별 숫자만 저장한다. 회선당 하루 상한은 공감·의견과 같은 src/lib/ratelimit/limit.ts(IP는 저장하지 않음).
 * 미리보기 주소(drafts 등)는 세지 않는다. staging(develop 주소)만 staging D1에 센다(readOnly, src/lib/deploy-host.ts).
 */
import { isReadOnlyDeployment } from "../../src/lib/deploy-host";
import { handleCount } from "../../src/lib/counter/handler";
import type { LimitDb } from "../../src/lib/ratelimit/limit";

type Context = { request: Request; env: { DB: LimitDb; RATE_SECRET?: string; D1_ENV?: string } };

export async function onRequest({ request, env }: Context) {
  return handleCount(request, env.DB, { secret: env.RATE_SECRET, readOnly: isReadOnlyDeployment(request.url, env.D1_ENV) });
}
