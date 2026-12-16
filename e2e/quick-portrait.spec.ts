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

  test("같은 답 → 같은 그림: 끝까지 넘긴 결과 → 철학자 팝업 → 뒤로 · 새로 고침에도 그대로, '초안' 안내 줄 없음", mobileOnly, async ({ page }) => {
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
    await expect(page.locator("dialog[open]")).toBeVisible(); // 결말의 철학자 링크는 팝업(점검 문서 A3)
    await expect(page).toHaveURL(/\/philosophers\/[a-z-]+\/$/);
    await page.goBack();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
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

// 사용자 12/11 "막대 차트로 적용해" · "짙은 삶 드문 결말 등 이거랑 ~의 인생이 같이 있으니깐 글자가 몰려있어서 보기 힘듦"
test.describe("이지선다 결말: 생각의 결 막대·결말 종류 줄", () => {
  for (const id of ["deep-stoic", "h-all-yes", "mix-community"])
    test(`${id}: 막대 7개(목록·순위 글), 긴 순서, 1위만 진하게, 결말 종류·드문 결말은 비율 줄에('결말 ·' 없음)`, async ({ page }) => {
      await page.goto(`/test/quick/#ending=${id}`);
      await waitHydrated(page);
      const list = page.locator("[data-quick-bars]");
      // 12/16 단정형 개편: 막대는 '이유' 펼침 안(위 '○○형'의 근거)
      await expect(list).toBeHidden();
      await page.locator("section[aria-labelledby=quick-ending-title] summary").first().click();
      await expect(list).toBeVisible();
      const bars = list.locator("li");
      await expect(bars).toHaveCount(7);
      const widths = await bars.evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-width"))));
      expect(widths[0]).toBe(100);
      for (let i = 1; i < 7; i++) expect(widths[i]).toBeLessThanOrEqual(widths[i - 1]);
      await expect(bars.first()).toContainText("1위, 가장 큼");
      await expect(bars.nth(1)).toContainText("2위");
      const fills = await bars.evaluateAll((els) =>
        els.map((e) => getComputedStyle(e.querySelector("[aria-hidden] > span")!).opacity),
      );
      expect(fills[0]).toBe("1");
      expect(fills.slice(1).every((o) => o === "0.5")).toBe(true);
      // 막대는 '이유' 펼침 안, 닮은 철학자 위
      const y = async (sel: string) => (await page.locator(sel).first().boundingBox())!.y;
      expect(await y("[data-quick-bars]")).toBeLessThan(await y("h3:text-is('닮은 철학자')"));
      const kind = page.locator("[data-ending-kind]");
      await expect(kind).toContainText(/닿는 비율 약/);
      await expect(page.locator("section[aria-labelledby=quick-ending-title]")).not.toContainText(/결말 · (섞인|뚜렷한|짙은|히든)/);
      // 제목 바로 위에는 '○○의 인생'만
      await expect(page.locator("#quick-ending-title")).toHaveText(new RegExp(`^당신의 인생${quick.endings.find((e) => e.id === id)!.title}$`));
    });

  test("같은 답 → 같은 막대(새로 고침 되살리기)", mobileOnly, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/test/quick/");
    await waitHydrated(page);
    await page.getByRole("button", { name: "출발하기" }).click();
    await answerAll(page);
    const list = page.locator("[data-quick-bars]");
    const why = page.locator("section[aria-labelledby=quick-ending-title] summary").first();
    await why.click();
    await expect(list).toBeVisible();
    const before = await list.innerHTML();
    await page.reload();
    await waitHydrated(page);
    await why.click();
    await expect(list).toBeVisible();
    expect(await list.innerHTML()).toBe(before);
  });
});

// 사용자 12/11 "소제목들 너무 작아서 안보여" · 막대 설명 줄 빼기
test("결말 소제목은 한 규칙(16px·굵게·본문색), 결말 제목보다 작음, 막대 설명 줄 없음", async ({ page }) => {
  await page.goto("/test/quick/#ending=lean-pessimist-community");
  await waitHydrated(page);
  const section = page.locator("section[aria-labelledby=quick-ending-title]");
  await expect(section).toBeVisible();
  await expect(section).not.toContainText("더 기운 만큼, 긴 순서");
  await section.locator("summary").first().click();
  const style = (loc: ReturnType<Page["locator"]>) =>
    loc.evaluate((e) => {
      const s = getComputedStyle(e);
      return { size: parseFloat(s.fontSize), weight: Number(s.fontWeight), color: s.color };
    });
  const title = await style(page.locator("#quick-ending-title"));
  const body = await style(section.locator("p.leading-relaxed").first());
  const subs = [
    page.locator("#quick-ending-title [data-nickname]"),
    page.locator("#quick-bars-title"),
    section.getByRole("heading", { name: "닮은 철학자", exact: true }),
    page.locator("#quick-cards"),
  ];
  for (const s of subs) {
    const st = await style(s);
    expect(st.size).toBe(16);
    expect(st.weight).toBeGreaterThanOrEqual(700);
    expect(st.color).toBe(body.color);
    expect(st.size).toBeLessThan(title.size);
  }
});
