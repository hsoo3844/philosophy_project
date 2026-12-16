import { beforeEach, describe, expect, it } from "vitest";
import { TIMING_RETENTION_DAYS, resetLimitCache } from "../ratelimit/limit";
import { sqliteD1 } from "../testing/sqlite-d1";
import { timingBodies } from "./client";
import { TIMING_PER_NETWORK_DAY, handleTiming } from "./handler";
import { TIMING_MAX_BYTES, TIMING_MAX_ITEMS, type TimingItem } from "./schema";

const BASE = "https://example.pages.dev/api/timing";
const NOW = new Date("2026-12-09T03:00:00.000Z"); // 한국 시간 12/9 12:00
const RUN = "0123456789abcdef";
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request(BASE, {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers: { "content-type": "text/plain;charset=UTF-8", origin: "https://example.pages.dev", "cf-connecting-ip": "203.0.113.7", ...headers },
  });
const q = (t: string, pos: number): TimingItem => ({ e: "question_time", t, ms: 4200, pos, changes: 1, revisit: false });

beforeEach(() => resetLimitCache());

describe("시간 기록 API(/api/timing, 12/9)", () => {
  it("묶음을 한국 날짜와 함께 저장, run은 문항·테스트 행에만(화면 시간 행에는 안 붙음)", async () => {
    const d = sqliteD1();
    const body = { run: RUN, items: [q("t1", 1), { e: "test_complete", t: "full", ms: 300000 }, { e: "page_time", t: "result", ms: 51000, scroll: 75 }] };
    expect((await handleTiming(post(body), d.db, { now: NOW })).status).toBe(204);
    expect(d.rows("SELECT * FROM timing_log ORDER BY event")).toEqual([
      { day: "2026-12-09", event: "page_time", target: "result", ms: 51000, run: null, pos: null, changes: null, revisit: null, scroll: 75 },
      { day: "2026-12-09", event: "question_time", target: "t1", ms: 4200, run: RUN, pos: 1, changes: 1, revisit: 0, scroll: null },
      { day: "2026-12-09", event: "test_complete", target: "full", ms: 300000, run: RUN, pos: null, changes: null, revisit: null, scroll: null },
    ]);
  });

  it("Origin 없거나 다르면 403, GET 405 — 저장 안 함", async () => {
    const d = sqliteD1();
    const ok = { items: [q("t1", 1)] };
    expect((await handleTiming(post(ok, { origin: "https://evil.example" }), d.db, { now: NOW })).status).toBe(403);
    expect((await handleTiming(new Request(BASE, { method: "POST", body: JSON.stringify(ok) }), d.db, { now: NOW })).status).toBe(403);
    expect((await handleTiming(new Request(BASE), d.db, { now: NOW })).status).toBe(405);
    expect(d.rows("SELECT * FROM timing_log")).toEqual([]);
  });

  it("4KB 넘으면 413(content-length·실제 길이 둘 다)", async () => {
    const d = sqliteD1();
    expect((await handleTiming(post({ items: [q("t1", 1)] }, { "content-length": "5000" }), d.db, { now: NOW })).status).toBe(413);
    const big = JSON.stringify({ items: [q("t1", 1)], pad: "x".repeat(TIMING_MAX_BYTES) });
    expect((await handleTiming(post(big, { "content-length": "10" }), d.db, { now: NOW })).status).toBe(413);
    expect(d.rows("SELECT * FROM timing_log")).toEqual([]);
  });

  it("값 검사: 모르는 이벤트·없는 문항 id·범위 밖 ms·모르는 칸(답 내용 등)·잘못된 run은 400", async () => {
    const d = sqliteD1();
    const bad: unknown[] = [
      "{",
      { items: [] },
      { items: [{ e: "card_open", t: "x", ms: 1 }] },
      { items: [q("t999", 1)] },
      { items: [{ ...q("t1", 1), ms: 1_800_001 }] },
      { items: [{ ...q("t1", 1), ms: -1 }] },
      { items: [{ ...q("t1", 1), answer: "a" }] },
      { items: [{ e: "page_time", t: "admin", ms: 1 }] },
      { items: [{ e: "page_time", t: "result", ms: 1, scroll: 33 }] },
      { run: "nickname", items: [q("t1", 1)] },
      { items: [q("t1", 1)], nickname: "나" },
      { items: Array.from({ length: TIMING_MAX_ITEMS + 1 }, () => ({ e: "page_time", t: "home", ms: 1 })) },
    ];
    for (const b of bad) expect((await handleTiming(post(b), d.db, { now: NOW })).status, JSON.stringify(b).slice(0, 80)).toBe(400);
    expect(d.rows("SELECT * FROM timing_log")).toEqual([]);
  });

  it("미리보기(readOnly)는 204로 답하지만 D1에는 아무것도 쓰지 않는다", async () => {
    const d = sqliteD1();
    expect((await handleTiming(post({ items: [q("t1", 1)] }), d.db, { now: NOW, readOnly: true })).status).toBe(204);
    expect(d.rows("SELECT * FROM timing_log")).toEqual([]);
    expect(d.rows("SELECT * FROM rate_limit")).toEqual([]);
  });

  it("한 회선이 하루 상한을 넘으면 저장하지 않고 204, 다른 회선은 저장", async () => {
    const d = sqliteD1();
    const one = { items: [{ e: "page_time", t: "home", ms: 1000 }] };
    for (let i = 0; i < TIMING_PER_NETWORK_DAY + 3; i++) expect((await handleTiming(post(one), d.db, { now: NOW })).status).toBe(204);
    await handleTiming(post(one, { "cf-connecting-ip": "198.51.100.2" }), d.db, { now: NOW });
    expect(d.rows("SELECT COUNT(*) AS n FROM timing_log")).toEqual([{ n: TIMING_PER_NETWORK_DAY + 1 }]);
  });

  it("이지선다(12/16): 카드 시간·완주(결말 id)·결말 화면 시간을 같은 표에, 고른 쪽·닉네임은 없음", async () => {
    const d = sqliteD1();
    const body = {
      run: RUN,
      items: [
        { e: "question_time", t: "q1", ms: 3100, pos: 1, changes: 0, revisit: false },
        { e: "question_time", t: "q4a", ms: 5200, pos: 4, changes: 0, revisit: true },
        { e: "test_complete", t: "quick:lean-stoic-epicurean", ms: 98000 },
        { e: "page_time", t: "quick_result", ms: 40000, scroll: 50 },
      ],
    };
    expect((await handleTiming(post(body), d.db, { now: NOW })).status).toBe(204);
    expect(d.rows("SELECT event, target, ms, run, pos, changes, revisit, scroll FROM timing_log ORDER BY event, target")).toEqual([
      { event: "page_time", target: "quick_result", ms: 40000, run: null, pos: null, changes: null, revisit: null, scroll: 50 },
      { event: "question_time", target: "q1", ms: 3100, run: RUN, pos: 1, changes: 0, revisit: 0, scroll: null },
      { event: "question_time", target: "q4a", ms: 5200, run: RUN, pos: 4, changes: 0, revisit: 1, scroll: null },
      { event: "test_complete", target: "quick:lean-stoic-epicurean", ms: 98000, run: RUN, pos: null, changes: null, revisit: null, scroll: null },
    ]);
  });

  it("이지선다 값 검사: 없는 카드·없는 결말·고른 쪽 칸은 400", async () => {
    const d = sqliteD1();
    const card = { e: "question_time", t: "q1", ms: 1, pos: 1, changes: 0, revisit: false };
    const bad: unknown[] = [
      { items: [{ ...card, t: "q99" }] },
      { items: [{ ...card, side: "yes" }] },
      { items: [{ e: "test_complete", t: "quick:", ms: 1 }] },
      { items: [{ e: "test_complete", t: "quick:no-such-ending", ms: 1 }] },
      { items: [{ e: "test_complete", t: "quick:lean-stoic-epicurean", ms: 1, nickname: "나" }] },
      { items: [{ e: "page_time", t: "quick", ms: 1 }] },
    ];
    for (const b of bad) expect((await handleTiming(post(b), d.db, { now: NOW })).status, JSON.stringify(b).slice(0, 80)).toBe(400);
    expect(d.rows("SELECT * FROM timing_log")).toEqual([]);
  });

  it(`${TIMING_RETENTION_DAYS}일 지난 행은 그날 첫 쓰기 요청의 정리에서 지운다`, async () => {
    const d = sqliteD1();
    const old = (day: string) => d.db.prepare("INSERT INTO timing_log (day, event, target, ms) VALUES (?, 'page_time', 'home', 1)").bind(day).run();
    await old("2026-09-09"); // 91일 전
    await old("2026-09-10"); // 90일 전(남김)
    await handleTiming(post({ items: [{ e: "page_time", t: "home", ms: 1 }] }), d.db, { now: NOW });
    expect(d.rows<{ day: string }>("SELECT day FROM timing_log ORDER BY day").map((r) => r.day)).toEqual(["2026-09-10", "2026-12-09"]);
  });
});

describe("보낼 본문 나누기(timingBodies)", () => {
  it("40개·4KB 이하로 나누고 run을 묶음마다 붙인다", () => {
    const items = Array.from({ length: 29 }, (_, i) => q(`t${i + 1}`, i + 1));
    const one = timingBodies(items, RUN);
    expect(one).toHaveLength(1);
    expect(one[0].length).toBeLessThanOrEqual(TIMING_MAX_BYTES);
    expect(JSON.parse(one[0]).run).toBe(RUN);
    const many = timingBodies(Array.from({ length: 90 }, (_, i) => q("t1", i + 1)));
    expect(many.length).toBeGreaterThanOrEqual(3);
    for (const b of many) {
      const p = JSON.parse(b) as { items: unknown[]; run?: string };
      expect(p.items.length).toBeLessThanOrEqual(TIMING_MAX_ITEMS);
      expect(b.length).toBeLessThanOrEqual(TIMING_MAX_BYTES);
      expect(p.run).toBeUndefined();
    }
    expect(many.reduce((n, b) => n + (JSON.parse(b) as { items: unknown[] }).items.length, 0)).toBe(90);
    expect(timingBodies([])).toEqual([]);
  });
});
