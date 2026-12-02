/**
 * Cloudflare Pages Function: /admin/* 기본 인증.
 * /admin 경로에만 걸리므로 일반 방문에는 함수가 돌지 않는다(무료 사용량 보호).
 * 비밀값: ADMIN_USER, ADMIN_PASSWORD (wrangler pages secret put …, 프로덕션·미리보기 둘 다).
 * 어드민 페이지 자체는 어드민 빌드(ADMIN_SITE=1)에만 들어 있고, 정식 사이트에서는 404다.
 */
import { checkBasicAuth, UNAUTHORIZED_HEADERS } from "../../src/lib/admin/auth";

type Env = { ADMIN_USER?: string; ADMIN_PASSWORD?: string };
type Context = { request: Request; env: Env; next: () => Promise<Response> };

export async function onRequest({ request, env, next }: Context): Promise<Response> {
  if (!checkBasicAuth(request.headers.get("Authorization"), env.ADMIN_USER, env.ADMIN_PASSWORD)) {
    return new Response("로그인이 필요합니다.", { status: 401, headers: UNAUTHORIZED_HEADERS });
  }
  const res = await next();
  const out = new Response(res.body, res);
  out.headers.set("Cache-Control", "no-store");
  out.headers.set("X-Robots-Tag", "noindex, nofollow");
  return out;
}
