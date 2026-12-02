/**
 * 어드민 프로젝트(philosophy-admin) 전용 루트 미들웨어. scripts/deploy-admin.sh가 배포 폴더의 functions/_middleware.ts로 넣는다.
 * 본 사이트에는 넣지 않는다(루트 미들웨어는 모든 요청에서 돌아 무료 사용량을 쓰므로).
 *
 * 왜 루트인가(외부 감사 2026-12-03): /admin 경로에만 거는 미들웨어는 디코딩 전 경로로 판단해서,
 * /%61dmin/ 처럼 인코딩한 경로가 인증 없이 정적 파일로 열렸다. 어드민 프로젝트는 모든 경로를 막는다.
 */
import { checkBasicAuth, UNAUTHORIZED_HEADERS } from "../src/lib/admin/auth";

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
  out.headers.set("X-Frame-Options", "DENY");
  out.headers.set("Content-Security-Policy", "frame-ancestors 'none'");
  return out;
}
