import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { inlineScripts, scriptHash, scriptSrc, withCspMeta } from "./csp-lib";

const page = (body: string) => `<!DOCTYPE html><html><head><meta charSet="utf-8"/><title>t</title>${body}</head><body></body></html>`;

describe("CSP script-src (H5)", () => {
  it("실행되는 인라인 스크립트만 고른다(src·JSON-LD 제외)", () => {
    const html = page(
      `<script>a()</script><script src="/_next/x.js" async=""></script><script type="application/ld+json">{"a":1}</script><script type="module">b()</script>`,
    );
    expect(inlineScripts(html)).toEqual(["a()", "b()"]);
  });

  it("해시는 본문 UTF-8의 SHA-256 base64", () => {
    const body = 'try{document.documentElement.setAttribute("data-theme","dark")}catch(e){}';
    expect(scriptHash(body)).toBe(`'sha256-${createHash("sha256").update(body).digest("base64")}'`);
  });

  it("허용 출처는 자기 사이트와 Cloudflare 비콘뿐, 'unsafe-inline' 없음", () => {
    const src = scriptSrc(page("<script>a()</script><script>a()</script>"));
    expect(src).toBe(`script-src 'self' https://static.cloudflareinsights.com ${scriptHash("a()")}`);
    expect(src).not.toContain("unsafe");
    expect(src).not.toContain("*");
  });

  it("<meta charset> 바로 뒤, 첫 스크립트 앞에 넣고 다시 실행해도 하나", () => {
    const once = withCspMeta(page("<script>a()</script>"));
    expect(once.indexOf('http-equiv="Content-Security-Policy"')).toBeLessThan(once.indexOf("<script>"));
    expect(once).toContain(`<meta charSet="utf-8"/><meta http-equiv="Content-Security-Policy" content="script-src`);
    const twice = withCspMeta(once);
    expect(twice).toBe(once);
    expect(twice.match(/Content-Security-Policy/g)).toHaveLength(1);
  });

  it("인라인 스크립트가 바뀌면 해시도 바뀐다", () => {
    expect(withCspMeta(page("<script>a()</script>"))).not.toBe(withCspMeta(page("<script>b()</script>")));
  });
});
