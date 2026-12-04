import { beforeEach, describe, expect, it } from "vitest";
import { resetLimitCache } from "../ratelimit/limit";
import { sqliteD1 } from "../testing/sqlite-d1";
import { EMPATHY_PER_CARD_DAY, EMPATHY_PER_NETWORK_DAY, EMPATHY_SURGE_10MIN, handleEmpathy, WIDE_FACTOR } from "./handler";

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

// 상한(500번)까지 실제 요청을 보내는 '양' 테스트: 요청마다 HMAC 4번 + SQL 여러 번이라 CPU를 많이 쓴다.
// 같은 SQL은 한 번만 준비하도록 고쳐(sqlite-d1.ts) 평소 0.2~0.3초지만, 다른 팀 빌드·E2E와 겹친 바쁜 컴퓨터에서도
// 기본 5초에 걸리지 않게 이 둘만 여유를 둔다(2026-12-04).
const VOLUME = { timeout: 20_000 };

describe("공감 API", () => {
  it("누르면 1 오르고, 조회하면 종류별 수가 나온다", async () => {
    const { db } = sqliteD1();
    await handleEmpathy(post({ card: CARD, kind: "near" }), db, published, { now: NOW });
    const res = await handleEmpathy(post({ card: CARD, kind: "near" }), db, published, { now: NOW });
    expect(await res.json()).toEqual({ near: 2, far: 0 });
    const get = await handleEmpathy(new Request(`${BASE}?card=${CARD}`), db, published, { now: NOW });
    expect(await get.json()).toEqual({ near: 2, far: 0 });
  });

  it("검수 전 카드·잘못된 값은 받지 않는다", async () => {
    const { db, rows } = sqliteD1();
    expect((await handleEmpathy(post({ card: "draft-card", kind: "near" }), db, published, { now: NOW })).status).toBe(404);
    expect((await handleEmpathy(post({ card: CARD, kind: "love" }), db, published, { now: NOW })).status).toBe(400);
    expect((await handleEmpathy(post({ card: "<x>", kind: "near" }), db, published, { now: NOW })).status).toBe(400);
    const badJson = new Request(BASE, { method: "POST", body: "{", headers: { origin: "https://example.pages.dev" } });
    expect((await handleEmpathy(badJson, db, published, { now: NOW })).status).toBe(400);
    expect((await handleEmpathy(new Request(`${BASE}?card=nope`), db, published, { now: NOW })).status).toBe(404);
    expect(total(rows)).toBe(0);
    // 잘못된 요청은 제한 횟수도 쓰지 않는다
    expect(rows("SELECT * FROM rate_limit")).toHaveLength(0);
  });

  it("다른 사이트에서 온 요청은 막는다", async () => {
    const { db, rows } = sqliteD1();
    const res = await handleEmpathy(post({ card: CARD, kind: "far" }, { origin: "https://evil.example" }), db, published, { now: NOW });
    expect(res.status).toBe(403);
    expect(total(rows)).toBe(0);
  });

  it("Origin 헤더가 없는 요청(스크립트 반복 호출 등)도 막는다", async () => {
    const { db, rows } = sqliteD1();
    const res = await handleEmpathy(
      new Request(BASE, { method: "POST", body: JSON.stringify({ card: CARD, kind: "near" }) }),
      db,
      published,
      { now: NOW },
    );
    expect(res.status).toBe(403);
    expect(total(rows)).toBe(0);
  });

  it("같은 회선에서 같은 카드는 하루 50번까지 세고, 그 뒤는 429", async () => {
    const { db, rows } = sqliteD1();
    for (let i = 0; i < EMPATHY_PER_CARD_DAY; i++) {
      expect((await handleEmpathy(post({ card: CARD, kind: "near" }), db, published, { now: NOW })).status).toBe(200);
    }
    const over = await handleEmpathy(post({ card: CARD, kind: "far" }), db, published, { now: NOW });
    expect(over.status).toBe(429);
    expect(await over.json()).toEqual({ error: "too many" });
    expect(total(rows)).toBe(EMPATHY_PER_CARD_DAY);
    // 같은 회선의 다른 카드, 다른 회선의 같은 카드는 영향 없음
    expect((await handleEmpathy(post({ card: OTHER, kind: "near" }), db, published, { now: NOW })).status).toBe(200);
    const otherNet = post({ card: CARD, kind: "near" }, { "cf-connecting-ip": "198.51.100.9" });
    expect((await handleEmpathy(otherNet, db, published, { now: NOW })).status).toBe(200);
    // 한국 시간으로 다음 날이면 다시 센다
    const tomorrow = new Date("2026-12-03T15:00:00.000Z"); // 12/4 00:00 KST
    expect((await handleEmpathy(post({ card: CARD, kind: "near" }), db, published, { now: tomorrow })).status).toBe(200);
  });

  it("IPv6는 /56 단위로 센다(그 안에서 주소를 바꿔 피하지 못함)", async () => {
    const { db } = sqliteD1();
    for (let i = 0; i < EMPATHY_PER_CARD_DAY; i++) {
      // 2001:db8:1:200::/56 안의 서로 다른 /64
      const req = post({ card: CARD, kind: "near" }, { "cf-connecting-ip": `2001:db8:1:2${(i % 256).toString(16).padStart(2, "0")}::1` });
      expect((await handleEmpathy(req, db, published, { now: NOW })).status).toBe(200);
    }
    const req = post({ card: CARD, kind: "near" }, { "cf-connecting-ip": "2001:db8:1:2ff:ffff::1" });
    expect((await handleEmpathy(req, db, published, { now: NOW })).status).toBe(429);
    // 옆 /56은 따로 센다
    const next = post({ card: CARD, kind: "near" }, { "cf-connecting-ip": "2001:db8:1:300::1" });
    expect((await handleEmpathy(next, db, published, { now: NOW })).status).toBe(200);
  });

  it("IPv6 /48 하나를 /56으로 쪼개 써도 같은 카드는 /48 전체 500번에서 막힌다", VOLUME, async () => {
    const { db } = sqliteD1();
    const wideMax = EMPATHY_PER_CARD_DAY * WIDE_FACTOR;
    for (let i = 0; i < wideMax; i++) {
      const sub = Math.floor(i / EMPATHY_PER_CARD_DAY); // /56마다 50번씩
      const req = post({ card: CARD, kind: "near" }, { "cf-connecting-ip": `2001:db8:7:${sub.toString(16)}00::1` });
      expect((await handleEmpathy(req, db, published, { now: NOW })).status).toBe(200);
    }
    const req = post({ card: CARD, kind: "near" }, { "cf-connecting-ip": "2001:db8:7:ff00::1" });
    expect((await handleEmpathy(req, db, published, { now: NOW })).status).toBe(429);
  });

  it("한 회선의 모든 카드 합은 하루 500번까지", VOLUME, async () => {
    const { db } = sqliteD1();
    for (let i = 0; i < EMPATHY_PER_NETWORK_DAY; i++) {
      expect((await handleEmpathy(post({ card: `bulk-${i}`, kind: "near" }), db, published, { now: NOW })).status).toBe(200);
    }
    expect((await handleEmpathy(post({ card: "bulk-x", kind: "near" }), db, published, { now: NOW })).status).toBe(429);
  });

  it("정상 사용자: 카드 여러 장을 한 번씩 누르면 모두 센다", async () => {
    const { db, rows } = sqliteD1();
    for (const card of [CARD, OTHER, "bulk-a", "bulk-b"]) {
      expect((await handleEmpathy(post({ card, kind: "far" }), db, published, { now: NOW })).status).toBe(200);
    }
    expect(total(rows)).toBe(4);
  });

  it("어드민 집계: 통과·막힘 횟수와 급증한 카드를 숫자로만 남긴다", async () => {
    const { db, rows } = sqliteD1();
    for (let i = 0; i < EMPATHY_PER_CARD_DAY + 2; i++) {
      await handleEmpathy(post({ card: CARD, kind: "near" }), db, published, { now: NOW });
    }
    // 막힘 집계는 첫 막힘만 바로 쓰고, 나머지는 1분 뒤 다음 막힘 때 묶어 쓴다
    await handleEmpathy(post({ card: CARD, kind: "near" }), db, published, { now: new Date(NOW.getTime() + 61_000) });
    const stats = rows<{ name: string; n: number }>("SELECT name, n FROM rate_stats ORDER BY name");
    expect(stats).toEqual([
      { name: "empathy:card", n: 3 },
      { name: "empathy:ok", n: EMPATHY_PER_CARD_DAY },
      { name: `surge:${CARD}`, n: 1 }, // 10분 안에 30번 넘게 → 한 번만 기록
    ]);
    expect(EMPATHY_SURGE_10MIN).toBeLessThan(EMPATHY_PER_CARD_DAY);
  });

  it("GET·POST 말고는 405", async () => {
    const { db } = sqliteD1();
    expect((await handleEmpathy(new Request(BASE, { method: "DELETE" }), db, published, { now: NOW })).status).toBe(405);
  });

  it("미리보기(readOnly)는 누른 것처럼 수를 돌려주지만 D1에는 아무것도 쓰지 않는다", async () => {
    const { db, writes } = sqliteD1();
    await handleEmpathy(post({ card: CARD, kind: "near" }), db, published, { now: NOW });
    const before = writes();
    const res = await handleEmpathy(post({ card: CARD, kind: "near" }), db, published, { now: NOW, readOnly: true });
    expect(await res.json()).toEqual({ near: 2, far: 0 });
    expect(writes()).toBe(before);
    const get = await handleEmpathy(new Request(`${BASE}?card=${CARD}`), db, published, { now: NOW, readOnly: true });
    expect(await get.json()).toEqual({ near: 1, far: 0 });
  });

  it("막힌 요청·Origin 거부 요청은 D1에 쓰지 않는다(막힘 집계 첫 1번만)", async () => {
    const { db, writes } = sqliteD1();
    for (let i = 0; i < EMPATHY_PER_CARD_DAY; i++) await handleEmpathy(post({ card: CARD, kind: "near" }), db, published, { now: NOW });
    const before = writes();
    for (let i = 0; i < 100; i++) {
      expect((await handleEmpathy(post({ card: CARD, kind: "near" }), db, published, { now: NOW })).status).toBe(429);
    }
    expect(writes()).toBe(before + 1);
    for (let i = 0; i < 20; i++) {
      const res = await handleEmpathy(post({ card: CARD, kind: "far" }, { origin: "https://evil.example" }), db, published, { now: NOW });
      expect(res.status).toBe(403);
    }
    expect(writes()).toBe(before + 1);
  });
});
