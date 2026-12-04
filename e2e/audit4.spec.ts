import { answersBy, rank, resultUrl } from "./content";
import { expect, expectNoAxeViolations, test, waitHydrated } from "./fixtures";

/**
 * 외부 감사 4차(12/4) 회귀 방지:
 * - 잘린 3판 링크는 '다시 계산할 수 없어요'(일부 문항 결과를 보이지 않음)
 * - '왜 이 결과?'는 Esc로 닫히고 버튼으로 포커스가 돌아감. 안쪽 "왜?"가 열려 있으면 그것부터 닫힘
 * - 결과 화면 '의견 보내기' 링크 높이 24px 이상
 * - 옛 질문 주소의 카드 딥링크는 새 카드 id로 옮겨짐
 */
const answers = answersBy((i, n) => (i * 3 + 2) % n);
const top = rank(answers)[0].id;

test.describe("감사 4차", () => {
  test("잘린 3판 링크(여러 길이)는 결과 대신 '다시 계산할 수 없어요'", async ({ page }) => {
    const full = resultUrl(top, answers, "관세음");
    const hash = full.slice(full.indexOf("#r=")).split(".")[0];
    for (const cut of [5, 8, 10, hash.length - 1]) {
      await page.goto(`/result/${top}/${hash.slice(0, cut)}`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("이 결과 링크는 다시 계산할 수 없어요");
      await expect(page.getByText(/문항 중 \d+문항의 답으로/)).toHaveCount(0);
      await expect(page.getByRole("link", { name: "테스트 다시 하기" })).toBeVisible();
    }
    await page.goto("/result/buddha/#r=3F1fgKR");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("이 결과 링크는 다시 계산할 수 없어요");
  });

  test("'왜 이 결과?'는 Esc로 닫히고 포커스가 버튼으로, 안쪽 '왜?'가 열려 있으면 그것부터", async ({ page }) => {
    await page.goto(resultUrl(top, answers));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await waitHydrated(page);
    const why = page.getByRole("button", { name: "왜 이 결과?" });
    const panel = page.locator("#why-result");
    await why.click();
    await expect(panel).toBeVisible();

    // 안쪽 "왜?" 하나를 연다 → Esc 한 번은 그것만, 두 번째 Esc가 묶음을 닫는다
    const inner = panel.locator("button[aria-expanded][aria-controls]").first();
    await inner.click();
    await expect(inner).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(inner).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(why).toHaveAttribute("aria-expanded", "false");
    await expect(why).toBeFocused();

    // 안쪽을 연 채로 묶음을 닫았다 다시 열면 안쪽은 접혀 있다
    await why.click();
    await inner.click();
    await why.click();
    await why.click();
    await expect(inner).toHaveAttribute("aria-expanded", "false");
    await expectNoAxeViolations(page);
  });

  test("결과 화면 '의견 보내기' 링크 높이 24px 이상", async ({ page }) => {
    await page.goto(resultUrl(top, answers));
    await waitHydrated(page);
    const link = page.getByRole("link", { name: "의견 보내기" }).last();
    await link.scrollIntoViewIfNeeded();
    const box = await link.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(24);
  });

  test("옛 질문 주소의 카드 딥링크는 새 카드 id로 옮겨진다", async ({ page }) => {
    await page.goto("/q/relation-compare/#relation-compare-laozi");
    await expect(page).toHaveURL(/\/q\/relation-gaze\/#relation-gaze-laozi$/);
    await expect(page.locator("#relation-gaze-laozi")).toBeVisible();
    await page.goto("/q/relation-compare/");
    await expect(page).toHaveURL(/\/q\/relation-gaze\/$/);
  });
});
