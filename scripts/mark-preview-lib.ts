// 미리보기(staging·drafts) 빌드 결과를 본 사이트와 구분하는 순수 함수. 파일 쓰기는 mark-preview.ts가 한다.

export const PREVIEW_ROBOTS = "User-agent: *\nDisallow: /\n";

/**
 * out/_headers의 '/*' 묶음에 검색 제외를 넣고, 바깥 스크립트를 막는다(Cloudflare Web Analytics 비콘이 미리보기에도 자동으로
 * 들어와 본 사이트 방문 통계와 섞이므로). 같은 경로 묶음을 하나 더 붙이면 앞 묶음의 보안 헤더가 빠져(drafts에서 확인) 안에 넣는다.
 * GA4는 미리보기 빌드에 NEXT_PUBLIC_GA_ID를 주지 않아 붙지 않는다.
 */
export function previewHeaders(headers: string): string {
  const block = /^\/\*[ \t]*$/m;
  const csp = /^([ \t]+Content-Security-Policy:[^\n]*)$/m;
  if (!block.test(headers) || !csp.test(headers)) throw new Error("_headers에서 '/*' 묶음이나 CSP를 찾지 못했습니다");
  return headers
    .replace(csp, "$1; script-src 'self' 'unsafe-inline'")
    .replace(block, "/*\n  X-Robots-Tag: noindex, nofollow");
}
