import { beforeEach, describe, expect, it } from "vitest";
import { sqliteD1 } from "../testing/sqlite-d1";
import { BLOCK_FLUSH_MS, clientNetwork, kstDay, noteSurge, overGlobal, overLimit, recordBlocked, recordStat, resetLimitCache } from "./limit";

const req = (ip?: string) => new Request("https://example.pages.dev/api/x", { headers: ip ? { "cf-connecting-ip": ip } : {} });
const NOW = new Date("2026-12-03T03:00:00.000Z");

beforeEach(() => resetLimitCache());

describe("회선 구하기", () => {
  it("IPv4는 그대로, IPv6는 /56(넓게는 /48) 앞부분만", () => {
    expect(clientNetwork(req("203.0.113.7"))).toBe("203.0.113.7");
    expect(clientNetwork(req("203.0.113.7"), true)).toBe("203.0.113.7");
    expect(clientNetwork(req("2001:DB8:1:2::abcd"))).toBe("2001:db8:1:0::/56");
    expect(clientNetwork(req("2001:db8:0001:02ab:aaaa:bbbb:cccc:dddd"))).toBe("2001:db8:1:200::/56");
    expect(clientNetwork(req("2001:db8:1:2ff::1"))).toBe("2001:db8:1:200::/56");
    expect(clientNetwork(req("2001:db8:1:2ff::1"), true)).toBe("2001:db8:1::/48");
    expect(clientNetwork(req("2001:db8::1"))).toBe("2001:db8:0:0::/56");
    expect(clientNetwork(req("::ffff:198.51.100.9"))).toBe("198.51.100.9");
    expect(clientNetwork(req())).toBe("unknown");
  });

  it("날짜는 한국 시간 기준", () => {
    expect(kstDay(new Date("2026-12-03T14:59:59.000Z"))).toBe("2026-12-03");
    expect(kstDay(new Date("2026-12-03T15:00:00.000Z"))).toBe("2026-12-04");
  });
});

describe("하루 상한", () => {
  it("max까지는 통과, 넘으면 거부. 범위(scope)·회선이 다르면 따로 센다", async () => {
    const { db } = sqliteD1();
    const rule = [{ scope: "a", name: "a", max: 2 }];
    expect(await overLimit(db, req("203.0.113.7"), rule, { now: NOW })).toBeNull();
    expect(await overLimit(db, req("203.0.113.7"), rule, { now: NOW })).toBeNull();
    expect(await overLimit(db, req("203.0.113.7"), rule, { now: NOW })).toBe("a");
    expect(await overLimit(db, req("203.0.113.7"), [{ scope: "b", name: "b", max: 2 }], { now: NOW })).toBeNull();
    expect(await overLimit(db, req("198.51.100.9"), rule, { now: NOW })).toBeNull();
  });

  it("IP·범위 이름은 저장하지 않고 해시·횟수·날짜만 남는다", async () => {
    const { db, rows } = sqliteD1();
    await overLimit(db, req("203.0.113.7"), [{ scope: "empathy-card:anxiety-control-epictetus", name: "card", max: 5 }], { now: NOW });
    const stored = rows<Record<string, unknown>>("SELECT * FROM rate_limit");
    expect(stored).toHaveLength(1);
    expect(Object.keys(stored[0]).sort()).toEqual(["day", "key", "n"]);
    expect(stored[0].key).toMatch(/^[0-9a-f]{32}$/);
    const dump = JSON.stringify(rows("SELECT * FROM rate_limit")) + JSON.stringify(rows("SELECT * FROM rate_salt"));
    expect(dump).not.toContain("203.0.113");
    expect(dump).not.toContain("epictetus");
  });

  it("날이 바뀌면 새 솔트로 다시 세고, 지난날의 해시·솔트는 지운다", async () => {
    const { db, rows } = sqliteD1();
    const rule = [{ scope: "a", name: "a", max: 1 }];
    await overLimit(db, req("203.0.113.7"), rule, { now: NOW });
    const firstKey = rows<{ key: string }>("SELECT key FROM rate_limit")[0].key;
    expect(await overLimit(db, req("203.0.113.7"), rule, { now: NOW })).toBe("a");

    const tomorrow = new Date("2026-12-04T03:00:00.000Z");
    expect(await overLimit(db, req("203.0.113.7"), rule, { now: tomorrow })).toBeNull();
    expect(rows("SELECT day FROM rate_salt")).toEqual([{ day: "2026-12-04" }]);
    const left = rows<{ key: string; day: string }>("SELECT key, day FROM rate_limit");
    expect(left).toHaveLength(1);
    expect(left[0].day).toBe("2026-12-04");
    expect(left[0].key).not.toBe(firstKey); // 같은 IP라도 날마다 다른 값(날짜를 넘어 잇지 못함)
  });

  it("다른 인스턴스(기억 없음)도 같은 날에는 같은 솔트를 쓴다", async () => {
    const { db } = sqliteD1();
    const rule = [{ scope: "a", name: "a", max: 1 }];
    await overLimit(db, req("203.0.113.7"), rule, { now: NOW });
    resetLimitCache();
    expect(await overLimit(db, req("203.0.113.7"), rule, { now: NOW })).toBe("a");
  });

  it("비밀값(RATE_SECRET)이 있으면 같은 솔트라도 다른 해시가 된다", async () => {
    const a = sqliteD1();
    await a.db.prepare("INSERT INTO rate_salt (day, salt) VALUES ('2026-12-03', 'fixed')").run();
    await overLimit(a.db, req("203.0.113.7"), [{ scope: "x", name: "x", max: 9 }], { now: NOW });
    resetLimitCache();
    await overLimit(a.db, req("203.0.113.7"), [{ scope: "x", name: "x", max: 9 }], { now: NOW, secret: "s3cret" });
    expect(a.rows("SELECT key FROM rate_limit")).toHaveLength(2);
  });
});

describe("보관 기간 정리(개인정보처리방침 대조 2026-12-04)", () => {
  const insertFeedback = (db: ReturnType<typeof sqliteD1>["db"], at: string, body: string) =>
    db.prepare("INSERT INTO feedback (created_at, page, body) VALUES (?, '', ?)").bind(at, body).run();

  it("새 의견이 없어도 그날 첫 요청(공감 등)이 1년 지난 의견을 지운다", async () => {
    const { db, rows } = sqliteD1();
    await insertFeedback(db, "2025-12-02T02:59:59.000Z", "1년 하고 하루 지난 의견");
    await insertFeedback(db, "2025-12-03T03:00:01.000Z", "아직 1년이 안 된 의견");
    await overLimit(db, req("203.0.113.7"), [{ scope: "empathy", name: "network", max: 5 }], { now: NOW });
    expect(rows("SELECT body FROM feedback")).toEqual([{ body: "아직 1년이 안 된 의견" }]);
  });

  it("사이트 전체 상한(overGlobal)만 거치는 요청도 같은 정리를 한다", async () => {
    const { db, rows } = sqliteD1();
    await insertFeedback(db, "2024-01-01T00:00:00.000Z", "오래된 의견");
    await db.prepare("INSERT INTO rate_salt (day, salt) VALUES ('2026-12-01', 'old')").run();
    await db.prepare("INSERT INTO rate_limit (key, day, n) VALUES ('k', '2026-12-02', 3)").run();
    await overGlobal(db, "chat", 10, NOW);
    expect(rows("SELECT * FROM feedback")).toEqual([]);
    expect(rows("SELECT day FROM rate_salt")).toEqual([{ day: "2026-12-03" }]);
    expect(rows("SELECT day FROM rate_limit")).toEqual([{ day: "2026-12-03" }]);
  });

  it("집계는 14일 전 날짜까지 남기고 그보다 앞은 지운다", async () => {
    const { db, rows } = sqliteD1();
    await recordStat(db, "empathy:ok", new Date("2026-11-18T03:00:00.000Z")); // 15일 전
    await recordStat(db, "empathy:ok", new Date("2026-11-19T03:00:00.000Z")); // 14일 전
    await overLimit(db, req("203.0.113.7"), [{ scope: "a", name: "a", max: 1 }], { now: NOW });
    expect(rows<{ day: string }>("SELECT day FROM rate_stats").map((r) => r.day)).toEqual(["2026-11-19"]);
  });
});

describe("집계", () => {
  it("숫자만 남기고 14일 지난 집계는 지운다", async () => {
    const { db, rows } = sqliteD1();
    await recordStat(db, "empathy:ok", new Date("2026-11-01T03:00:00.000Z"));
    await recordStat(db, "empathy:ok", NOW);
    await recordStat(db, "empathy:ok", NOW);
    await overLimit(db, req("203.0.113.7"), [{ scope: "a", name: "a", max: 1 }], { now: NOW }); // 그날 첫 요청이 정리
    expect(rows("SELECT * FROM rate_stats")).toEqual([{ day: "2026-12-03", name: "empathy:ok", n: 2 }]);
  });

  it("급증은 10분 칸마다 문턱을 넘을 때 한 번만 기록", async () => {
    const { db, rows } = sqliteD1();
    for (let i = 0; i < 5; i++) await noteSurge(db, "c-1", 3, NOW);
    await noteSurge(db, "c-1", 3, new Date(NOW.getTime() + 10 * 60_000)); // 다음 칸은 새로 셈
    expect(rows("SELECT name, n FROM rate_stats")).toEqual([{ name: "surge:c-1", n: 1 }]);
  });
});

describe("막힌 요청은 D1에 쓰지 않는다(2026-12-04)", () => {
  const rules = [
    { scope: "s", name: "network", max: 3 },
    { scope: "s-wide", name: "network-wide", max: 30, wide: true },
  ];

  it("상한에 닿은 뒤 막힌 요청 100번은 쓰기 0번, 횟수도 상한에서 멈춘다", async () => {
    const { db, rows, writes } = sqliteD1();
    for (let i = 0; i < 3; i++) expect(await overLimit(db, req("203.0.113.7"), rules, { now: NOW })).toBeNull();
    const before = writes();
    for (let i = 0; i < 100; i++) expect(await overLimit(db, req("203.0.113.7"), rules, { now: NOW })).toBe("network");
    expect(writes()).toBe(before);
    expect(rows<{ n: number }>("SELECT n FROM rate_limit ORDER BY n").map((r) => r.n)).toEqual([3, 3]);
    // 다른 회선은 그대로 통과
    expect(await overLimit(db, req("198.51.100.2"), rules, { now: NOW })).toBeNull();
  });

  it("사이트 전체 상한도 넘은 뒤에는 쓰지 않는다", async () => {
    const { db, writes } = sqliteD1();
    for (let i = 0; i < 2; i++) expect(await overGlobal(db, "chat", 2, NOW)).toBe(false);
    const before = writes();
    for (let i = 0; i < 50; i++) expect(await overGlobal(db, "chat", 2, NOW)).toBe(true);
    expect(writes()).toBe(before);
  });

  it("막힘 집계: 이름마다 첫 막힘은 바로, 나머지는 1분에 한 번 묶어 써도 합계는 같다", async () => {
    const { db, rows, writes } = sqliteD1();
    const stat = (name: string) => rows<{ n: number }>("SELECT n FROM rate_stats WHERE name = ?", name)[0]?.n ?? 0;
    for (let i = 0; i < 200; i++) await recordBlocked(db, "empathy:card", NOW);
    for (let i = 0; i < 50; i++) await recordBlocked(db, "feedback:network", NOW);
    // 250번 막혀도 쓰기는 이름마다 첫 한 번씩 = 2번
    expect(writes()).toBe(2);
    expect(stat("empathy:card")).toBe(1);
    expect(stat("feedback:network")).toBe(1);
    // 1분 지나 다음 막힘 때 모아 둔 것을 한꺼번에(이름마다 한 번) 쓴다
    await recordBlocked(db, "empathy:card", new Date(NOW.getTime() + BLOCK_FLUSH_MS));
    expect(writes()).toBe(4);
    expect(stat("empathy:card")).toBe(201);
    expect(stat("feedback:network")).toBe(50);
  });
});
