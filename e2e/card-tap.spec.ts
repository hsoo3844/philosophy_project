import { expect, expectNoAxeViolations, gotoHome, mobileOnly, test, track, waitHydrated } from "./fixtures";

/**
 * 카드 머리 탭으로 펼치고 접기(사용자 12/7). '자세히' 버튼(aria-expanded)이 키보드·스크린리더용 컨트롤로 그대로 남고,
 * 카드를 누르는 것은 마우스·터치 보조 동작이다. 카드 안의 링크·버튼·개념어·펼친 본문은 토글하지 않는다.
 * 초상과 이름은 링크 하나(사진을 눌러도 철학자 페이지로, 사용자 12/7).
 */
const CARD = "anxiety-control-marcus-aurelius";

test.describe("카드 탭 펼침", () => {
  test("카드 머리를 탭하면 펼치고, 본문 탭은 그대로, 머리를 다시 탭하면 접힘", mobileOnly, async ({ page }) => {
    await page.goto("/q/anxiety-control/");
    const card = page.locator(`article#${CARD}`);
    const toggle = card.locator(`#${CARD}-toggle`);
    await waitHydrated(page, toggle);
    await expect(toggle).toHaveAttribute("aria-expanded", "false");

    await card.locator("h3").tap();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(card.locator(`#${CARD}-detail`)).toBeVisible();

    // 펼친 본문(원문 제목 자리)을 눌러도 접히지 않는다
    await card.locator(`#${CARD}-detail h4`).first().tap();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");

    // 원어 펼치기('왜?' 버튼)는 그 동작만
    const why = card.getByRole("button", { name: /원어로 보기/ });
    await why.tap();
    await expect(why).toHaveAttribute("aria-expanded", "true");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");

    // 글자를 선택해 둔 채로 머리를 누르면 접지 않는다
    await card.locator("h3").evaluate((h) => {
      const r = document.createRange();
      r.selectNodeContents(h);
      getSelection()!.removeAllRanges();
      getSelection()!.addRange(r);
    });
    await card.locator("h3").dispatchEvent("click");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await page.evaluate(() => getSelection()!.removeAllRanges());

    // 머리(굵은 한 줄)를 다시 누르면 접힌다
    await card.locator("h3").tap();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(card.locator(`#${CARD}-detail`)).toBeHidden();
    await expectNoAxeViolations(page, `article#${CARD}`);
  });

  test("키보드로 '자세히'가 그대로 동작하고 카드 자체는 탭 정지가 아니다", mobileOnly, async ({ page }) => {
    await page.goto("/q/anxiety-control/");
    const card = page.locator(`article#${CARD}`);
    const toggle = card.getByRole("button", { name: /^자세히/ });
    await waitHydrated(page, toggle);
    await expect(card).not.toHaveAttribute("tabindex");
    await expect(card).not.toHaveAttribute("role");
    await toggle.focus();
    await page.keyboard.press("Enter");
    const fold = card.locator(`#${CARD}-toggle`);
    await expect(fold).toHaveAttribute("aria-expanded", "true");
    await expect(fold).toBeFocused();
    await page.keyboard.press("Space");
    await expect(fold).toHaveAttribute("aria-expanded", "false");
    // 이름·사진 링크 하나 다음이 '자세히' 버튼(초상이 따로 탭 정지가 되지 않음)
    const link = card.getByRole("link", { name: "마르쿠스 아우렐리우스" });
    await expect(link).toHaveCount(1);
    await link.focus();
    await page.keyboard.press("Tab");
    await expect(fold).toBeFocused();
  });

  test("이름 링크 탭은 철학자 페이지로 이동(토글 안 함)", mobileOnly, async ({ page }) => {
    await page.goto("/q/anxiety-control/");
    const card = page.locator(`article#${CARD}`);
    const link = card.getByRole("link", { name: "마르쿠스 아우렐리우스" });
    await waitHydrated(page, link);
    await link.getByText("마르쿠스 아우렐리우스").tap();
    await expect(page).toHaveURL(/\/philosophers\/marcus-aurelius\/$/);
  });

  // 12/7 푸코 초상이 생겨 실루엣인 철학자가 없다. 마지막으로 소묘가 생긴 푸코로 확인.
  test("사진 탭도 철학자 페이지로 이동(푸코 초상 포함)", mobileOnly, async ({ page }) => {
    await page.goto("/q/anxiety-control/");
    const photo = page.locator(`article#${CARD} a[href="/philosophers/marcus-aurelius/"] img`);
    await waitHydrated(page, photo);
    await photo.tap();
    await expect(page).toHaveURL(/\/philosophers\/marcus-aurelius\/$/);

    await page.goto("/q/life-freedom/");
    const foucault = page.locator('article#life-freedom-michel-foucault a[href="/philosophers/michel-foucault/"] img');
    await expect(foucault).toHaveAttribute("src", "/portraits/michel-foucault.webp");
    await waitHydrated(page, foucault);
    await foucault.tap();
    await expect(page).toHaveURL(/\/philosophers\/michel-foucault\/$/);
  });

  test("개념어 탭은 시트만 열고 카드는 그대로", mobileOnly, async ({ page }) => {
    await page.goto(`/q/anxiety-control/#${CARD}`);
    const card = page.locator(`article#${CARD}`);
    const term = card.getByRole("button", { name: "평정 풀이 보기" });
    await waitHydrated(page, term);
    await term.tap();
    const sheet = page.getByRole("dialog", { name: "평정(예시)" });
    await expect(sheet).toBeVisible();
    await sheet.getByRole("button", { name: /닫기/ }).tap();
    await expect(sheet).toHaveCount(0);
    await expect(card.locator(`#${CARD}-toggle`)).toHaveAttribute("aria-expanded", "true");
  });

  test("홈 질문 팝업 안에서도 카드 탭으로 펼치고 접힘", mobileOnly, async ({ page }) => {
    await gotoHome(page);
    await track(page).locator('li[data-active="true"] a').first().click();
    const dlg = page.getByRole("dialog");
    const card = dlg.locator("article").first();
    await expect(card).toBeVisible();
    const toggle = card.locator('button[id$="-toggle"]');
    await waitHydrated(page, toggle);
    await card.locator("h3").tap();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(dlg).toBeVisible();
    await card.locator("h3").tap();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expectNoAxeViolations(page, "dialog[open]");
  });
});
