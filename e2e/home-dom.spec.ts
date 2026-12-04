import { counter, expect, gotoHome, test, track, waitCardSettled } from "./fixtures";

/**
 * 홈 DOM 줄이기(12/4): 카드 넘기기는 지금 카드 ±2장만 겉면 전체, 나머지는 제목 링크만.
 * 줄 높이는 처음에 전체를 그려 잰 값으로 고정 → 넘겨도 높이·아래 내용 위치가 그대로여야 한다.
 */
test.describe("홈 DOM", () => {
  test("DOM 1,500개 이하, 겉면 전체는 지금 카드 ±2장", async ({ page }) => {
    await gotoHome(page);
    await expect.poll(() => page.evaluate(() => document.getElementsByTagName("*").length)).toBeLessThanOrEqual(1500);
    const full = track(page).locator("li[data-index]:has([aria-label='갈래'])");
    await expect(full).toHaveCount(3); // 0번 카드 기준: 0·1·2
  });

  test("넘겨도 줄 높이와 아래 내용 위치가 그대로, 가벼운 카드도 넘기면 전체로 바뀜", async ({ page }) => {
    await gotoHome(page);
    const ul = track(page);
    const h0 = (await ul.boundingBox())!.height;
    const docY = () => counter(page).evaluate((e) => Math.round(e.getBoundingClientRect().top + window.scrollY));
    const y0 = await docY();
    await ul.focus();
    for (let k = 0; k < 6; k++) {
      await page.keyboard.press("ArrowRight");
      await expect(counter(page)).toHaveText(new RegExp(`^${k + 2} /`));
      await waitCardSettled(page);
      expect((await ul.boundingBox())!.height).toBe(h0);
      expect(await docY()).toBe(y0);
    }
    // 지금 카드는 늘 겉면 전체(갈래·철학자 한 줄이 있음)
    await expect(ul.locator("li[data-active='true'] [aria-label='갈래']")).toBeVisible();
  });
});
