import { describe, expect, it } from "vitest";
import { handleEmpathy, type EmpathyDb } from "./handler";

/** empathy 테이블을 흉내 내는 가짜 D1. 핸들러가 쓰는 SQL 두 가지만 처리한다. */
function fakeDb() {
  const rows = new Map<string, number>();
  const db: EmpathyDb = {
    prepare(sql: string) {
      let args: unknown[] = [];
      const stmt = {
        bind(...v: unknown[]) {
          args = v;
          return stmt;
        },
        async all<T>() {
          const [card] = args as [string];
          const results = [...rows]
            .filter(([k]) => k.startsWith(`${card}|`))
            .map(([k, count]) => ({ kind: k.split("|")[1], count }));
          return { results: results as T[] };
        },
        async run() {
          if (!sql.startsWith("INSERT")) throw new Error(sql);
          const key = `${args[0]}|${args[1]}`;
          rows.set(key, (rows.get(key) ?? 0) + 1);
        },
      };
      return stmt;
    },
  };
  return { db, rows };
}

const BASE = "https://example.pages.dev/api/empathy";
const published = async (card: string) => card === "anxiety-control-epictetus";
const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request(BASE, {
    method: "POST",
    body: JSON.stringify(body),
    // 브라우저처럼 같은 출처의 Origin을 보낸다(없으면 거부, 외부 감사 2026-12-03)
    headers: {
      "content-type": "application/json",
      origin: "https://example.pages.dev",
      ...headers,
    },
  });

describe("공감 API", () => {
  it("누르면 1 오르고, 조회하면 종류별 수가 나온다", async () => {
    const { db } = fakeDb();
    const card = "anxiety-control-epictetus";
    await handleEmpathy(post({ card, kind: "near" }), db, published);
    const res = await handleEmpathy(
      post({ card, kind: "near" }),
      db,
      published,
    );
    expect(await res.json()).toEqual({ near: 2, far: 0 });
    const get = await handleEmpathy(
      new Request(`${BASE}?card=${card}`),
      db,
      published,
    );
    expect(await get.json()).toEqual({ near: 2, far: 0 });
  });

  it("검수 전 카드·잘못된 값은 받지 않는다", async () => {
    const { db, rows } = fakeDb();
    expect(
      (
        await handleEmpathy(
          post({ card: "draft-card", kind: "near" }),
          db,
          published,
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await handleEmpathy(
          post({ card: "anxiety-control-epictetus", kind: "love" }),
          db,
          published,
        )
      ).status,
    ).toBe(400);
    expect(
      (await handleEmpathy(post({ card: "<x>", kind: "near" }), db, published))
        .status,
    ).toBe(400);
    expect(
      (
        await handleEmpathy(
          new Request(BASE, {
            method: "POST",
            body: "{",
            headers: { origin: "https://example.pages.dev" },
          }),
          db,
          published,
        )
      ).status,
    ).toBe(400);
    expect(
      (await handleEmpathy(new Request(`${BASE}?card=nope`), db, published))
        .status,
    ).toBe(404);
    expect(rows.size).toBe(0);
  });

  it("다른 사이트에서 온 요청은 막는다", async () => {
    const { db } = fakeDb();
    const res = await handleEmpathy(
      post(
        { card: "anxiety-control-epictetus", kind: "far" },
        { origin: "https://evil.example" },
      ),
      db,
      published,
    );
    expect(res.status).toBe(403);
  });

  it("Origin 헤더가 없는 요청(스크립트 반복 호출 등)도 막는다", async () => {
    const { db, rows } = fakeDb();
    const res = await handleEmpathy(
      new Request(BASE, {
        method: "POST",
        body: JSON.stringify({
          card: "anxiety-control-epictetus",
          kind: "near",
        }),
      }),
      db,
      published,
    );
    expect(res.status).toBe(403);
    expect(rows.size).toBe(0);
  });

  it("GET·POST 말고는 405", async () => {
    const { db } = fakeDb();
    expect(
      (
        await handleEmpathy(
          new Request(BASE, { method: "DELETE" }),
          db,
          published,
        )
      ).status,
    ).toBe(405);
  });
});
