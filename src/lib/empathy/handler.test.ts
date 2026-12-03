import { beforeEach, describe, expect, it } from "vitest";
import { resetLimitCache } from "../ratelimit/limit";
import { sqliteD1 } from "../testing/sqlite-d1";
import { EMPATHY_PER_CARD_DAY, EMPATHY_PER_NETWORK_DAY, handleEmpathy } from "./handler";

const BASE = "https://example.pages.dev/api/empathy";
const CARD = "anxiety-control-epictetus";
const OTHER = "work-overtime-kant";
const NOW = new Date("2026-12-03T03:00:00.000Z");
const published = async (card: string) => card === CARD || card === OTHER || card.startsWith("bulk-");
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request(BASE, {
    method: "POST",
    body: JSON.stringify(body),
    // 브라우저처럼 같은 출처의 Origin을 보낸다(없으면 거부, 외부 감사 2026-12-03). IP는 Cloudflare가 붙이는 헤더.
    headers: {
      "content-type": "application/json",
      origin: "https://example.pages.dev",
      "cf-connecting-ip": "203.0.113.7",
      ...headers,
    },
  });
const total = (rows: ReturnType<typeof sqliteD1>["rows"]) =>
  rows<{ n: number }>("SELECT COALESCE(SUM(count), 0) AS n FROM empathy")[0].n;

beforeEach(() => resetLimitCache());

describe("공감 API", () => {
  it("누르면 1 오르고, 조회하면 종류별 수가 나온다", async () => {
    const { db } = sqliteD1();
    await handleEmpathy(post({ card: CARD, kind: "near" }), db, published, NOW);
    const res = await handleEmpathy(post({ card: CARD, kind: "near" }), db, published, NOW);
    expect(await res.json()).toEqual({ near: 2, far: 0 });
    const get = await handleEmpathy(new Request(`${BASE}?card=${CARD}`), db, published, NOW);
    expect(await get.json()).toEqual({ near: 2, far: 0 });
  });

  it("검수 전 카드·잘못된 값은 받지 않는다", async () => {
    const { db, rows } = sqliteD1();
    expect((await handleEmpathy(post({ card: "draft-card", kind: "near" }), db, published, NOW)).status).toBe(404);
    expect((await handleEmpathy(post({ card: CARD, kind: "love" }), db, published, NOW)).status).toBe(400);
    expect((await handleEmpathy(post({ card: "<x>", kind: "near" }), db, published, NOW)).status).toBe(400);
    const badJson = new Request(BASE, { method: "POST", body: "{", headers: { origin: "https://example.pages.dev" } });
    expect((await handleEmpathy(badJson, db, published, NOW)).status).toBe(400);
    expect((await handleEmpathy(new Request(`${BASE}?card=nope`), db, published, NOW)).status).toBe(404);
    expect(total(rows)).toBe(0);
    // 잘못된 요청은 제한 횟수도 쓰지 않는다
    expect(rows("SELECT * FROM rate_limit")).toHaveLength(0);
  });

  it("다른 사이트에서 온 요청은 막는다", async () => {
    const { db, rows } = sqliteD1();
    const res = await handleEmpathy(post({ card: CARD, kind: "far" }, { origin: "https://evil.example" }), db, published, NOW);
    expect(res.status).toBe(403);
    expect(total(rows)).toBe(0);
  });

  it("Origin 헤더가 없는 요청(스크립트 반복 호출 등)도 막는다", async () => {
    const { db, rows } = sqliteD1();
    const res = await handleEmpathy(
      new Request(BASE, { method: "POST", body: JSON.stringify({ card: CARD, kind: "near" }) }),
      db,
      published,
      NOW,
    );
    expect(res.status).toBe(403);
    expect(total(rows)).toBe(0);
  });

  it("같은 회선에서 같은 카드는 하루 5번까지만 세고, 그 뒤는 429", async () => {
    const { db, rows } = sqliteD1();
    for (let i = 0; i < EMPATHY_PER_CARD_DAY; i++) {
      expect((await handleEmpathy(post({ card: CARD, kind: "near" }), db, published, NOW)).status).toBe(200);
    }
    const over = await handleEmpathy(post({ card: CARD, kind: "far" }), db, published, NOW);
    expect(over.status).toBe(429);
    expect(await over.json()).toEqual({ error: "too many" });
    expect(total(rows)).toBe(EMPATHY_PER_CARD_DAY);
    // 같은 회선의 다른 카드, 다른 회선의 같은 카드는 영향 없음
    expect((await handleEmpathy(post({ card: OTHER, kind: "near" }), db, published, NOW)).status).toBe(200);
    const otherNet = post({ card: CARD, kind: "near" }, { "cf-connecting-ip": "198.51.100.9" });
    expect((await handleEmpathy(otherNet, db, published, NOW)).status).toBe(200);
    // 한국 시간으로 다음 날이면 다시 센다
    const tomorrow = new Date("2026-12-03T15:00:00.000Z"); // 12/4 00:00 KST
    expect((await handleEmpathy(post({ card: CARD, kind: "near" }), db, published, tomorrow)).status).toBe(200);
  });

  it("IPv6는 /64 단위로 센다(주소 끝만 바꿔 피하지 못함)", async () => {
    const { db } = sqliteD1();
    for (let i = 1; i <= EMPATHY_PER_CARD_DAY; i++) {
      const req = post({ card: CARD, kind: "near" }, { "cf-connecting-ip": `2001:db8:1:2::${i.toString(16)}` });
      expect((await handleEmpathy(req, db, published, NOW)).status).toBe(200);
    }
    const req = post({ card: CARD, kind: "near" }, { "cf-connecting-ip": "2001:db8:1:2:ffff::1" });
    expect((await handleEmpathy(req, db, published, NOW)).status).toBe(429);
  });

  it("한 회선의 모든 카드 합은 하루 200번까지", async () => {
    const { db } = sqliteD1();
    for (let i = 0; i < EMPATHY_PER_NETWORK_DAY; i++) {
      expect((await handleEmpathy(post({ card: `bulk-${i}`, kind: "near" }), db, published, NOW)).status).toBe(200);
    }
    expect((await handleEmpathy(post({ card: "bulk-x", kind: "near" }), db, published, NOW)).status).toBe(429);
  });

  it("정상 사용자: 카드 여러 장을 한 번씩 누르면 모두 센다", async () => {
    const { db, rows } = sqliteD1();
    for (const card of [CARD, OTHER, "bulk-a", "bulk-b"]) {
      expect((await handleEmpathy(post({ card, kind: "far" }), db, published, NOW)).status).toBe(200);
    }
    expect(total(rows)).toBe(4);
  });

  it("GET·POST 말고는 405", async () => {
    const { db } = sqliteD1();
    expect((await handleEmpathy(new Request(BASE, { method: "DELETE" }), db, published, NOW)).status).toBe(405);
  });
});
