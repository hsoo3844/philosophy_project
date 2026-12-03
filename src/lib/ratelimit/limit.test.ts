import { beforeEach, describe, expect, it } from "vitest";
import { sqliteD1 } from "../testing/sqlite-d1";
import { clientNetwork, kstDay, noteSurge, overLimit, recordStat, resetLimitCache } from "./limit";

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
