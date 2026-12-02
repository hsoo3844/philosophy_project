import { describe, expect, it } from "vitest";
import { handleAdminEmpathy, handleAdminFeedback, type ReadOnlyDb } from "./dashboard";

function fakeDb(results: unknown[] | Error) {
  const seen: string[] = [];
  const db: ReadOnlyDb = {
    prepare(sql: string) {
      seen.push(sql);
      return {
        async all<T>() {
          if (results instanceof Error) throw results;
          return { results: results as T[] };
        },
      };
    },
  };
  return { db, seen };
}

const req = (path: string, method = "GET") => new Request(`https://admin.example${path}`, { method });

describe("어드민 대시보드 API", () => {
  it("의견은 최신순 100개를 읽기 전용 쿼리로 가져온다", async () => {
    const items = [{ id: 2, created_at: "2026-12-03T00:00:00.000Z", page: "/test/", body: "좋아요 좋아요" }];
    const { db, seen } = fakeDb(items);
    const res = await handleAdminFeedback(req("/admin/api/feedback"), db);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ items });
    expect(seen[0]).toMatch(/^SELECT .* FROM feedback ORDER BY id DESC LIMIT 100$/);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("공감은 카드별 합계 많은 순", async () => {
    const { db, seen } = fakeDb([{ card: "a-b", near: 3, far: 1 }]);
    const res = await handleAdminEmpathy(req("/admin/api/empathy"), db);
    expect(await res.json()).toEqual({ items: [{ card: "a-b", near: 3, far: 1 }] });
    expect(seen[0]).toMatch(/^SELECT .*GROUP BY card ORDER BY \(near \+ far\) DESC/);
  });

  it("GET만 받고, DB가 없거나 실패하면 오류로 답한다", async () => {
    const { db } = fakeDb([]);
    expect((await handleAdminFeedback(req("/admin/api/feedback", "POST"), db)).status).toBe(405);
    expect((await handleAdminFeedback(req("/admin/api/feedback"), undefined)).status).toBe(503);
    expect((await handleAdminEmpathy(req("/admin/api/empathy"), fakeDb(new Error("no table")).db)).status).toBe(500);
  });
});
