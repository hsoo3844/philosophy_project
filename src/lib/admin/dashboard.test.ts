import { describe, expect, it } from "vitest";
import { areaOfPath, FEEDBACK_AREAS } from "@/lib/feedback/page";
import { AREA_PATH_PATTERNS, handleAdminEmpathy, handleAdminFeedback, type ReadOnlyDb } from "./dashboard";

function fakeDb(results: unknown[] | Error) {
  const seen: string[] = [];
  const bound: unknown[][] = [];
  const db: ReadOnlyDb = {
    prepare(sql: string) {
      seen.push(sql);
      const stmt = {
        bind(...values: unknown[]) {
          bound.push(values);
          return stmt;
        },
        async all<T>() {
          if (results instanceof Error) throw results;
          return { results: results as T[] };
        },
      };
      return stmt;
    },
  };
  return { db, seen, bound };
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

  it("항목으로 거른다: 새 질문 제안은 고른 값만, 다른 영역은 그 경로에서 보낸 것도", async () => {
    const idea = fakeDb([]);
    expect((await handleAdminFeedback(req("/admin/api/feedback?area=idea"), idea.db)).status).toBe(200);
    expect(idea.seen[0]).toMatch(/^SELECT .* FROM feedback WHERE page = \? ORDER BY id DESC LIMIT 100$/);
    expect(idea.bound[0]).toEqual(["area:idea"]);

    const result = fakeDb([]);
    await handleAdminFeedback(req("/admin/api/feedback?area=result"), result.db);
    expect(result.seen[0]).toContain("WHERE page = ? OR page LIKE ?");
    expect(result.bound[0]).toEqual(["area:result", "/result/%"]);

    const bad = fakeDb([]);
    expect((await handleAdminFeedback(req("/admin/api/feedback?area=x'%20OR%201"), bad.db)).status).toBe(400);
    expect(bad.seen).toHaveLength(0);
  });

  it("영역 경로 패턴이 의견 화면 규칙(areaOfPath)과 같다", () => {
    const toPath = (pattern: string) => pattern.replace("%", "x/");
    for (const [area, patterns] of Object.entries(AREA_PATH_PATTERNS)) {
      expect(Object.hasOwn(FEEDBACK_AREAS, area)).toBe(true);
      for (const p of patterns) expect(areaOfPath(toPath(p))).toBe(area);
    }
  });
});
