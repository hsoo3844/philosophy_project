import { describe, expect, it } from "vitest";
import { handleFeedback, type FeedbackDb } from "./handler";

type Row = { id: number; created_at: string; page: string; body: string };

/** feedback 테이블을 흉내 내는 가짜 D1. 핸들러가 쓰는 SQL 네 가지만 처리한다. */
function fakeDb(initial: Row[] = []) {
  const rows: Row[] = [...initial];
  const db: FeedbackDb = {
    prepare(sql: string) {
      let args: unknown[] = [];
      const stmt = {
        bind(...v: unknown[]) {
          args = v;
          return stmt;
        },
        async all<T>() {
          if (sql.includes("body = ?")) {
            const [body, since] = args as [string, string];
            return { results: [{ n: rows.filter((r) => r.body === body && r.created_at > since).length }] as T[] };
          }
          if (sql.startsWith("SELECT COUNT")) {
            const [since] = args as [string];
            return { results: [{ n: rows.filter((r) => r.created_at > since).length }] as T[] };
          }
          throw new Error(sql);
        },
        async run() {
          if (sql.startsWith("DELETE")) {
            const [before] = args as [string];
            for (let i = rows.length - 1; i >= 0; i--) if (rows[i].created_at < before) rows.splice(i, 1);
            return;
          }
          if (sql.startsWith("INSERT")) {
            const [created_at, page, body] = args as [string, string, string];
            rows.push({ id: rows.length + 1, created_at, page, body });
            return;
          }
          throw new Error(sql);
        },
      };
      return stmt;
    },
  };
  return { db, rows };
}

const BASE = "https://example.pages.dev/api/feedback";
const NOW = new Date("2026-12-03T00:00:00.000Z");
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request(BASE, { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json", ...headers } });

describe("의견 API", () => {
  it("의견·화면·시각만 저장한다", async () => {
    const { db, rows } = fakeDb();
    const res = await handleFeedback(post({ body: "  카드가 읽기 좋아요.\r\n고마워요  ", page: "/result/seneca/" }), db, NOW);
    expect(res.status).toBe(201);
    expect(rows).toEqual([{ id: 1, created_at: NOW.toISOString(), page: "/result/seneca/", body: "카드가 읽기 좋아요.\n고마워요" }]);
  });

  it("화면 값이 이상하면 비워서 저장한다(#a= 등이 섞이지 않게)", async () => {
    const { db, rows } = fakeDb();
    await handleFeedback(post({ body: "테스트 결과가 신기해요", page: "/result/seneca/#a=abc&n=나" }), db, NOW);
    await handleFeedback(post({ body: "영역을 골라 보냅니다", page: "area:test" }), db, NOW);
    expect(rows.map((r) => r.page)).toEqual(["", "area:test"]);
  });

  it("'새 질문 제안'은 같은 칸에 그대로 저장하고, 모르는 항목은 비운다", async () => {
    const { db, rows } = fakeDb();
    await handleFeedback(post({ body: "이별한 뒤 다시 연락해도 될까?", page: "area:idea" }), db, NOW);
    await handleFeedback(post({ body: "모르는 항목으로 보냅니다", page: "area:secret" }), db, NOW);
    expect(rows.map((r) => r.page)).toEqual(["area:idea", ""]);
    expect(Object.keys(rows[0]).sort()).toEqual(["body", "created_at", "id", "page"]);
  });

  it("너무 짧거나 같은 글자 반복, 1000자 초과는 거부한다", async () => {
    const { db, rows } = fakeDb();
    expect((await handleFeedback(post({ body: "좋아요" }), db, NOW)).status).toBe(400);
    expect((await handleFeedback(post({ body: "ㅋㅋㅋㅋㅋㅋㅋㅋ" }), db, NOW)).status).toBe(400);
    expect((await handleFeedback(post({ body: "가".repeat(500) + "나다" + "라".repeat(499) }), db, NOW)).status).toBe(400);
    expect((await handleFeedback(post({ body: 3 }), db, NOW)).status).toBe(400);
    expect((await handleFeedback(new Request(BASE, { method: "POST", body: "{" }), db, NOW)).status).toBe(400);
    expect(rows).toHaveLength(0);
    const ok = await handleFeedback(post({ body: "가나다" + "라".repeat(997) }), db, NOW);
    expect(ok.status).toBe(201);
  });

  it("최근 7일 안의 같은 내용은 거부하고, 그보다 오래되면 받는다", async () => {
    const { db } = fakeDb([{ id: 1, created_at: "2026-12-01T00:00:00.000Z", page: "", body: "같은 의견입니다" }]);
    const dup = await handleFeedback(post({ body: "같은 의견입니다" }), db, NOW);
    expect(dup.status).toBe(409);
    expect(await dup.json()).toEqual({ error: "duplicate" });
    const later = await handleFeedback(post({ body: "같은 의견입니다" }), db, new Date("2026-12-20T00:00:00.000Z"));
    expect(later.status).toBe(201);
  });

  it("1분에 30건을 넘으면 잠시 거부한다", async () => {
    const recent = Array.from({ length: 30 }, (_, i) => ({ id: i + 1, created_at: "2026-12-02T23:59:30.000Z", page: "", body: `의견 번호 ${i}` }));
    const { db } = fakeDb(recent);
    expect((await handleFeedback(post({ body: "새 의견입니다" }), db, NOW)).status).toBe(429);
  });

  it("1년 지난 의견은 새 의견을 받을 때 지운다", async () => {
    const { db, rows } = fakeDb([{ id: 1, created_at: "2025-11-01T00:00:00.000Z", page: "", body: "아주 오래된 의견" }]);
    await handleFeedback(post({ body: "새로 온 의견입니다" }), db, NOW);
    expect(rows.map((r) => r.body)).toEqual(["새로 온 의견입니다"]);
  });

  it("숨은 칸이 채워진 봇 요청은 저장하지 않고 성공처럼 답한다", async () => {
    const { db, rows } = fakeDb();
    const res = await handleFeedback(post({ body: "스팸 광고 문구입니다", website: "http://spam" }), db, NOW);
    expect(res.status).toBe(201);
    expect(rows).toHaveLength(0);
  });

  it("다른 사이트에서 온 요청·GET·큰 요청은 막는다", async () => {
    const { db, rows } = fakeDb();
    expect((await handleFeedback(post({ body: "다른 사이트에서 보냄" }, { origin: "https://evil.example" }), db, NOW)).status).toBe(403);
    expect((await handleFeedback(new Request(BASE), db, NOW)).status).toBe(405);
    expect((await handleFeedback(post({ body: "크다" }, { "content-length": "9000" }), db, NOW)).status).toBe(413);
    expect(rows).toHaveLength(0);
  });
});
