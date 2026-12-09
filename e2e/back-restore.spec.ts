import type { Page } from "@playwright/test";
import { answersBy, nameOf, publicCardsOf, rank, resultUrl } from "./content";
import { expect, gotoHome, moveToQuestionWithCards, test, track, waitHydrated } from "./fixtures";

/**
 * 팝업 안 링크로 다른 페이지에 갔다가 뒤로 오면 팝업이 다시 열린다(12/7 신고: 주소는 /q/<id>/·/philosophers/<id>/인데 화면은 팝업 없는 홈·결과).
 * 열 때 history.state에 팝업 정보를 적어 두고 처음 그릴 때·popstate·pageshow에 맞춘다(src/components/modal/RouteDialog.tsx).
 * 새로고침하면 그 주소의 단독 페이지(그대로). 배경 스크롤 잠금은 팝업과 함께 다시 걸리고 닫으면 풀린다.
 */
test.use({ viewport: { width: 375, height: 812 } });

const overflow = (page: Page) => page.evaluate(() => document.documentElement.style.overflow);

async function expectUnlocked(page: Page) {
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await expect.poll(() => overflow(page)).toBe("");
  await page.mouse.move(187, 400);
  await page.mouse.wheel(0, 600);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
}

// 사용자 12/7 재신고 경로 그대로: "메인 페이지 -> 카드 -> 철학자 이후 뒤로가기 하면 바로 메인 페이지로 가버림"
test("홈 → 질문 카드(팝업) → 카드 펼침 → 카드 안 철학자 링크 → 뒤로: 같은 질문·같은 카드 펼침·같은 스크롤, 한 번 더 뒤로면 팝업 닫힌 홈", async ({ page }) => {
  await gotoHome(page);
  await moveToQuestionWithCards(page, publicCardsOf);
  await track(page).locator('li[data-active="true"] a').first().click();
  const dlg = page.getByRole("dialog");
  await expect(dlg.locator("article").first()).toBeVisible();
  const qUrl = page.url();
  expect(qUrl).toMatch(/\/q\/[^/]+\/$/);
  const title = await dlg.getByRole("heading", { level: 2 }).first().textContent();
  await expect.poll(() => overflow(page)).toBe("hidden");

  // 둘째 카드를 펼치고(첫 카드는 접힌 채) 그 카드가 위에 오도록 팝업 안을 스크롤한 뒤, 그 카드의 철학자 이름 링크
  const cards = dlg.locator("article[id]");
  const card = cards.nth(1);
  const cardId = (await card.getAttribute("id"))!;
  const firstId = (await cards.first().getAttribute("id"))!;
  await card.locator(`[id="${cardId}-toggle"]`).click();
  await expect(card.locator(`[id="${cardId}-toggle"]`)).toHaveAttribute("aria-expanded", "true");
  await card.evaluate((el) => el.closest("dialog")!.scrollBy({ top: el.getBoundingClientRect().top - 80 }));
  const scroll = await dlg.evaluate((el) => el.scrollTop);
  expect(scroll).toBeGreaterThan(100);
  const link = card.locator('a[href^="/philosophers/"]').first();
  await waitHydrated(page, link);
  await link.click();
  await expect(page).toHaveURL(/\/philosophers\/[^/]+\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(qUrl);
  await expect(dlg).toBeVisible();
  await expect(dlg.getByRole("heading", { level: 2 }).first()).toHaveText(title!);
  await expect(dlg.locator(`[id="${cardId}-toggle"]`)).toHaveAttribute("aria-expanded", "true");
  await expect(dlg.locator(`[id="${firstId}-toggle"]`)).toHaveAttribute("aria-expanded", "false");
  await expect.poll(() => dlg.evaluate((el) => el.scrollTop)).toBeGreaterThanOrEqual(scroll - 2);
  expect(await dlg.evaluate((el) => el.scrollTop)).toBeLessThanOrEqual(scroll + 2);
  await expect.poll(() => overflow(page)).toBe("hidden");

  // 한 번 더 뒤로: 팝업 닫힌 홈, 잠금 풀림
  await page.goBack();
  await expect(page).toHaveURL("/");
  await expectUnlocked(page);

  // 앞으로 가기로 그 기록에 다시 오면 팝업도 다시 열린다
  await page.goForward();
  await expect(page).toHaveURL(qUrl);
  await expect(dlg).toBeVisible();

  // 닫기 버튼으로 닫으면 홈
  await dlg.getByRole("button", { name: /닫기/ }).click();
  await expect(page).toHaveURL("/");
  await expectUnlocked(page);
});

test("다시 연 질문 팝업 주소를 새로고침하면 단독 페이지(팝업 없음)", async ({ page }) => {
  await gotoHome(page);
  await track(page).locator('li[data-active="true"] a').first().click();
  const dlg = page.getByRole("dialog");
  const link = dlg.locator('article a[href^="/philosophers/"]').first();
  await waitHydrated(page, link);
  const title = await dlg.getByRole("heading", { level: 2 }).first().textContent();
  await link.click();
  await expect(page).toHaveURL(/\/philosophers\//);
  await page.goBack();
  await expect(dlg).toBeVisible();
  await page.reload();
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title!);
  await expect.poll(() => overflow(page)).toBe("");
});

function answersFor(id: string) {
  let seed = 11;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let k = 0; k < 40000; k++) {
    const a = answersBy((_, n) => Math.floor(rnd() * n));
    if (rank(a)[0].id === id) return a;
  }
  throw new Error(`${id}이 1위인 답을 못 찾음`);
}

test("결과 철학자 팝업 → 질문 페이지 → 뒤로: 철학자 팝업이 열린 채 잠김, 닫으면 결과 그대로·잠금 해제", async ({ page }) => {
  const TOP = "nietzsche";
  await page.goto(resultUrl(TOP, answersFor(TOP)));
  await waitHydrated(page);
  await expect(page.locator("#top-person")).toBeVisible();
  await page.getByRole("link", { name: `더 알아보기: ${nameOf(TOP)}` }).click();
  const dlg = page.getByRole("dialog", { name: nameOf(TOP) });
  const q = dlg.locator('a[href^="/q/"]').first();
  await expect(q).toBeVisible();
  await q.click();
  await expect(page).toHaveURL(/\/q\/[^/]+\/(#.*)?$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`/philosophers/${TOP}/$`));
  await expect(dlg).toBeVisible();
  await expect(dlg.getByRole("heading", { level: 2, name: nameOf(TOP) })).toBeVisible();
  await expect.poll(() => overflow(page)).toBe("hidden");

  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(new RegExp(`/result/${TOP}/#r=`));
  await expect(page.locator("#top-person")).toContainText(nameOf(TOP));
  await expectUnlocked(page);
});
