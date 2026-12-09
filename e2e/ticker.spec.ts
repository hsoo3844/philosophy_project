import type { Page } from "@playwright/test";
import { expect, expectNoAxeViolations, expectNoHorizontalOverflow, gotoHome, test } from "./fixtures";

/**
 * 홈 흐르는 문장 띠(12/9 사용자 결정, QuoteTicker.tsx).
 * 기본 설정(playwright.config: 동작 줄이기)에서는 흐르지 않고 한 문장, 흐르는 모드는 따로 켜서 본다.
 */
const band = (page: Page) => page.locator("section.ticker");
const shiftX = (page: Page) =>
  page.locator(".ticker-item").first().evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);

test.describe("홈 흐르는 문장 띠", () => {
  test("오늘의 한 문장 바로 아래, 높이 44px 고정, 멈춤 버튼 44px, 넘침·axe 0", async ({ page }) => {
    await gotoHome(page);
    const b = band(page);
    await expect(b.getByRole("link").first()).toBeVisible();
    await expect(b.getByRole("heading", { name: /원문 발췌/ })).toBeVisible();
    const box = (await b.boundingBox())!;
    expect(box.height).toBe(44);
    const daily = (await page.locator("section[aria-labelledby='daily-title']").boundingBox())!;
    expect(box.y - (daily.y + daily.height)).toBeLessThanOrEqual(12);
    const btn = b.getByRole("button", { name: "흐르는 문장 멈추기" });
    const bb = (await btn.boundingBox())!;
    expect(bb.width).toBeGreaterThanOrEqual(44);
    expect(bb.height).toBeGreaterThanOrEqual(44);
    await btn.click();
    await expect(b.getByRole("button", { name: "흐르는 문장 다시 흐르게" })).toBeVisible();
    await expect(b).toHaveAttribute("data-run", "false");
    await expectNoHorizontalOverflow(page);
    await expectNoAxeViolations(page, "section.ticker");
  });

  test("동작 줄이기: 흐르지 않고 '문장 — 철학자' 한 줄", async ({ page }) => {
    await gotoHome(page);
    await expect(page.locator(".ticker-item")).toHaveCount(0);
    await expect(band(page).getByRole("link")).toHaveCount(1);
    await expect(band(page).getByRole("link")).toHaveText(/^“.+”\s*— \S/);
  });

  test("문장을 누르면 그 카드를 펼친 질문 팝업, 닫으면 홈", async ({ page }) => {
    await gotoHome(page);
    const link = band(page).getByRole("link").first();
    const href = (await link.getAttribute("href"))!;
    expect(href).toMatch(/^\/q\/[^/]+\/#.+/);
    const card = href.split("#")[1];
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${href.replace(/[/#]/g, "\\$&")}$`));
    const dialog = page.getByRole("dialog");
    await expect(dialog.locator(`[id="${card}-toggle"]`)).toHaveAttribute("aria-expanded", "true");
    await expect(dialog.locator(`[id="${card}"]`)).toBeInViewport();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/$/);
  });

  test.describe("흐르는 모드", () => {
    test.use({ reducedMotion: "no-preference" });

    test("transform으로 흐르고, 버튼·포커스면 멈춘다", async ({ page }) => {
      await gotoHome(page);
      await expect(page.locator(".ticker-item").first()).toBeAttached();
      await expect.poll(() => band(page).getAttribute("data-run")).toBe("true");
      const a = await shiftX(page);
      await expect.poll(() => shiftX(page)).toBeLessThan(a - 10);
      await band(page).getByRole("button", { name: "흐르는 문장 멈추기" }).click();
      await expect(band(page)).toHaveAttribute("data-run", "false");
      const p = await shiftX(page);
      await page.waitForTimeout(500);
      expect(await shiftX(page)).toBe(p);
      await band(page).getByRole("button", { name: "흐르는 문장 다시 흐르게" }).click();
      await page.mouse.move(0, 0);
      await expect(band(page)).toHaveAttribute("data-run", "true");
      // 문장 링크에 키보드 포커스가 오면 멈춤
      await page.locator(".ticker-item a").first().focus();
      await expect(band(page)).toHaveAttribute("data-run", "false");
      await expectNoHorizontalOverflow(page);
    });
  });
});
