/**
 * Cloudflare Pages Function: GET /admin/api/review (어드민 전용, 읽기만) — 4주 점검(계획서 K2) 숫자 한 장.
 * 인증은 어드민 프로젝트의 루트 미들웨어(scripts/admin-site-middleware.ts)가 먼저 한다. 본 사이트에서는 functions/admin/_middleware.ts가 막는다. 로직은 src/lib/admin/dashboard.ts.
 */
import { handleAdminReview, type ReadOnlyDb } from "../../../src/lib/admin/dashboard";

type Context = { request: Request; env: { DB?: ReadOnlyDb } };

export async function onRequest({ request, env }: Context) {
  return handleAdminReview(request, env.DB);
}
