import { beforeEach, describe, expect, it } from "vitest";
import { handleAdminVerify } from "@/lib/admin/dashboard";
import { overLimit, resetLimitCache } from "@/lib/ratelimit/limit";
import { sqliteD1 } from "@/lib/testing/sqlite-d1";
import { VERIFY_PER_NETWORK_DAY, VERIFY_PER_SITE_DAY, handleVerify } from "./handler";
import { EMPTY_DRAFT, VERIFY_TEXT_MAX, parseSurvey, type SurveyAnswer } from "./survey";

const ORIGIN = "https://philosophy-project.pages.dev";
const NOW = new Date("2026-12-15T03:00:00.000Z");
const ANSWER: SurveyAnswer = {
  why: "혼자 정하는 답을 많이 골라서",
  alike: 4,
  quote: "yes",
  state: "part",
  share: 3,
  again: 5,
  stuck: ["card", "test"],
  stuckNone: false,
  stuckNote: "자세히가 어디 있는지",
  note: "",
};

function post(body: unknown, { ip = "203.0.113.7", origin = ORIGIN as string | null } = {}) {
  return new Request(`${ORIGIN}/api/verify`, {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": ip, ...(origin ? { origin } : {}) },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

beforeEach(() => resetLimitCache());

describe("설문 값 검사", () => {
  it("필수 칸·범위·'없었어요'와 곳 고르기의 겹침", () => {
    expect(parseSurvey(ANSWER).ok).toBe(true);
    expect(parseSurvey(EMPTY_DRAFT)).toEqual({ ok: false, problem: "why" });
    expect(parseSurvey({ ...ANSWER, why: "  " })).toEqual({ ok: false, problem: "why" });
    expect(parseSurvey({ ...ANSWER, why: "가".repeat(VERIFY_TEXT_MAX + 1) })).toEqual({ ok: false, problem: "text" });
    expect(parseSurvey({ ...ANSWER, alike: 6 })).toEqual({ ok: false, problem: "alike" });
    expect(parseSurvey({ ...ANSWER, share: "3" })).toEqual({ ok: false, problem: "share" });
    expect(parseSurvey({ ...ANSWER, quote: "toString" })).toEqual({ ok: false, problem: "quote" });
    expect(parseSurvey({ ...ANSWER, state: "" }).ok).toBe(true);
    expect(parseSurvey({ ...ANSWER, stuck: [], stuckNone: false })).toEqual({ ok: false, problem: "stuck" });
    expect(parseSurvey({ ...ANSWER, stuckNone: true })).toEqual({ ok: false, problem: "stuck" });
    expect(parseSurvey({ ...ANSWER, stuck: ["nope"] })).toEqual({ ok: false, problem: "stuck" });
    expect(parseSurvey({ ...ANSWER, stuck: [], stuckNone: true }).ok).toBe(true);
  });
});

describe("POST /api/verify", () => {
  it("설문 답과 시각만 저장(덧붙인 이름·답 코드는 버림), 어드민에서 읽힌다", async () => {
    const { db, rows } = sqliteD1();
    const res = await handleVerify(post({ ...ANSWER, name: "홍길동", nickname: "길동", answers: "#r=123" }), db, { now: NOW });
    expect(res.status).toBe(201);
    const stored = rows<Record<string, unknown>>("SELECT * FROM verify_response");
    expect(stored).toHaveLength(1);
    expect(Object.keys(stored[0]).sort()).toEqual(
      ["again", "alike", "created_at", "id", "note", "quote", "share", "state", "stuck", "stuck_note", "why"],
    );
    expect(stored[0]).toMatchObject({ stuck: "card,test", alike: 4, created_at: NOW.toISOString() });
    expect(JSON.stringify(stored)).not.toMatch(/홍길동|길동|#r=|203\.0\.113/);
    const admin = await handleAdminVerify(new Request("https://admin.example/admin/api/verify"), db);
    expect(((await admin.json()) as { items: unknown[] }).items).toHaveLength(1);
  });

  it("다른 사이트·Origin 없음 403, 잘못된 값 400, 자동 입력 칸은 저장 안 함", async () => {
    const { db, rows } = sqliteD1();
    expect((await handleVerify(post(ANSWER, { origin: null }), db)).status).toBe(403);
    expect((await handleVerify(post(ANSWER, { origin: "https://evil.example" }), db)).status).toBe(403);
    expect((await handleVerify(post("{"), db)).status).toBe(400);
    expect((await handleVerify(post({ ...ANSWER, alike: 0 }), db)).status).toBe(400);
    expect((await handleVerify(new Request(`${ORIGIN}/api/verify`), db)).status).toBe(405);
    expect((await handleVerify(post({ ...ANSWER, website: "x" }), db)).status).toBe(201);
    expect(rows("SELECT * FROM verify_response")).toEqual([]);
  });

  it("미리보기(readOnly)는 아무것도 쓰지 않는다", async () => {
    const { db, writes } = sqliteD1();
    expect((await handleVerify(post(ANSWER), db, { readOnly: true })).status).toBe(201);
    expect(writes()).toBe(0);
  });

  it("똑같은 응답은 한 번만, 회선당 하루 상한, 사이트 전체 상한", async () => {
    const { db, rows } = sqliteD1();
    await handleVerify(post(ANSWER), db, { now: NOW });
    expect((await handleVerify(post(ANSWER), db, { now: NOW })).status).toBe(201);
    expect(rows("SELECT * FROM verify_response")).toHaveLength(1);
    for (let i = 1; i < VERIFY_PER_NETWORK_DAY; i++) await handleVerify(post({ ...ANSWER, note: `${i}` }), db, { now: NOW });
    expect((await handleVerify(post({ ...ANSWER, note: "넘침" }), db, { now: NOW })).status).toBe(429);
    expect(rows("SELECT * FROM verify_response")).toHaveLength(VERIFY_PER_NETWORK_DAY);

    for (let i = VERIFY_PER_NETWORK_DAY; i < VERIFY_PER_SITE_DAY; i++) {
      await db
        .prepare("INSERT INTO verify_response (created_at, why, alike, quote, share, again) VALUES (?, 'x', 1, 'no', 1, 1)")
        .bind(NOW.toISOString())
        .run();
    }
    const res = await handleVerify(post({ ...ANSWER, note: "다른 곳" }, { ip: "198.51.100.1" }), db, { now: NOW });
    expect(await res.json()).toEqual({ error: "busy" });
  });

  it("1년 지난 응답은 그날 첫 요청의 정리에서 지운다", async () => {
    const { db, rows } = sqliteD1();
    for (const at of ["2025-12-14T00:00:00.000Z", "2025-12-16T00:00:00.000Z"]) {
      await db.prepare("INSERT INTO verify_response (created_at, why, alike, quote, share, again) VALUES (?, 'x', 1, 'no', 1, 1)").bind(at).run();
    }
    await overLimit(db, post(ANSWER), [{ scope: "empathy", name: "network", max: 5 }], { now: NOW });
    expect(rows("SELECT created_at FROM verify_response")).toEqual([{ created_at: "2025-12-16T00:00:00.000Z" }]);
  });
});
