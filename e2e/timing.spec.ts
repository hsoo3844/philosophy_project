import type { Page } from "@playwright/test";
import quick from "../content/quick-test.json";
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

const QUICK_TOTAL = quick.stages.reduce((n, s) => n + s.slots.length, 0);
/** 이지선다: 몸짓 컷 중이면 장면을 눌러 건너뛰고 카드가 보일 때 오른쪽(yes)·왼쪽(no) 버튼으로 답한다(quick-test.spec과 같음). */
async function quickAnswer(page: Page, sw: "yes" | "no") {
  const card = page.locator("[data-card]");
  if (!(await card.isVisible())) await page.locator("[data-walker]").locator("..").click({ position: { x: 12, y: 12 } });
  await expect(card).toBeVisible();
  await page.locator(`button[data-side=${sw}]`).click();
}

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

  test("이지선다(12/16): 카드 고민 시간·완주가 run 하나로, 결말 화면 시간, 고른 쪽·닉네임은 없다", async ({ page }) => {
    test.slow();
    const cap = captureTiming(page);
    await page.goto("/test/quick/");
    const nick = page.getByLabel(/닉네임/);
    await waitHydrated(page, nick);
    await nick.fill("이지기록");
    await page.getByRole("button", { name: "출발하기" }).click();

    // 1번 카드를 넘긴 뒤 '이전 카드'로 돌아와 다시 넘김 → 같은 카드가 revisit으로 한 번 더
    await quickAnswer(page, "yes");
    await expect(page.getByText(`2 / ${QUICK_TOTAL}`)).toBeVisible();
    await page.getByRole("button", { name: "이전 카드로 돌아가기" }).click();
    await expect(page.getByText(`1 / ${QUICK_TOTAL}`)).toBeVisible();
    for (let i = 1; i <= QUICK_TOTAL; i++) await quickAnswer(page, i % 3 ? "no" : "yes");
    await expect(page.locator("#quick-ending-title")).toBeVisible();

    await expect.poll(() => cap.items().filter((x) => x.e === "test_complete").length).toBe(1);
    const runs = new Set(cap.bodies.filter((b) => b.items.some((x) => x.e !== "page_time")).map((b) => b.run));
    expect(runs.size).toBe(1);
    expect([...runs][0]).toMatch(/^[0-9a-f]{16}$/);
    const cards = cap.items().filter((x) => x.e === "question_time");
    expect(cards).toHaveLength(QUICK_TOTAL + 1);
    const ids = new Set(quick.stages.flatMap((s) => s.slots.flat().map((c) => c.id)));
    for (const c of cards) {
      expect(ids.has(c.t), c.t).toBe(true);
      expect(c.changes).toBe(0);
      expect(c.ms).toBeGreaterThanOrEqual(0);
    }
    expect(cards[0]).toMatchObject({ pos: 1, revisit: false });
    expect(cards[1]).toMatchObject({ t: cards[0].t, pos: 1, revisit: true });
    expect(cards.slice(1).map((c) => c.pos)).toEqual(Array.from({ length: QUICK_TOTAL }, (_, i) => i + 1));
    const done = cap.items().find((x) => x.e === "test_complete")!;
    // 결말 id는 방침 문구 결정 전까지 끔(QuickFlow QUICK_ENDING_TIMING): "quick"만. 켜면 "quick:<결말 id>"
    expect(done.t === "quick" || quick.endings.some((e) => done.t === `quick:${e.id}`), done.t).toBe(true);
    expect(done.ms).toBeGreaterThan(0);

    // 결말 화면을 떠나면 page_time(quick_result, 스크롤 구간) 한 번, run 없음
    await pagehide(page);
    await expect.poll(() => cap.items().filter((x) => x.t === "quick_result").length).toBe(1);
    const r = cap.items().find((x) => x.t === "quick_result")!;
    expect([0, 25, 50, 75, 100]).toContain(r.scroll);
    expect(cap.bodies.find((b) => b.items.includes(r))!.run).toBeUndefined();

    // 정해진 칸만: 고른 쪽(yes/no)·닉네임·행동 문장이 끼지 않게
    const allowed = ["e", "t", "ms", "pos", "changes", "revisit", "scroll"];
    for (const x of cap.items()) expect(Object.keys(x).filter((k) => !allowed.includes(k))).toEqual([]);
    const all = cap.raw.join("\n");
    expect(all).not.toContain("이지기록");
    expect(all).not.toMatch(/"(yes|no)"/);
    for (const b of cap.raw) expect(b.length).toBeLessThanOrEqual(4096);
  });
});
