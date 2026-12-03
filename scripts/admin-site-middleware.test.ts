import { describe, expect, it } from "vitest";
import { onRequest } from "./admin-site-middleware";

const env = { ADMIN_USER: "u", ADMIN_PASSWORD: "p" };
const next = async () => new Response("ok", { headers: { "content-type": "text/html" } });
const req = (auth?: string) => new Request("https://admin.example/%61dmin/", auth ? { headers: { Authorization: auth } } : {});

const SECURITY = {
  "x-frame-options": "DENY",
  "content-security-policy": "frame-ancestors 'none'",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "x-robots-tag": "noindex, nofollow",
};

describe("어드민 루트 미들웨어", () => {
  it("인증 없으면 401 + 보안 헤더(틀 넣기 금지 등)", async () => {
    const res = await onRequest({ request: req(), env, next });
    expect(res.status).toBe(401);
    expect(res.headers.get("www-authenticate")).toContain("Basic");
    for (const [k, v] of Object.entries(SECURITY)) expect(res.headers.get(k)).toBe(v);
  });

  it("틀린 비밀번호도 401 + 보안 헤더", async () => {
    const res = await onRequest({ request: req(`Basic ${btoa("u:x")}`), env, next });
    expect(res.status).toBe(401);
    expect(res.headers.get("x-frame-options")).toBe("DENY");
  });

  it("맞으면 통과하고 같은 보안 헤더 + no-store", async () => {
    const res = await onRequest({ request: req(`Basic ${btoa("u:p")}`), env, next });
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("ok");
    expect(res.headers.get("cache-control")).toBe("no-store");
    for (const [k, v] of Object.entries(SECURITY)) expect(res.headers.get(k)).toBe(v);
  });
});
