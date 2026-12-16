import type { Page } from "@playwright/test";
import { expect, expectNoAxeViolations, mobileOnly, test, waitHydrated } from "./fixtures";

/**
 * 이지선다 결말의 닮은 철학자 '더 알아보기'·카드 링크는 결과 화면과 같은 팝업(12/7 사용자 결정 ①, 점검 문서 2026-12-16 A3).
 * - 1탭에 팝업, 화면 이동 없음(결말 요소가 그대로 남음). 주소 규칙은 결과 화면 팝업과 같다(/philosophers/<id>/, /q/<질문>/#<카드>).
 * - 닫기·뒤로 가기로 닫히면 결말 그대로(스크롤 포함). 결말 요소 수는 바뀌지 않는다.
 * - 새로 시작하는 버튼([자세한 테스트])은 이동 그대로.
 */
test.use({ viewport: { width: 375, height: 667 } });

const ENDING = "/test/quick/#ending=lean-epicurean-community";
const ending = (page: Page) => page.locator("section[aria-labelledby=quick-ending-title]");
const count = (page: Page) => ending(page).evaluate((el) => el.querySelectorAll("*").length);

async function open(page: Page) {
  await page.goto(ENDING);
  await waitHydrated(page);
  await expect(page.locator("#quick-ending-title")).toBeVisible();
}

test.describe("이지선다 결말 팝업(A3)", () => {
  test("'더 알아보기' → 철학자 팝업(1탭, 이동 없음), 닫기 → 결말·스크롤 그대로, 요소 수 그대로", mobileOnly, async ({ page }) => {
    await open(page);
    const before = await count(page);
    const more = ending(page).locator('a[href^="/philosophers/"]');
    await expect(more).toHaveCount(1);
    const href = (await more.getAttribute("href"))!;
    await more.scrollIntoViewIfNeeded();
    const y = await page.evaluate(() => Math.round(window.scrollY));
    expect(y).toBeGreaterThan(0);

    await more.click();
    const dlg = page.locator("dialog[open]");
    await expect(dlg).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(dlg.getByRole("heading", { level: 2 }).first()).toBeVisible();
    await expect(dlg.getByRole("link", { name: /페이지로 열기/ })).toHaveAttribute("href", href);
    await expect(ending(page)).toBeAttached(); // 화면 이동 없음
    await expectNoAxeViolations(page);

    await dlg.getByRole("button", { name: /닫기/ }).click();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(page).toHaveURL(/\/test\/quick\/#ending=/);
    await expect(more).toBeFocused();
    expect(await page.evaluate(() => Math.round(window.scrollY))).toBe(y);
    expect(await count(page)).toBe(before);
  });

  test("카드 → 질문 팝업(그 카드 펼침), 뒤로 가기 → 결말·스크롤 그대로", mobileOnly, async ({ page }) => {
    await open(page);
    const card = ending(page).locator('#quick-cards ~ ul a[href^="/q/"]').first();
    const href = (await card.getAttribute("href"))!;
    expect(href).toMatch(/^\/q\/[a-z0-9-]+\/#[a-z0-9-]+$/);
    const id = href.split("#")[1];
    await card.scrollIntoViewIfNeeded();
    const y = await page.evaluate(() => Math.round(window.scrollY));

    await card.click();
    const dlg = page.locator("dialog[open]");
    await expect(dlg).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${href.replace(/[/#]/g, "\\$&")}$`));
    await expect(dlg.locator(`[id="${id}-toggle"]`)).toHaveAttribute("aria-expanded", "true");

    await page.goBack();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(page).toHaveURL(/\/test\/quick\/#ending=/);
    await expect(page.locator("#quick-ending-title")).toBeVisible();
    expect(await page.evaluate(() => Math.round(window.scrollY))).toBe(y);
  });

  test("새로 시작하는 버튼은 이동 그대로: '자세한 테스트'", mobileOnly, async ({ page }) => {
    await open(page);
    await ending(page).getByRole("link", { name: "자세한 테스트" }).click();
    await expect(page).toHaveURL(/\/test\/#full$/);
    await expect(page.locator("dialog[open]")).toHaveCount(0);
  });
});
