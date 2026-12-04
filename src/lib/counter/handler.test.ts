import { beforeEach, describe, expect, it } from "vitest";
import { resetLimitCache } from "../ratelimit/limit";
import { sqliteD1 } from "../testing/sqlite-d1";
import { COUNT_PER_NETWORK_DAY, QUESTION_VIEWS_PER_NETWORK_DAY, handleCount, isCountName, isQuestionViewName } from "./handler";

const BASE = "https://example.pages.dev/api/count";
const NOW = new Date("2026-12-04T15:30:00.000Z"); // 한국 시간 12/5 00:30
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request(BASE, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json", origin: "https://example.pages.dev", "cf-connecting-ip": "203.0.113.7", ...headers },
  });

beforeEach(() => resetLimitCache());

describe("하루 합계 카운터 API(결정 9-c)", () => {
  it("한국 날짜·이름별 숫자 하나만 늘린다(누구인지 저장 안 함)", async () => {
    const d = sqliteD1();
    for (let i = 0; i < 3; i++) expect((await handleCount(post({ name: "test_complete" }), d.db, { now: NOW })).status).toBe(204);
    await handleCount(post({ name: "image_save" }), d.db, { now: NOW });
    expect(d.rows("SELECT * FROM daily_count ORDER BY name")).toEqual([
      { day: "2026-12-05", name: "image_save", n: 1 },
      { day: "2026-12-05", name: "test_complete", n: 3 },
    ]);
  });

  it("Origin 없거나 다르면 403, 모르는 이름·깨진 JSON은 400, GET은 405 — 세지 않음", async () => {
    const d = sqliteD1();
    expect((await handleCount(post({ name: "test_complete" }, { origin: "https://evil.example" }), d.db, { now: NOW })).status).toBe(403);
    const noOrigin = new Request(BASE, { method: "POST", body: JSON.stringify({ name: "test_complete" }) });
    expect((await handleCount(noOrigin, d.db, { now: NOW })).status).toBe(403);
    expect((await handleCount(post({ name: "nickname:나" }), d.db, { now: NOW })).status).toBe(400);
    const bad = new Request(BASE, { method: "POST", body: "{", headers: { origin: "https://example.pages.dev" } });
    expect((await handleCount(bad, d.db, { now: NOW })).status).toBe(400);
    expect((await handleCount(new Request(BASE), d.db, { now: NOW })).status).toBe(405);
    expect(d.rows("SELECT * FROM daily_count")).toEqual([]);
  });

  it("한 회선이 하루 상한을 넘으면 더 세지 않고(204), 다른 회선은 그대로 센다", async () => {
    const d = sqliteD1();
    for (let i = 0; i < COUNT_PER_NETWORK_DAY + 5; i++) await handleCount(post({ name: "result_share" }), d.db, { now: NOW });
    await handleCount(post({ name: "result_share" }, { "cf-connecting-ip": "198.51.100.2" }), d.db, { now: NOW });
    expect(d.rows("SELECT n FROM daily_count")).toEqual([{ n: COUNT_PER_NETWORK_DAY + 1 }]);
    const blocked = () => d.rows<{ name: string; n: number }>("SELECT name, n FROM rate_stats").find((r) => r.name === "count:network")?.n;
    // 막힘 집계는 첫 막힘만 바로 쓰고 나머지는 1분 뒤 묶어 쓴다(막힌 요청마다 D1에 쓰지 않음)
    expect(blocked()).toBe(1);
    await handleCount(post({ name: "result_share" }), d.db, { now: new Date(NOW.getTime() + 61_000) });
    expect(blocked()).toBe(6);
  });

  it("이름 검사", () => {
    expect(isCountName("test_complete")).toBe(true);
    expect(isCountName("share")).toBe(false);
    expect(isCountName(1)).toBe(false);
  });

  it("미리보기(readOnly)는 204로 답하지만 D1에는 아무것도 쓰지 않는다", async () => {
    const d = sqliteD1();
    expect((await handleCount(post({ name: "test_complete" }), d.db, { now: NOW, readOnly: true })).status).toBe(204);
    expect(d.writes()).toBe(0);
  });
  it("질문 열람(12/4): topics.json에 있는 질문 id만 'q:<id>'로 세고, 상한은 질문을 모두 합쳐 한 회선 하루 한도", async () => {
    const d = sqliteD1();
    expect(isQuestionViewName("q:work-meaning")).toBe(true);
    expect(isQuestionViewName("q:no-such-question")).toBe(false);
    expect((await handleCount(post({ name: "q:no-such-question" }), d.db, { now: NOW })).status).toBe(400);
    await handleCount(post({ name: "q:work-meaning" }), d.db, { now: NOW });
    await handleCount(post({ name: "q:work-meaning" }), d.db, { now: NOW });
    await handleCount(post({ name: "q:life-death" }), d.db, { now: NOW });
    expect(d.rows("SELECT * FROM daily_count ORDER BY name")).toEqual([
      { day: "2026-12-05", name: "q:life-death", n: 1 },
      { day: "2026-12-05", name: "q:work-meaning", n: 2 },
    ]);
    for (let i = 3; i < QUESTION_VIEWS_PER_NETWORK_DAY + 5; i++) await handleCount(post({ name: "q:life-human" }), d.db, { now: NOW });
    const total = d.rows("SELECT SUM(n) AS n FROM daily_count WHERE name LIKE 'q:%'") as { n: number }[];
    expect(total[0].n).toBe(QUESTION_VIEWS_PER_NETWORK_DAY);
  });
});
