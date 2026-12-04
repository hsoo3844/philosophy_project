import { beforeEach, describe, expect, it } from "vitest";
import { resetLimitCache } from "../ratelimit/limit";
import { sqliteD1 } from "../testing/sqlite-d1";
import { FEEDBACK_PER_NETWORK_DAY, FEEDBACK_PER_SITE_DAY, FEEDBACK_PER_WIDE_DAY, handleFeedback } from "./handler";

type Row = { id: number; created_at: string; page: string; body: string };

const BASE = "https://example.pages.dev/api/feedback";
const NOW = new Date("2026-12-03T00:00:00.000Z");
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request(BASE, {
    method: "POST",
    body: JSON.stringify(body),
    headers: {
      "content-type": "application/json",
      origin: "https://example.pages.dev",
      "cf-connecting-ip": "203.0.113.7",
      ...headers,
    },
  });

/** 실제 SQLite(마이그레이션 적용)에 미리 의견을 넣어 둔다. */
function setup(initial: Omit<Row, "id">[] = []) {
  const d = sqliteD1();
  for (const r of initial) {
    void d.db.prepare("INSERT INTO feedback (created_at, page, body) VALUES (?, ?, ?)").bind(r.created_at, r.page, r.body).run();
  }
  return { db: d.db, rows: () => d.rows<Row>("SELECT * FROM feedback ORDER BY id"), raw: d.rows };
}

beforeEach(() => resetLimitCache());

describe("의견 API", () => {
  it("의견·화면·시각만 저장한다", async () => {
    const { db, rows } = setup();
    const res = await handleFeedback(post({ body: "  카드가 읽기 좋아요.\r\n고마워요  ", page: "/result/seneca/" }), db, { now: NOW });
    expect(res.status).toBe(201);
    expect(rows()).toEqual([{ id: 1, created_at: NOW.toISOString(), page: "/result/seneca/", body: "카드가 읽기 좋아요.\n고마워요" }]);
  });

  it("화면 값이 이상하면 비워서 저장한다(#a= 등이 섞이지 않게)", async () => {
    const { db, rows } = setup();
    await handleFeedback(post({ body: "테스트 결과가 신기해요", page: "/result/seneca/#a=abc&n=나" }), db, { now: NOW });
    await handleFeedback(post({ body: "영역을 골라 보냅니다", page: "area:test" }), db, { now: NOW });
    expect(rows().map((r) => r.page)).toEqual(["", "area:test"]);
  });

  it("'새 질문 제안'은 같은 칸에 그대로 저장하고, 모르는 항목은 비운다", async () => {
    const { db, rows } = setup();
    await handleFeedback(post({ body: "이별한 뒤 다시 연락해도 될까?", page: "area:idea" }), db, { now: NOW });
    await handleFeedback(post({ body: "모르는 항목으로 보냅니다", page: "area:secret" }), db, { now: NOW });
    expect(rows().map((r) => r.page)).toEqual(["area:idea", ""]);
    expect(Object.keys(rows()[0]).sort()).toEqual(["body", "created_at", "id", "page"]);
  });

  it("너무 짧거나 같은 글자 반복, 1000자 초과는 거부한다", async () => {
    const { db, rows } = setup();
    expect((await handleFeedback(post({ body: "좋아요" }), db, { now: NOW })).status).toBe(400);
    expect((await handleFeedback(post({ body: "ㅋㅋㅋㅋㅋㅋㅋㅋ" }), db, { now: NOW })).status).toBe(400);
    expect((await handleFeedback(post({ body: "가".repeat(500) + "나다" + "라".repeat(499) }), db, { now: NOW })).status).toBe(400);
    expect((await handleFeedback(post({ body: 3 }), db, { now: NOW })).status).toBe(400);
    const badJson = new Request(BASE, { method: "POST", body: "{", headers: { origin: "https://example.pages.dev" } });
    expect((await handleFeedback(badJson, db, { now: NOW })).status).toBe(400);
    expect(rows()).toHaveLength(0);
    const ok = await handleFeedback(post({ body: "가나다" + "라".repeat(997) }), db, { now: NOW });
    expect(ok.status).toBe(201);
  });

  it("최근 7일 안의 같은 내용은 거부하고, 그보다 오래되면 받는다", async () => {
    const { db } = setup([{ created_at: "2026-12-01T00:00:00.000Z", page: "", body: "같은 의견입니다" }]);
    const dup = await handleFeedback(post({ body: "같은 의견입니다" }), db, { now: NOW });
    expect(dup.status).toBe(409);
    expect(await dup.json()).toEqual({ error: "duplicate" });
    const later = await handleFeedback(post({ body: "같은 의견입니다" }), db, { now: new Date("2026-12-20T00:00:00.000Z") });
    expect(later.status).toBe(201);
  });

  it("한 회선은 하루 10건까지. 넘어도 다른 사람은 그대로 보낼 수 있다", async () => {
    const { db, rows } = setup();
    for (let i = 0; i < FEEDBACK_PER_NETWORK_DAY; i++) {
      expect((await handleFeedback(post({ body: `반복해서 보내는 의견 ${i}` }), db, { now: NOW })).status).toBe(201);
    }
    const over = await handleFeedback(post({ body: "열한 번째 의견입니다" }), db, { now: NOW });
    expect(over.status).toBe(429);
    expect(await over.json()).toEqual({ error: "too many" });
    const other = await handleFeedback(post({ body: "다른 사람의 의견입니다" }, { "cf-connecting-ip": "198.51.100.9" }), db, { now: NOW });
    expect(other.status).toBe(201);
    expect(rows()).toHaveLength(FEEDBACK_PER_NETWORK_DAY + 1);
  });

  it("IPv6 /48을 /56으로 쪼개 보내도 /48 전체 하루 50건에서 막히고, 다른 사람은 보낼 수 있다", async () => {
    const { db, raw } = setup();
    for (let i = 0; i < FEEDBACK_PER_WIDE_DAY; i++) {
      const sub = Math.floor(i / FEEDBACK_PER_NETWORK_DAY);
      const res = await handleFeedback(post({ body: `쪼개서 보내는 의견 ${i}` }, { "cf-connecting-ip": `2001:db8:9:${sub.toString(16)}00::1` }), db, { now: NOW });
      expect(res.status).toBe(201);
    }
    const over = await handleFeedback(post({ body: "한 번 더 보내는 의견" }, { "cf-connecting-ip": "2001:db8:9:ff00::1" }), db, { now: NOW });
    expect(over.status).toBe(429);
    expect((await handleFeedback(post({ body: "다른 사람의 의견입니다" }), db, { now: NOW })).status).toBe(201);
    expect(raw("SELECT name, n FROM rate_stats ORDER BY name")).toEqual([
      { name: "feedback:network-wide", n: 1 },
      { name: "feedback:ok", n: FEEDBACK_PER_WIDE_DAY + 1 },
    ]);
  });

  it("저장 공간 안전판: 사이트 전체 최근 24시간 1000건이 넘으면 잠시 거부한다", async () => {
    const recent = Array.from({ length: FEEDBACK_PER_SITE_DAY }, (_, i) => ({
      created_at: "2026-12-02T12:00:00.000Z",
      page: "",
      body: `의견 번호 ${i}`,
    }));
    const { db } = setup(recent);
    const res = await handleFeedback(post({ body: "새 의견입니다" }), db, { now: NOW });
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: "busy" });
    // 24시간이 지나면 다시 받는다
    expect((await handleFeedback(post({ body: "새 의견입니다" }), db, { now: new Date("2026-12-03T13:00:00.000Z") })).status).toBe(201);
  });

  it("1년 지난 의견은 새 의견을 받을 때 지운다", async () => {
    const { db, rows } = setup([{ created_at: "2025-11-01T00:00:00.000Z", page: "", body: "아주 오래된 의견" }]);
    await handleFeedback(post({ body: "새로 온 의견입니다" }), db, { now: NOW });
    expect(rows().map((r) => r.body)).toEqual(["새로 온 의견입니다"]);
  });

  it("숨은 칸이 채워진 봇 요청은 저장하지 않고 성공처럼 답한다", async () => {
    const { db, rows } = setup();
    const res = await handleFeedback(post({ body: "스팸 광고 문구입니다", website: "http://spam" }), db, { now: NOW });
    expect(res.status).toBe(201);
    expect(rows()).toHaveLength(0);
  });

  it("다른 사이트·Origin 없는 요청·GET·큰 요청은 막는다", async () => {
    const { db, rows } = setup();
    expect((await handleFeedback(post({ body: "다른 사이트에서 보냄" }, { origin: "https://evil.example" }), db, { now: NOW })).status).toBe(403);
    const noOrigin = new Request(BASE, { method: "POST", body: JSON.stringify({ body: "Origin 없이 보냄" }) });
    expect((await handleFeedback(noOrigin, db, { now: NOW })).status).toBe(403);
    expect((await handleFeedback(new Request(BASE), db, { now: NOW })).status).toBe(405);
    expect((await handleFeedback(post({ body: "크다" }, { "content-length": "9000" }), db, { now: NOW })).status).toBe(413);
    expect(rows()).toHaveLength(0);
  });

  it("미리보기(readOnly)는 받은 것처럼 답하지만 D1에는 아무것도 쓰지 않는다", async () => {
    const d = sqliteD1();
    const res = await handleFeedback(post({ body: "미리보기에서 보낸 의견" }), d.db, { now: NOW, readOnly: true });
    expect(res.status).toBe(201);
    expect(d.writes()).toBe(0);
    expect((await handleFeedback(post({ body: "ㅋ" }), d.db, { now: NOW, readOnly: true })).status).toBe(400);
  });
});
