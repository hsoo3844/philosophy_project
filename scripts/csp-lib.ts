// CSP script-src(계획서 H5): 빌드된 HTML마다 그 페이지 인라인 스크립트의 해시만 허용하는 <meta> CSP를 넣는 순수 함수.
// 파일 쓰기는 csp-inline.ts가 한다. 정적 내보내기라 nonce를 못 쓰고, 페이지마다 인라인 스크립트(테마 초기화·Next 데이터)가
// 달라 해시를 모두 _headers 한 줄에 담을 수 없어(Cloudflare 헤더 값 길이 제한) 페이지 안 <meta>로 넣는다.
// 응답 헤더의 CSP(public/_headers: frame-ancestors·connect-src 등)와 이 <meta>는 둘 다 적용된다(둘 다 통과해야 실행).
import { createHash } from "node:crypto";

/**
 * 인라인 스크립트 말고 허용하는 바깥 출처. 'self' = 이 사이트의 /_next/ 묶음 파일.
 * Cloudflare Web Analytics 비콘(Pages가 배포 때 HTML에 자동으로 넣음). 미리보기는 응답 헤더 쪽에서 막는다(mark-preview-lib.ts).
 * 새 바깥 스크립트를 붙이면 여기에 출처를 더해야 실행된다(넓히지 말고 정확한 호스트만).
 */
export const SCRIPT_SOURCES = ["'self'", "https://static.cloudflareinsights.com"];

export const CSP_META_MARK = 'http-equiv="Content-Security-Policy"';

/** 실행되는 인라인 스크립트 본문들(src 없음, type 없음·자바스크립트·module). JSON-LD 같은 데이터 블록은 실행되지 않아 뺀다. */
export function inlineScripts(html: string): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1];
    if (/\bsrc\s*=/i.test(attrs)) continue;
    const type = /\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs)?.[1]?.toLowerCase();
    if (type && !["text/javascript", "application/javascript", "module"].includes(type)) continue;
    out.push(m[2]);
  }
  return out;
}

/** 브라우저가 비교하는 값: 스크립트 본문(UTF-8)의 SHA-256 base64. */
export const scriptHash = (body: string) => `'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`;

export function scriptSrc(html: string): string {
  const hashes = [...new Set(inlineScripts(html).map(scriptHash))];
  return `script-src ${[...SCRIPT_SOURCES, ...hashes].join(" ")}`;
}

/**
 * CSP <meta>를 넣은 HTML. 첫 스크립트보다 앞이어야 하고, <meta charset>이 문서 앞 1024바이트 안에 남도록 그 바로 뒤에 넣는다.
 * 이미 있으면(다시 실행) 새로 계산해 바꾼다.
 */
export function withCspMeta(html: string): string {
  const cleaned = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/g, "");
  const tag = `<meta ${CSP_META_MARK} content="${scriptSrc(cleaned)}"/>`;
  const charset = /<meta charset(?:Set)?="[^"]*"\s*\/?>/i.exec(cleaned);
  if (charset) return cleaned.slice(0, charset.index + charset[0].length) + tag + cleaned.slice(charset.index + charset[0].length);
  const head = /<head[^>]*>/i.exec(cleaned);
  if (!head) throw new Error("<head>를 찾지 못했습니다");
  return cleaned.slice(0, head.index + head[0].length) + tag + cleaned.slice(head.index + head[0].length);
}
