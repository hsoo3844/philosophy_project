import type { Page } from "@playwright/test";
import { content } from "./content";
import { expect, expectNoAxeViolations, expectNoHorizontalOverflow, gotoHome, mainTabs, mobileOnly, test, track, waitHydrated } from "./fixtures";

/**
 * 늘 보이는 탭 5개(사용자 12/7 "추가 컨텐츠는 숨겨놓지 말고 추가 탭을 만들어"): 질문·테스트·명언 출처·철학자·개념 사전.
 * 모바일(<640px)은 화면 아래 고정 바(56px + safe-area), 640px 이상은 머리글 아래 줄. 지금 탭은 aria-current="page".
 * 고정 바가 본문 끝·지인 검증 띠·팝업을 가리지 않는지, 개념 사전 목록·팝업·단독 페이지도 본다.
 */
const TABS: [string, string, RegExp][] = [
  ["질문", "/", /^\/$/],
  ["테스트", "/test/", /^\/test\/$/],
  ["명언 출처", "/myths/", /^\/myths\/$/],
  ["철학자", "/philosophers/", /^\/philosophers\/$/],
  ["개념 사전", "/concepts/", /^\/concepts\/$/],
];

const path = (page: Page) => new URL(page.url()).pathname;

test.describe("늘 보이는 탭", () => {
  test("탭 5개로 이동하고 지금 탭만 aria-current, 하위 주소(질문·결과·철학자)도 그 탭", async ({ page }) => {
    await gotoHome(page);
    const tabs = mainTabs(page);
    await expect(tabs.getByRole("link")).toHaveText(TABS.map(([label]) => label));
    for (const [label, , re] of TABS) {
      await tabs.getByRole("link", { name: label, exact: true }).click();
      await expect.poll(() => path(page)).toMatch(re);
      await expect(tabs.locator('[aria-current="page"]')).toHaveText(label);
      await expect(tabs.locator("[aria-current]")).toHaveCount(1);
    }
    await page.goto("/q/anxiety-control/");
    await expect(mainTabs(page).locator('[aria-current="page"]')).toHaveText("질문");
    await page.goto("/philosophers/kant/");
    await expect(mainTabs(page).locator('[aria-current="page"]')).toHaveText("철학자");
  });

  test("키보드: Tab으로 탭 링크에 닿고 Enter로 이동", async ({ page }) => {
    await page.goto("/about/");
    await waitHydrated(page);
    const link = mainTabs(page).getByRole("link", { name: "개념 사전" });
    await link.focus();
    await expect(link).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/concepts\/$/);
  });

  test("모바일: 아래 고정 바 56px 안팎, 맨 아래까지 내리면 꼬리말이 바에 가리지 않음, 가로 넘침 없음", mobileOnly, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/about/");
    await waitHydrated(page);
    const bar = (await mainTabs(page).boundingBox())!;
    expect(bar.y + bar.height).toBeCloseTo(812, 0);
    expect(bar.height).toBeGreaterThanOrEqual(52);
    expect(bar.height).toBeLessThanOrEqual(64);
    await page.evaluate(() => window.scrollTo(0, document.scrollingElement!.scrollHeight));
    const last = page.getByRole("navigation", { name: "꼬리말" }).getByRole("link").last();
    const b = (await last.boundingBox())!;
    expect(b.y + b.height).toBeLessThanOrEqual(bar.y);
    await expectNoHorizontalOverflow(page);
    await expectNoAxeViolations(page);
  });

  test("모바일: 지인 검증 띠는 탭 바 바로 위에 쌓인다", mobileOnly, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.addInitScript(() => sessionStorage.setItem("verify:v1", "start"));
    await page.goto("/about/");
    await waitHydrated(page);
    const verify = (await page.getByRole("complementary", { name: "지인 검증 참여 중" }).boundingBox())!;
    const bar = (await mainTabs(page).boundingBox())!;
    expect(Math.abs(verify.y + verify.height - bar.y)).toBeLessThanOrEqual(1);
    // 맨 아래까지 내려도 꼬리말이 띠·탭 바 위에 보인다
    await page.evaluate(() => window.scrollTo(0, document.scrollingElement!.scrollHeight));
    const last = page.getByRole("navigation", { name: "꼬리말" }).getByRole("link").last();
    const b = (await last.boundingBox())!;
    expect(b.y + b.height).toBeLessThanOrEqual(verify.y);
  });

  test("모바일: 결과 화면에서도 아래 탭 바가 보인다(사용자 12/7 결정 C, 결론 카드는 result-fit)", mobileOnly, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/result/kant/");
    await expect(mainTabs(page)).toBeVisible();
    await expect(mainTabs(page).getByRole("link", { name: "테스트" })).toHaveAttribute("aria-current", "page");
  });

  test("모바일: 팝업이 열리면 팝업이 탭 바를 덮는다(탭 바 자리를 누르면 팝업이 받음)", mobileOnly, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await gotoHome(page);
    await track(page).locator('li[data-active="true"] a').first().click();
    const dlg = page.getByRole("dialog");
    await expect(dlg).toBeVisible();
    const inDialog = await page.evaluate(() => !!document.elementFromPoint(187, 812 - 20)?.closest("dialog"));
    expect(inDialog).toBe(true);
  });

  test("데스크톱: 탭은 머리글 아래 줄(고정 아님)", async ({ page, isMobile }) => {
    test.skip(isMobile, "데스크톱만");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/about/");
    await waitHydrated(page);
    const nav = mainTabs(page);
    expect(await nav.evaluate((el) => getComputedStyle(el).position)).toBe("static");
    const header = (await page.locator("header").boundingBox())!;
    const box = (await nav.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(header.y + header.height + 1);
  });
});

test.describe("개념 사전", () => {
  test("목록 → 팝업(주소 바뀜, 근거·카드 링크) → 카드로 갔다가 뒤로 오면 팝업, Esc로 닫힘 · 단독 페이지", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/concepts/");
    await expect(page.getByRole("heading", { level: 1, name: "개념 사전" })).toBeVisible();
    await expect(page.locator("main > div > p").first()).toContainText("원전에서 확인한 곳");
    const items = page.locator("main ul").first().getByRole("link");
    // 공개 풀이 수(명단 10명·숨긴 질문(12/9)으로 누를 카드가 없는 풀이는 빠진다)
    await expect(items).toHaveCount((content.concepts ?? []).filter((x) => x.status === "approved").length);
    await expectNoHorizontalOverflow(page);
    await expectNoAxeViolations(page);

    const first = items.first();
    const href = (await first.getAttribute("href"))!;
    await waitHydrated(page, first);
    await first.click();
    const dlg = page.getByRole("dialog");
    await expect(dlg).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(dlg).toContainText("출처:");
    await expect(dlg.getByRole("heading", { name: "카드", exact: true })).toBeVisible();
    await expectNoAxeViolations(page, "dialog");

    const card = dlg.locator('a[href^="/q/"]').first();
    await card.click();
    await expect(page).toHaveURL(/\/q\/[^/]+\/#/);
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(dlg).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/concepts\/$/);
    await expect(page.locator("dialog[open]")).toHaveCount(0);

    await page.goto(href);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("main")).toContainText("카드");
    await expect(mainTabs(page).locator('[aria-current="page"]')).toHaveText("개념 사전");
  });
});

test.describe("머리글 테마 버튼", () => {
  test("모든 너비에서 버튼 하나: 기기 설정 → 밝게 → 어둡게 → 기기 설정, 새로고침해도 유지, 머리글 상호작용 요소 2개", async ({ page }) => {
    await page.goto("/about/");
    await waitHydrated(page);
    const header = page.locator("body > header > div").first();
    // 로고·테마(탭 줄은 따로, ☰ 메뉴는 12/16 없앰)
    await expect(header.locator("a:visible, button:visible")).toHaveCount(2);
    const theme = header.getByRole("button", { name: /^화면 테마:/ });
    await expect(theme).toHaveAccessibleName("화면 테마: 기기 설정. 누르면 밝게");
    const box = (await theme.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    const html = page.locator("html");
    await expect(html).not.toHaveAttribute("data-theme", /.*/);

    await theme.click();
    await expect(html).toHaveAttribute("data-theme", "light");
    await expect(theme).toHaveAccessibleName("화면 테마: 밝게. 누르면 어둡게");
    await theme.click();
    await expect(html).toHaveAttribute("data-theme", "dark");
    await page.reload();
    await waitHydrated(page);
    await expect(html).toHaveAttribute("data-theme", "dark");
    await expect(theme).toHaveAccessibleName("화면 테마: 어둡게. 누르면 기기 설정");
    await expectNoAxeViolations(page);
    await theme.click();
    await expect(html).not.toHaveAttribute("data-theme", /.*/);
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBeNull();
  });
});
