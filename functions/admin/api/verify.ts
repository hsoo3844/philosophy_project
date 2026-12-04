/**
 * Cloudflare Pages Function: GET /admin/api/verify (어드민 전용, 읽기만) — 지인 검증 설문 응답.
 * 인증은 어드민 프로젝트의 루트 미들웨어(scripts/admin-site-middleware.ts)가 먼저 한다. 본 사이트에서는 functions/admin/_middleware.ts가 막는다(비밀값이 없어 늘 401). 로직은 src/lib/admin/dashboard.ts.
 */
import { handleAdminVerify, type ReadOnlyDb } from "../../../src/lib/admin/dashboard";

type Context = { request: Request; env: { DB?: ReadOnlyDb } };

export async function onRequest({ request, env }: Context) {
  return handleAdminVerify(request, env.DB);
}
