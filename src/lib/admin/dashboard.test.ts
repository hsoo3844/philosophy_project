import { describe, expect, it } from "vitest";
import { kstDay } from "@/lib/ratelimit/limit";
import { sqliteD1 } from "@/lib/testing/sqlite-d1";
import { areaOfPath, FEEDBACK_AREAS } from "@/lib/feedback/page";
import {
  AREA_PATH_PATTERNS,
  countsRange,
  handleAdminCounts,
  handleAdminEmpathy,
  handleAdminFeedback,
  handleAdminLimits,
  handleAdminReview,
  REVIEW_PERIOD,
  summarizeLimits,
  type ReadOnlyDb,
} from "./dashboard";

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

  it("남용 제한 집계는 최근 7일 숫자만 읽는다", async () => {
    const items = [{ day: "2026-12-03", name: "empathy:ok", n: 4 }];
    const { db, seen } = fakeDb(items);
    const res = await handleAdminLimits(req("/admin/api/limits"), db);
    expect(await res.json()).toEqual({ items });
    expect(seen[0]).toMatch(/^SELECT day, name, n FROM rate_stats WHERE day >= date\('now', '\+9 hours', '-6 days'\)/);
  });

  it("집계 쿼리가 실제 SQLite에서 7일 안만 고른다", async () => {
    const { db } = sqliteD1();
    const today = kstDay(new Date());
    await db.prepare("INSERT INTO rate_stats (day, name, n) VALUES (?, 'empathy:ok', 3), ('2000-01-01', 'empathy:ok', 9)").bind(today).run();
    const res = await handleAdminLimits(req("/admin/api/limits"), db);
    expect(await res.json()).toEqual({ items: [{ day: today, name: "empathy:ok", n: 3 }] });
  });

  it("하루 합계 카운터(결정 9-c)는 최근 30일 숫자만 실제 SQLite에서 읽는다", async () => {
    const { db } = sqliteD1();
    const today = kstDay(new Date());
    await db.prepare("INSERT INTO daily_count (day, name, n) VALUES (?, 'test_complete', 5), ('2000-01-01', 'test_complete', 9)").bind(today).run();
    const res = await handleAdminCounts(req("/admin/api/counts"), db);
    expect(await res.json()).toEqual({ items: [{ day: today, name: "test_complete", n: 5 }] });
  });

  it("하루 합계는 기간(from·to, 양끝 포함)을 지정하면 30일 밖이라도 그 기간만 읽는다", async () => {
    const { db } = sqliteD1();
    await db
      .prepare(
        "INSERT INTO daily_count (day, name, n) VALUES ('2026-12-13', 'test_complete', 1), ('2026-12-14', 'test_complete', 2), ('2026-12-27', 'q:work-late', 3), ('2026-12-28', 'test_complete', 4)",
      )
      .run();
    const res = await handleAdminCounts(req("/admin/api/counts?from=2026-12-14&to=2026-12-27"), db);
    expect(await res.json()).toEqual({
      items: [
        { day: "2026-12-27", name: "q:work-late", n: 3 },
        { day: "2026-12-14", name: "test_complete", n: 2 },
      ],
    });
  });

  it("잘못된 기간은 400(형식·없는 날짜·거꾸로·92일 초과·한쪽만)", async () => {
    expect(countsRange(null, null)).toBe("default");
    expect(countsRange("2026-12-14", "2026-12-27")).toEqual({ from: "2026-12-14", to: "2026-12-27" });
    for (const [from, to] of [
      ["2026-12-14", null],
      ["2026-12-1", "2026-12-27"],
      ["2026-02-30", "2026-03-01"],
      ["2026-12-27", "2026-12-14"],
      ["2026-01-01", "2026-12-31"],
      ["2026-12-14' OR 1=1 --", "2026-12-27"],
    ] as const) {
      expect(countsRange(from, to)).toBeNull();
    }
    const { db, seen } = fakeDb([]);
    expect((await handleAdminCounts(req("/admin/api/counts?from=2026-12-27&to=2026-12-14"), db)).status).toBe(400);
    expect(seen).toEqual([]);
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

describe("4주 점검(계획서 K2)", () => {
  it("기본 기간은 공개 4주, 기간 안 숫자만 한 장으로 모은다(실제 SQLite)", async () => {
    const { db } = sqliteD1();
    await db
      .prepare(
        "INSERT INTO daily_count (day, name, n) VALUES ('2027-02-14', 'test_complete', 99), ('2027-02-15', 'test_complete', 3), ('2027-03-14', 'test_complete', 2), " +
          "('2027-02-20', 'result_share', 4), ('2027-02-20', 'q:work-late', 5), ('2027-02-21', 'q:relation-gaze', 6), ('2027-03-15', 'image_save', 7)",
      )
      .run();
    // 2/14 23:30 KST = 2/14 14:30Z(기간 밖), 2/15 00:30 KST = 2/14 15:30Z(기간 안)
    await db
      .prepare(
        "INSERT INTO feedback (created_at, page, body) VALUES ('2027-02-14T14:30:00.000Z', '', 'x'), ('2027-02-14T15:30:00.000Z', 'area:idea', 'y'), ('2027-03-01T00:00:00.000Z', '/q/a/', 'z')",
      )
      .run();
    await db.prepare("INSERT INTO empathy (card, kind, count) VALUES ('a-b', 'near', 3), ('a-b', 'far', 1), ('c-d', 'near', 2), ('e-f', 'far', 0)").run();
    await db
      .prepare(
        "INSERT INTO rate_stats (day, name, n) VALUES ('2027-03-10', 'empathy:ok', 5), ('2027-03-11', 'empathy:ok', 1), ('2027-03-11', 'empathy:card', 2), " +
          "('2027-03-12', 'feedback:ok', 2), ('2027-03-12', 'count:network', 4), ('2027-03-12', 'surge:a-b', 1), ('2027-03-13', 'surge:a-b', 1)",
      )
      .run();
    const res = await handleAdminReview(req("/admin/api/review"), db);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      summary: {
        from: REVIEW_PERIOD.from,
        to: REVIEW_PERIOD.to,
        counts: { test_complete: 5, result_share: 4, q: 11 },
        feedback: { total: 2, idea: 1 },
        empathy: { near: 5, far: 1, cards: 2 },
        limits: { ok: { empathy: 6, feedback: 2 }, blocked: { empathy: 2, count: 4 }, surgeCards: 1, firstDay: "2027-03-10" },
      },
    });
  });

  it("빈 DB도 0으로 답하고, 기간을 지정할 수 있다", async () => {
    const { db } = sqliteD1();
    const res = await handleAdminReview(req("/admin/api/review?from=2026-12-14&to=2026-12-27"), db);
    expect(await res.json()).toEqual({
      summary: {
        from: "2026-12-14",
        to: "2026-12-27",
        counts: {},
        feedback: { total: 0, idea: 0 },
        empathy: { near: 0, far: 0, cards: 0 },
        limits: { ok: {}, blocked: {}, surgeCards: 0, firstDay: null },
      },
    });
  });

  it("잘못된 기간·GET 아님·DB 없음·DB 실패", async () => {
    const { db, seen } = fakeDb([]);
    expect((await handleAdminReview(req("/admin/api/review?from=2027-03-14&to=2027-02-15"), db)).status).toBe(400);
    expect(seen).toEqual([]);
    expect((await handleAdminReview(req("/admin/api/review", "POST"), db)).status).toBe(405);
    expect((await handleAdminReview(req("/admin/api/review"), undefined)).status).toBe(503);
    expect((await handleAdminReview(req("/admin/api/review"), fakeDb(new Error("no table")).db)).status).toBe(500);
  });

  it("남용 집계 이름을 통과·막힘·급증으로 나눈다", () => {
    expect(
      summarizeLimits([
        { name: "verify:ok", n: 2 },
        { name: "count-q:network", n: 3 },
        { name: "surge:x-y", n: 1 },
      ]),
    ).toEqual({ ok: { verify: 2 }, blocked: { "count-q": 3 }, surgeCards: 1, firstDay: null });
  });
});
