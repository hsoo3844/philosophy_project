/**
 * Cloudflare Pages Function: 모든 요청 앞(공식 주소 통일, 사용자 결정 2026-12-14).
 * 본 pages.dev 주소(philosophy-project.pages.dev)로 온 GET·HEAD 화면 요청만 같은 경로·쿼리로 https://gallimgil.com 에 301.
 * 미리보기 별칭(develop.·drafts.·<해시>.)·/api/*·그 밖의 메서드는 그대로 다음 처리로(src/lib/deploy-host.ts canonicalRedirect).
 * 정적 파일 묶음(/_next/*·/og/* 등)은 public/_routes.json에서 함수 호출에서 빼 무료 사용량을 아낀다.
 */
import { canonicalRedirect } from "../src/lib/deploy-host";

type Context = { request: Request; next: () => Promise<Response> };

export async function onRequest({ request, next }: Context): Promise<Response> {
  return canonicalRedirect(request) ?? next();
}
