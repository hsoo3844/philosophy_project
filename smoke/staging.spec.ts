import { expect, test, type Page } from "@playwright/test";
import { quiz } from "../e2e/content";
import { fillNickname, waitHydrated } from "../e2e/fixtures";

// 배포된 staging의 핵심 흐름: 홈 → 질문 → 테스트 끝까지 → 결과. API는 가짜로 응답하지 않는다(staging D1을 실제로 쓴다).
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    // 방문 통계 비콘은 미리보기에서 일부러 막는다(scripts/mark-preview-lib.ts)
    if (m.type() === "error" && !m.text().includes("static.cloudflareinsights.com")) errors.push(`console: ${m.text()}`);
  });
  return errors;
}

test("홈과 질문 화면", async ({ page }) => {
  const errors = watchErrors(page);
  expect((await page.goto("/"))?.status()).toBe(200);
  await waitHydrated(page);
  await expect(page.getByRole("region", { name: "질문 카드" })).toBeVisible();
  expect((await page.goto("/q/work-late/"))?.status()).toBe(200);
  await waitHydrated(page);
  await expect(page.locator("article").first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("테스트를 끝까지 하면 결과와 '이유'", async ({ page }) => {
  test.slow();
  const errors = watchErrors(page);
  await page.goto("/test/#full");
  await waitHydrated(page);
  await fillNickname(page, "확인");
  await page.getByRole("button", { name: "시작하기" }).click();
  for (const [i, q] of quiz.questions.entries()) {
    await page.locator(`input[type=radio][name="${q.id}"]`).first().check();
    await page.getByRole("button", { name: i === quiz.questions.length - 1 ? "결과 보기" : "다음" }).click();
  }
  await expect(page).toHaveURL(/\/result\/[\w-]+\/#r=/);
  await expect(page.locator("#top-person")).toHaveText(/\d+점/);
  await page.getByRole("button", { name: "이유", exact: true }).click();
  await expect(page.locator("#why-result")).toBeVisible();
  expect(errors).toEqual([]);
});
