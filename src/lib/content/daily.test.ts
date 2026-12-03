import { describe, expect, it } from "vitest";
import { dailyCandidates, dailyIndex, kstDateKey, pickDaily, strideFor } from "./daily";
import { loadContent } from "./load";

const cards = Array.from({ length: 59 }, (_, i) => ({ id: `card-${String(i).padStart(2, "0")}`, status: "approved" }));

function days(start: string, n: number) {
  const t = Date.parse(`${start}T00:00:00Z`);
  return Array.from({ length: n }, (_, i) => new Date(t + i * 86_400_000).toISOString().slice(0, 10));
}

describe("오늘의 한 문장", () => {
  it("한국 시간 자정에 날짜가 바뀐다", () => {
    expect(kstDateKey(new Date("2026-12-03T14:59:59Z"))).toBe("2026-12-03");
    expect(kstDateKey(new Date("2026-12-03T15:00:00Z"))).toBe("2026-12-04");
  });

  it("같은 날은 언제 열어도 같은 카드", () => {
    const morning = kstDateKey(new Date("2026-12-03T00:10:00+09:00"));
    const night = kstDateKey(new Date("2026-12-03T23:50:00+09:00"));
    expect(pickDaily(cards, morning)).toEqual(pickDaily(cards, night));
  });

  it("날마다 바뀌고, 59일 동안 59장을 한 번씩 모두 돈다", () => {
    const picked = days("2026-12-01", 59).map((d) => pickDaily(cards, d)!.id);
    for (let i = 1; i < picked.length; i++) expect(picked[i]).not.toBe(picked[i - 1]);
    expect(new Set(picked).size).toBe(59);
  });

  it("입력 순서가 달라도 같은 날 같은 카드(id 순으로 고름)", () => {
    const shuffled = [...cards].reverse();
    expect(pickDaily(shuffled, "2027-02-15")).toEqual(pickDaily(cards, "2027-02-15"));
  });

  it("공개 카드만 고른다", () => {
    const mixed = [...cards.slice(0, 3), { id: "draft-x", status: "draft" }, { id: "review-y", status: "review" }];
    expect(dailyCandidates(mixed).map((c) => c.id)).toEqual(["card-00", "card-01", "card-02"]);
    for (const d of days("2026-12-01", 30)) expect(pickDaily(mixed, d)!.status).toBe("approved");
    expect(pickDaily([{ id: "a", status: "draft" }], "2026-12-03")).toBeNull();
  });

  it("간격은 카드 수와 서로소, 1장이면 늘 그 카드", () => {
    expect(strideFor(59)).toBe(7);
    expect(strideFor(14)).toBe(9);
    expect(dailyIndex(1, "2026-12-03")).toBe(0);
    expect(dailyIndex(0, "2026-12-03")).toBe(-1);
  });

  it("실제 콘텐츠: 공개 카드 수만큼 겹치지 않고 돈다", () => {
    const real = loadContent().cards;
    const n = dailyCandidates(real).length;
    const picked = days("2026-12-01", n).map((d) => pickDaily(real, d)!.id);
    expect(new Set(picked).size).toBe(n);
  });
});
