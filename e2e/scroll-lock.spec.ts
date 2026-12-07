import type { Page } from "@playwright/test";
import { loadMyths } from "../src/lib/content/myths-data";
import { mythHref } from "../src/lib/content/myth-labels";
import { nameOf } from "./content";
import { expect, gotoHome, mobileOnly, test, track, waitHydrated } from "./fixtures";

/**
 * 팝업의 배경 스크롤 잠금이 다른 페이지로 옮겨 간 뒤 남지 않는다(사용자 12/7 신고 "카드 -> 철학자 들어가면 밑으로 스크롤이 안돼").
 * 홈 질문 팝업 안 카드의 이름·사진 링크(next/link)로 옮겨 가면 html의 overflow: hidden이 남아 철학자 페이지가 스크롤되지 않았다.
 * window.scrollTo는 overflow: hidden이어도 움직이므로 사용자 스크롤(휠)로 끝까지 내려 본다.
 */
test.use({ viewport: { width: 375, height: 812 } });

async function expectScrollsToBottom(page: Page) {
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).not.toBe("hidden");
  await page.mouse.move(187, 400);
  await expect
    .poll(
      async () => {
        await page.mouse.wheel(0, 4000);
        return page.evaluate(() => {
          const se = document.scrollingElement!;
          return Math.ceil(se.scrollTop + window.innerHeight) >= se.scrollHeight - 2;
        });
      },
      { message: "휠로 맨 아래까지 내려간다" },
    )
    .toBe(true);
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await expect(page.locator("body > footer, footer").last()).toBeInViewport();
}

test.describe("팝업에서 옮겨 간 페이지의 스크롤", () => {
  test("홈 질문 팝업 → 카드 이름 링크 → 철학자 페이지, 뒤로 와서 팝업을 닫으면 홈도 스크롤된다", mobileOnly, async ({ page }) => {
    await gotoHome(page);
    await track(page).locator('li[data-active="true"] a').first().click();
    const dlg = page.getByRole("dialog");
    await expect(dlg.locator("article").first()).toBeVisible();
    // 팝업이 열린 동안은 배경이 잠긴다(그대로)
    await expect.poll(() => page.evaluate(() => document.documentElement.style.overflow)).toBe("hidden");

    const link = dlg.locator('article a[href^="/philosophers/"]').first();
    await waitHydrated(page, link);
    await link.click();
    await expect(page).toHaveURL(/\/philosophers\/[^/]+\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectScrollsToBottom(page);

    // 뒤로 오면 팝업이 다시 열리고(12/7, e2e/back-restore.spec.ts) 닫으면 홈이 스크롤된다
    await page.goBack();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL("/");
    await expectScrollsToBottom(page);
  });

  test("쟁점 페이지 → 카드 이름 링크 → 철학자 페이지", mobileOnly, async ({ page }) => {
    await page.goto("/q/anxiety-control/");
    const link = page.locator("article#anxiety-control-marcus-aurelius").getByRole("link", { name: "마르쿠스 아우렐리우스" });
    await waitHydrated(page, link);
    await link.click();
    await expect(page).toHaveURL(/\/philosophers\/marcus-aurelius\/$/);
    await expectScrollsToBottom(page);
  });

  test("'그 말, 진짜?' 팝업 → 함께 보기 링크 → 철학자 페이지", mobileOnly, async ({ page }) => {
    const m = loadMyths().find((x) => x.status === "approved");
    test.skip(!m, "공개 항목이 없어 페이지가 없음");
    await page.goto("/myths/");
    const item = page.locator(`main ul a[href="${mythHref(m!.id)}"]`);
    await waitHydrated(page, item);
    await item.click();
    const dlg = page.getByRole("dialog");
    await expect(dlg).toBeVisible();
    await dlg.getByRole("link", { name: new RegExp(`^${nameOf(m!.philosopher)} 페이지`) }).click();
    await expect(page).toHaveURL(new RegExp(`/philosophers/${m!.philosopher}/$`));
    await expectScrollsToBottom(page);
  });

  test("개념 시트 → 관련 카드 링크 → 쟁점 페이지", mobileOnly, async ({ page }) => {
    await page.goto("/q/anxiety-control/#anxiety-control-marcus-aurelius");
    const term = page.locator("article#anxiety-control-marcus-aurelius").getByRole("button", { name: "평정 풀이 보기" });
    await waitHydrated(page, term);
    await term.click();
    const sheet = page.getByRole("dialog", { name: "평정(예시)" });
    await sheet.getByRole("link", { name: "운명을 사랑하라" }).click();
    await expect(page).toHaveURL(/#anxiety-control-nietzsche$/);
    await expectScrollsToBottom(page);
  });
});
