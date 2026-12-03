/**
 * Cloudflare Pages Function: GET /admin/api/limits (어드민 전용, 읽기만) — 남용 제한 집계(통과·막힘 횟수, 급증 카드).
 * 인증은 어드민 프로젝트의 루트 미들웨어(scripts/admin-site-middleware.ts)가 먼저 한다. 본 사이트에서는 functions/admin/_middleware.ts가 막는다(비밀값이 없어 늘 401). 로직은 src/lib/admin/dashboard.ts.
 */
import { handleAdminLimits, type ReadOnlyDb } from "../../../src/lib/admin/dashboard";

type Context = { request: Request; env: { DB?: ReadOnlyDb } };

export async function onRequest({ request, env }: Context) {
  return handleAdminLimits(request, env.DB);
}
