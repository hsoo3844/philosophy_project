import type { Locator, Page } from "@playwright/test";
import { scoreTest } from "../src/lib/scoring/score";
import { thinkingStyle } from "../src/lib/scoring/style";
import { schoolVerdict } from "../src/lib/verdict/verdict";
import { answersBy, quiz, rank, resultUrl, schools } from "./content";
import { expect, mainTabs, markOwnResult, mobileOnly, test, waitHydrated } from "./fixtures";

/**
 * 결과 두 화면 단정형(사용자 12/16 "남이 보는 내가 어떤 사람인지 … 명시적으로 알려주고 단정짓는걸 좋아함"):
 * 375×667 첫 화면(아래 탭 바 위) 안에 '당신은 ○○형이다'와 한 문장 정의가 보인다.
 */
test.use({ viewport: { width: 375, height: 667 } });

async function expectInFirstScreen(page: Page, el: Locator) {
  await expect(el).toBeVisible();
  const tabTop = await mainTabs(page).evaluate((t) => t.getBoundingClientRect().top);
  const box = (await el.boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(tabTop);
}

test.describe("결과 두 화면: 첫 화면 안에 '○○형' 단정 문장", mobileOnly, () => {
  for (const id of ["lean-epicurean-community", "mix-stoic", "deep-taoist"])
    test(`이지선다 결말 ${id}`, async ({ page }) => {
      await page.goto(`/test/quick/#ending=${id}`);
      await waitHydrated(page);
      const block = page.locator("[data-verdict]");
      const head = block.locator("p").first();
      await expect(head).toHaveText(/^당신은 .+형이다$/);
      await expectInFirstScreen(page, head);
      await expectInFirstScreen(page, block.locator("p").nth(1));
      await expect(block.getByRole("listitem")).toHaveCount(3);
    });

  test("이지선다 히든 결말 h-rainbow는 결 하나 대신 결말 문장", async ({ page }) => {
    await page.goto("/test/quick/#ending=h-rainbow");
    await waitHydrated(page);
    await expect(page.locator("[data-verdict] p").first()).toHaveText("당신은 일곱 결이 고른 사람이다");
  });

  test("자세한 테스트 결과", async ({ page }) => {
    await markOwnResult(page);
    const answers = answersBy((i, n) => (i * 3) % n);
    const main = thinkingStyle(scoreTest(quiz, schools, answers), quiz, schools).main;
    const persona = schools.find((s) => s.id === main)!.persona;
    await page.goto(resultUrl(rank(answers)[0].id, answers));
    await waitHydrated(page);
    const block = page.locator("[data-verdict]");
    const head = block.locator("p").first();
    await expect(head).toHaveText(`당신은 ${persona}이다`);
    await expectInFirstScreen(page, head);
    const verdict = block.getByText(schoolVerdict(main)!.verdict);
    await expectInFirstScreen(page, verdict);
  });
});
