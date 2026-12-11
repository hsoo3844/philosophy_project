import quick from "../content/quick-test.json";
import type { Page } from "@playwright/test";
import { expect, expectNoAxeViolations, mobileOnly, test, waitHydrated } from "./fixtures";

/**
 * 결말 화면 맨 위 '살아온 삶' 그림(사용자 12/11, src/components/quick/LifePortrait.tsx · docs/content/quick-portrait.md):
 * 결말마다 그림·대체 글(결말 이름), 375×667에서 그림이 첫 화면 위쪽 약 40%·결말 이름이 첫 화면 안, 같은 답 → 같은 그림.
 */
const TOTAL = quick.stages.reduce((n, s) => n + s.slots.length, 0);
const portrait = (page: Page) => page.locator("[data-portrait]");

async function answerAll(page: Page) {
  const card = page.locator("[data-card]");
  for (let i = 1; i <= TOTAL; i++) {
    if (!(await card.isVisible())) await page.locator("[data-walker]").locator("..").click({ position: { x: 12, y: 12 } });
    await expect(card).toBeVisible();
    await page.locator(`button[data-side=${i % 3 ? "yes" : "no"}]`).click();
  }
}

test.describe("이지선다 결말 그림", () => {
  test("결말 전체: 그림·대체 글(결말 이름), 그림은 첫 화면 위쪽 36~48%, 결말 이름이 첫 화면 안, 길 장면은 숨김", mobileOnly, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/test/quick/");
    await waitHydrated(page);
    await page.getByRole("button", { name: /엔딩 바로가기/ }).click();
    const seen = new Set<string>();
    for (const e of quick.endings) {
      await page.locator(`a[href="#ending=${e.id}"]`).click();
      await expect(page.locator("#quick-ending-title")).toContainText(e.title);
      await page.evaluate(() => window.scrollTo(0, 0));
      const img = portrait(page).locator("svg[role=img]");
      await expect(img).toBeVisible();
      await expect(img).toHaveAttribute("aria-label", new RegExp(`^${e.title}: 여든 살 당신, `));
      const key = (await portrait(page).getAttribute("data-portrait"))!;
      expect(key.startsWith(`${e.id}|`)).toBe(true);
      seen.add(key);
      const box = (await portrait(page).boundingBox())!;
      expect(box.height / 667).toBeGreaterThan(0.36);
      expect(box.height / 667).toBeLessThan(0.48);
      expect(box.y).toBeLessThan(120);
      const title = (await page.locator("#quick-ending-title").boundingBox())!;
      expect(title.y + title.height).toBeLessThanOrEqual(667);
      await expect(page.locator("[data-walker]")).toBeHidden();
      await page.getByRole("button", { name: /결말 목록으로/ }).click();
    }
    expect(seen.size).toBe(quick.endings.length);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });

  test("같은 답 → 같은 그림: 끝까지 넘긴 결과 → 철학자 링크 → 뒤로 · 새로 고침에도 그대로, '초안' 안내 줄 없음", mobileOnly, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/test/quick/");
    await waitHydrated(page);
    await page.getByRole("button", { name: "출발하기" }).click();
    await answerAll(page);
    await expect(page.locator("#quick-ending-title")).toBeVisible();
    const key = (await portrait(page).getAttribute("data-portrait"))!;
    const svg = await portrait(page).innerHTML();
    const result = page.locator("section[aria-labelledby=quick-ending-title]");
    await expect(result).not.toContainText("서버로 보내지 않고");
    await expect(result).not.toContainText("초안");
    await result.locator('a[href^="/philosophers/"]').first().click();
    await expect(page).toHaveURL(/\/philosophers\/[a-z-]+\/$/);
    await page.goBack();
    await expect(portrait(page)).toHaveAttribute("data-portrait", key);
    expect(await portrait(page).innerHTML()).toBe(svg);
    await page.reload();
    await waitHydrated(page);
    await expect(portrait(page)).toHaveAttribute("data-portrait", key);
    expect(await portrait(page).innerHTML()).toBe(svg);
  });

  for (const scheme of ["light", "dark"] as const)
    test(`그림 결말 화면 axe 0·넘침 0(${scheme})`, async ({ page }, info) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto("/test/quick/#ending=lean-epicurean-community");
      await waitHydrated(page);
      await expect(portrait(page).locator("svg[role=img]")).toBeVisible();
      await expect(page.locator("#quick-ending-title")).toBeInViewport();
      await expectNoAxeViolations(page);
      const width = info.project.name === "mobile" ? 390 : 1280;
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
});
