import { describe, expect, it } from "vitest";
import { HISTORY_MAX, biggestChanges, fingerprint, parseHistory, previousOf, shortDate, today, withResult, type PastResult } from "./result-history";

const entry = (id: string, person = "seneca", date = "2026-12-20"): PastResult => ({ id, person, percents: { stoic: 30, community: 20 }, date });

describe("지난 결과(C2, 이 기기에만)", () => {
  it("지문: 같은 해시면 같고, 다르면 다르며, 해시 글자를 담지 않음", () => {
    const h = "#r=4AbCdEfGhIj&n=%EB%82%98";
    expect(fingerprint(h)).toBe(fingerprint(h));
    expect(fingerprint(h)).not.toBe(fingerprint(h + "x"));
    expect(fingerprint(h)).toMatch(/^[0-9a-z]{1,7}$/);
  });

  it("읽기: 망가진 값·모양이 다른 항목은 버림", () => {
    expect(parseHistory(null)).toEqual([]);
    expect(parseHistory("{")).toEqual([]);
    expect(parseHistory('{"a":1}')).toEqual([]);
    expect(parseHistory(JSON.stringify([entry("a"), { id: 1 }, null]))).toEqual([entry("a")]);
  });

  it("더하기: 같은 결과는 한 번만, 최근 HISTORY_MAX개", () => {
    let list: PastResult[] = [];
    list = withResult(list, entry("a"));
    expect(withResult(list, entry("a"))).toBe(list);
    for (let i = 0; i < HISTORY_MAX + 3; i++) list = withResult(list, entry(`x${i}`));
    expect(list).toHaveLength(HISTORY_MAX);
    expect(list.at(-1)!.id).toBe(`x${HISTORY_MAX + 2}`);
  });

  it("바로 전 결과: 목록에 있으면 그 앞, 없으면 가장 최근, 처음이면 없음", () => {
    const list = [entry("a"), entry("b"), entry("c")];
    expect(previousOf(list, "b")!.id).toBe("a");
    expect(previousOf(list, "a")).toBeNull();
    expect(previousOf(list, "new")!.id).toBe("c");
    expect(previousOf([], "new")).toBeNull();
  });

  it("크게 바뀐 결: |변화| 3%p 이상, 큰 순 최대 2개, 같으면 결 순서", () => {
    const order = ["stoic", "epicurean", "existential", "community"];
    const prev = { stoic: 30, epicurean: 10, existential: 20, community: 40 };
    const cur = { stoic: 22, epicurean: 12, existential: 28, community: 38 };
    expect(biggestChanges(prev, cur, order)).toEqual([
      { school: "stoic", delta: -8 },
      { school: "existential", delta: 8 },
    ]);
    expect(biggestChanges(prev, prev, order)).toEqual([]);
  });

  it("날짜", () => {
    expect(today(new Date(2026, 11, 4))).toBe("2026-12-04");
    expect(shortDate("2026-12-04")).toBe("12/4");
  });
});
