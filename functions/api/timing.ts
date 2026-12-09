/**
 * Cloudflare Pages Function: /api/timing (POST만) — 화면 체류·문항 응답·테스트 전체 시간 기록(사용자 승인 2026-12-09).
 * D1 바인딩 이름은 DB(wrangler.toml). 로직은 src/lib/timing/handler.ts.
 * 회선당 하루 상한은 공감·하루 합계와 같은 src/lib/ratelimit/limit.ts(IP는 저장하지 않음).
 * 미리보기 주소(drafts 등)는 검사만 하고 쓰지 않는다. staging(develop 주소)만 staging D1에 쓴다(readOnly, src/lib/deploy-host.ts).
 */
import { isReadOnlyDeployment } from "../../src/lib/deploy-host";
import { handleTiming } from "../../src/lib/timing/handler";
import type { LimitDb } from "../../src/lib/ratelimit/limit";

type Context = { request: Request; env: { DB: LimitDb; RATE_SECRET?: string; D1_ENV?: string } };

export async function onRequest({ request, env }: Context) {
  return handleTiming(request, env.DB, { secret: env.RATE_SECRET, readOnly: isReadOnlyDeployment(request.url, env.D1_ENV) });
}
