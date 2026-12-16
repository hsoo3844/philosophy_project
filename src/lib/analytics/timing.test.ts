import { describe, expect, it } from "vitest";
import { ActiveTimer, MAX_ACTIVE_MS, clampMs, pageKind, scrollBucket, type Clock } from "./timing";

/** 손으로 움직이는 시계 + 탭 표시 상태. */
function fakeClock(hidden = false) {
  const c = { t: 0, hidden };
  const clock: Clock = { now: () => c.t, hidden: () => c.hidden };
  return { c, clock };
}

describe("활성 시간(탭이 보이는 동안만)", () => {
  it("보이는 동안 흐른 시간만 센다", () => {
    const { c, clock } = fakeClock();
    const t = new ActiveTimer(clock);
    c.t = 4_000;
    expect(t.elapsed()).toBe(4_000);
  });

  it("탭이 숨은 동안은 멈추고, 다시 보이면 이어서 센다", () => {
    const { c, clock } = fakeClock();
    const t = new ActiveTimer(clock);
    c.t = 3_000;
    c.hidden = true;
    t.sync();
    c.t = 60_000; // 다른 앱에 57초
    expect(t.elapsed()).toBe(3_000);
    c.hidden = false;
    t.sync();
    c.t = 62_000;
    expect(t.elapsed()).toBe(5_000);
  });

  it("숨은 채로 시작하면 보일 때부터 센다, sync를 여러 번 불러도 같다", () => {
    const { c, clock } = fakeClock(true);
    const t = new ActiveTimer(clock);
    c.t = 10_000;
    t.sync();
    expect(t.elapsed()).toBe(0);
    c.hidden = false;
    t.sync();
    t.sync();
    c.t = 11_500;
    t.sync();
    expect(t.elapsed()).toBe(1_500);
  });

  it("이어 세기(새로고침 뒤): initial부터", () => {
    const { c, clock } = fakeClock();
    const t = new ActiveTimer(clock, 20_000);
    c.t = 1_000;
    expect(t.elapsed()).toBe(21_000);
  });

  it("상한 30분으로 자른다(켜 두고 잊은 탭)", () => {
    const { c, clock } = fakeClock();
    const t = new ActiveTimer(clock);
    c.t = 3 * 60 * 60 * 1000;
    expect(t.elapsed()).toBe(MAX_ACTIVE_MS);
    expect(MAX_ACTIVE_MS).toBe(1_800_000);
    expect(new ActiveTimer(clock, 99 * 60 * 1000).elapsed()).toBe(MAX_ACTIVE_MS);
  });

  it("clampMs: 음수·NaN은 0, 정수로", () => {
    expect(clampMs(-5)).toBe(0);
    expect(clampMs(Number.NaN)).toBe(0);
    expect(clampMs(1234.6)).toBe(1235);
    expect(clampMs(5_000, 1_000)).toBe(1_000);
  });
});

describe("스크롤 구간(25% 단위)", () => {
  it("화면 아래끝이 닿은 곳", () => {
    expect(scrollBucket(0, 800, 4000)).toBe(0); // 20%
    expect(scrollBucket(200, 800, 4000)).toBe(25);
    expect(scrollBucket(1300, 800, 4000)).toBe(50);
    expect(scrollBucket(2300, 800, 4000)).toBe(75);
    expect(scrollBucket(3130, 800, 4000)).toBe(100); // 98% 이상은 끝
  });
  it("문서가 화면보다 짧으면 100", () => {
    expect(scrollBucket(0, 800, 700)).toBe(100);
  });
});

describe("경로 → 페이지 종류", () => {
  it("주요 탭 화면만, 결과·어드민·방침은 null", () => {
    expect(pageKind("/")).toBe("home");
    expect(pageKind("/q/work-meaning/")).toBe("question");
    expect(pageKind("/test/")).toBe("test");
    expect(pageKind("/test")).toBe("test");
    expect(pageKind("/myths/")).toBe("myths");
    expect(pageKind("/philosophers/")).toBe("philosophers");
    expect(pageKind("/philosophers/kant/")).toBe("philosopher");
    expect(pageKind("/concepts/")).toBe("concepts");
    expect(pageKind("/result/kant/")).toBeNull();
    expect(pageKind("/privacy/")).toBeNull();
    expect(pageKind("/verify/")).toBeNull();
    expect(pageKind("/test/quick/")).toBeNull(); // 이지선다는 QuickFlow가 카드·결말을 따로 잰다(docs/analytics.md)
  });
});
