import { beforeEach, describe, expect, it } from "vitest";
import { sqliteD1 } from "../testing/sqlite-d1";
import { clientNetwork, kstDay, overLimit, resetLimitCache } from "./limit";

const req = (ip?: string) => new Request("https://example.pages.dev/api/x", { headers: ip ? { "cf-connecting-ip": ip } : {} });
const NOW = new Date("2026-12-03T03:00:00.000Z");

beforeEach(() => resetLimitCache());

describe("회선 구하기", () => {
  it("IPv4는 그대로, IPv6는 /64 앞부분만", () => {
    expect(clientNetwork(req("203.0.113.7"))).toBe("203.0.113.7");
    expect(clientNetwork(req("2001:DB8:1:2::abcd"))).toBe("2001:db8:1:2::/64");
    expect(clientNetwork(req("2001:db8:0001:0002:aaaa:bbbb:cccc:dddd"))).toBe("2001:db8:1:2::/64");
    expect(clientNetwork(req("2001:db8::1"))).toBe("2001:db8:0:0::/64");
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
    const rule = [{ scope: "a", max: 2 }];
    expect(await overLimit(db, req("203.0.113.7"), rule, NOW)).toBe(false);
    expect(await overLimit(db, req("203.0.113.7"), rule, NOW)).toBe(false);
    expect(await overLimit(db, req("203.0.113.7"), rule, NOW)).toBe(true);
    expect(await overLimit(db, req("203.0.113.7"), [{ scope: "b", max: 2 }], NOW)).toBe(false);
    expect(await overLimit(db, req("198.51.100.9"), rule, NOW)).toBe(false);
  });

  it("IP·범위 이름은 저장하지 않고 해시·횟수·날짜만 남는다", async () => {
    const { db, rows } = sqliteD1();
    await overLimit(db, req("203.0.113.7"), [{ scope: "empathy-card:anxiety-control-epictetus", max: 5 }], NOW);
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
    const rule = [{ scope: "a", max: 1 }];
    await overLimit(db, req("203.0.113.7"), rule, NOW);
    const firstKey = rows<{ key: string }>("SELECT key FROM rate_limit")[0].key;
    expect(await overLimit(db, req("203.0.113.7"), rule, NOW)).toBe(true);

    const tomorrow = new Date("2026-12-04T03:00:00.000Z");
    expect(await overLimit(db, req("203.0.113.7"), rule, tomorrow)).toBe(false);
    expect(rows("SELECT day FROM rate_salt")).toEqual([{ day: "2026-12-04" }]);
    const left = rows<{ key: string; day: string }>("SELECT key, day FROM rate_limit");
    expect(left).toHaveLength(1);
    expect(left[0].day).toBe("2026-12-04");
    expect(left[0].key).not.toBe(firstKey); // 같은 IP라도 날마다 다른 값(날짜를 넘어 잇지 못함)
  });

  it("다른 인스턴스(기억 없음)도 같은 날에는 같은 솔트를 쓴다", async () => {
    const { db } = sqliteD1();
    const rule = [{ scope: "a", max: 1 }];
    await overLimit(db, req("203.0.113.7"), rule, NOW);
    resetLimitCache();
    expect(await overLimit(db, req("203.0.113.7"), rule, NOW)).toBe(true);
  });
});
