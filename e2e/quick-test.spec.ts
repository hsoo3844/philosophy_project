import quick from "../content/quick-test.json";
import { expect, expectNoAxeViolations, mobileOnly, test, waitHydrated } from "./fixtures";

const TOTAL = quick.stages.reduce((n, s) => n + s.slots.length, 0);

test.describe("1단계 테스트(초안, /test/quick/)", () => {
  test("시작 → 버튼·끌기·키보드로 끝까지 → 결말·닮은 철학자, axe 0, 375 넘침 0", mobileOnly, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/test/quick/");
    await waitHydrated(page);
    await expect(page.getByRole("heading", { name: "1단계 테스트" })).toBeVisible();
    await expectNoAxeViolations(page);
    await page.getByRole("button", { name: "출발하기" }).click();
    await expect(page.getByText(`1 / ${TOTAL}`)).toBeVisible();
    await expectNoAxeViolations(page);

    // 끌기 1번(오른쪽 = 나다): 다음 카드로
    const card = page.locator("[data-card]");
    const first = await card.getAttribute("data-card");
    const b = (await card.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2 + 160, b.y + b.height / 2 + 4, { steps: 10 });
    await page.mouse.up();
    await expect(page.getByText(`2 / ${TOTAL}`)).toBeVisible();
    expect(await card.getAttribute("data-card")).not.toBe(first);

    // 키보드 ← 1번
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByText(`3 / ${TOTAL}`)).toBeVisible();

    // 나머지는 버튼으로
    for (let i = 3; i <= TOTAL; i++) {
      await page.getByRole("button", { name: i % 2 ? "나다" : "아니다" }).click();
      if (i < TOTAL) await expect(page.getByText(`${i + 1} / ${TOTAL}`)).toBeVisible();
    }
    const title = page.locator("#quick-ending-title");
    await expect(title).toBeVisible();
    expect(quick.endings.map((e) => e.title)).toContain((await title.textContent())?.trim());
    await expect(page.getByText("이 삶과 닮은 철학자")).toBeVisible();
    await expect(page.getByText(/이 결말에 닿는 비율 약/)).toBeVisible();
    await expect(page.getByRole("link", { name: "2단계 테스트로 더 자세히" })).toHaveAttribute("href", "/test/");
    await expectNoAxeViolations(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });

  test("엔딩 바로가기(개발용): 목록에서 결말 몇 개가 실제 결과 화면으로 열리고, 주소(#ending=)로도 열림", mobileOnly, async ({ page }) => {
    await page.goto("/test/quick/");
    await waitHydrated(page);
    await page.getByRole("button", { name: /엔딩 바로가기/ }).click();
    for (const id of ["h-rainbow", "deep-stoic", "lean-taoist-buddhist", "mix-community"]) {
      const ending = quick.endings.find((e) => e.id === id)!;
      await page.locator(`a[href="#ending=${id}"]`).click();
      await expect(page.locator("#quick-ending-title")).toHaveText(ending.title);
      await expect(page.getByText("이 삶과 닮은 철학자")).toBeVisible();
      await page.getByRole("button", { name: /결말 목록으로/ }).click();
      await expect(page.locator(`a[href="#ending=${id}"]`)).toBeVisible();
    }
    await page.goto("/test/quick/#ending=h-all-no");
    await page.reload();
    await waitHydrated(page);
    await expect(page.locator("#quick-ending-title")).toHaveText(quick.endings.find((e) => e.id === "h-all-no")!.title);
    await expect(page.getByText("드문 결말")).toBeVisible();
  });
});
