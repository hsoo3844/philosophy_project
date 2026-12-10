import type { Page } from "@playwright/test";
import { answersBy, quiz, rank, resultUrl } from "./content";
import { expect, fillNickname, mainTabs, mobileOnly, test, waitHydrated } from "./fixtures";

/**
 * 시간 기록(12/9, 사용자 승인: GA4 대신 우리 D1, docs/analytics.md): POST /api/timing(sendBeacon) 본문을 검사한다.
 * 정적 서버에는 함수가 없어 fixtures가 204로 받는다. 저장·검사는 단위 테스트(src/lib/timing/handler.test.ts).
 */
type Item = { e: string; t: string; ms: number; pos?: number; changes?: number; revisit?: boolean; scroll?: number };
type Body = { run?: string; items: Item[] };

function captureTiming(page: Page) {
  const bodies: Body[] = [];
  const raw: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST" && new URL(r.url()).pathname === "/api/timing") {
      const text = r.postData() ?? "";
      raw.push(text);
      bodies.push(JSON.parse(text) as Body);
    }
  });
  return { bodies, raw, items: () => bodies.flatMap((b) => b.items) };
}

/** 탭 닫기·문서 이동 때의 pagehide. 실제 문서 이동 중 보낸 요청은 Playwright가 못 볼 수 있어 이벤트만 직접 낸다. */
const pagehide = (page: Page) => page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: false })));

test.describe("시간 기록(D1 /api/timing)", mobileOnly, () => {
  test("테스트: 문항 시간 29개 + 전체 시간이 run 하나로 묶여 가고, 답·닉네임·결과 주소는 없다", async ({ page }) => {
    test.slow();
    const cap = captureTiming(page);
    await page.goto("/test/#full");
    await waitHydrated(page);
    await (await fillNickname(page, "시간재기")).click();

    for (const [i, q] of quiz.questions.entries()) {
      const radios = page.locator(`input[type=radio][name="${q.id}"]`);
      if (i === 0) {
        await radios.nth(0).check();
        await radios.nth(1).check(); // 한 번 바꿈
      } else {
        await radios.nth(1).check();
      }
      const last = i === quiz.questions.length - 1;
      await page.getByRole("button", { name: last ? "결과 보기" : "다음" }).click();
    }
    await expect(page).toHaveURL(/\/result\/[\w-]+\/#r=/);

    await expect.poll(() => cap.items().filter((x) => x.e === "test_complete").length).toBe(1);
    const runs = new Set(cap.bodies.filter((b) => b.items.some((x) => x.e !== "page_time")).map((b) => b.run));
    expect(runs.size).toBe(1);
    expect([...runs][0]).toMatch(/^[0-9a-f]{16}$/);
    const qs = cap.items().filter((x) => x.e === "question_time");
    expect(qs).toHaveLength(quiz.questions.length);
    expect(qs[0]).toMatchObject({ t: quiz.questions[0].id, pos: 1, changes: 1, revisit: false });
    expect(qs[1]).toMatchObject({ t: quiz.questions[1].id, pos: 2, changes: 0 });
    const done = cap.items().find((x) => x.e === "test_complete")!;
    expect(done.t).toBe("full");
    expect(done.ms).toBeGreaterThan(0);
    expect(done.ms).toBeLessThanOrEqual(30 * 60 * 1000);
    for (const b of cap.raw) expect(b.length).toBeLessThanOrEqual(4096);
    // 정해진 칸만(고른 선지·닉네임·결과 주소가 끼지 않게)
    const allowed = ["e", "t", "ms", "pos", "changes", "revisit", "scroll"];
    for (const x of cap.items()) expect(Object.keys(x).filter((k) => !allowed.includes(k))).toEqual([]);
    const all = cap.raw.join("\n");
    expect(all).not.toContain("시간재기");
    expect(all).not.toContain("#r=");
  });

  test("'이전'으로 돌아간 문항은 revisit", async ({ page }) => {
    const cap = captureTiming(page);
    await page.goto("/test/#full");
    await waitHydrated(page);
    await (await fillNickname(page, "되돌")).click();
    const [q0, q1] = quiz.questions;
    await page.locator(`input[type=radio][name="${q0.id}"]`).nth(0).check();
    await page.getByRole("button", { name: "다음" }).click();
    await page.locator(`input[type=radio][name="${q1.id}"]`).nth(0).check();
    await page.getByRole("button", { name: "이전" }).click();
    await page.locator(`input[type=radio][name="${q0.id}"]`).nth(2).check();
    await page.getByRole("button", { name: "다음" }).click();
    // 문항 시간은 모아 두었다가 화면을 떠날 때 묶어 보낸다
    await pagehide(page);
    await expect.poll(() => cap.items().filter((x) => x.e === "question_time").length).toBe(2);
    expect(cap.items().filter((x) => x.e === "question_time")[1]).toMatchObject({ t: q0.id, pos: 1, changes: 1, revisit: true });
  });

  test("결과 화면: 떠날 때 page_time(result, 활성 시간, 스크롤 구간) 한 번, run 없음", async ({ page }) => {
    const cap = captureTiming(page);
    const answers = answersBy((i, n) => (i * 3 + 1) % n);
    const person = rank(answers)[0].id;
    await page.goto(resultUrl(person, answers));
    await expect(page.locator("#top-person")).toBeVisible();
    await waitHydrated(page);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(100); // 스크롤 측정은 다음 프레임
    await mainTabs(page).getByRole("link", { name: "철학자" }).click();
    await expect(page).toHaveURL(/\/philosophers\/$/);
    await expect.poll(() => cap.items().filter((x) => x.e === "page_time" && x.t === "result").length).toBe(1);
    const r = cap.items().find((x) => x.t === "result")!;
    expect(r.scroll).toBe(100);
    expect(r.ms).toBeGreaterThan(0);
    expect(cap.bodies.find((b) => b.items.includes(r))!.run).toBeUndefined();

    await pagehide(page);
    await expect.poll(() => cap.items().map((x) => x.t)).toContain("philosophers");
    expect(cap.items().find((x) => x.t === "philosophers")!.scroll).toBeUndefined();
  });

  test("랜덤 결과 화면은 page_time을 남기지 않는다", async ({ page }) => {
    const cap = captureTiming(page);
    await page.goto("/test/");
    await waitHydrated(page);
    const btn = page.getByRole("button", { name: /랜덤 결과/ });
    await waitHydrated(page, btn);
    await btn.click();
    await expect(page.getByText("랜덤 결과(기록 안 됨)")).toBeVisible();
    await waitHydrated(page);
    await mainTabs(page).getByRole("link", { name: "철학자" }).click();
    await expect(page).toHaveURL(/\/philosophers\/$/);
    await pagehide(page);
    await expect.poll(() => cap.items().map((x) => x.t)).toContain("philosophers");
    expect(cap.items().filter((x) => x.t === "result")).toEqual([]);
  });
});
