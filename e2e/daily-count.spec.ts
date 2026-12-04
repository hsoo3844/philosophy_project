import { quiz } from "./content";
import { expect, fillNickname, test, waitHydrated } from "./fixtures";

/**
 * 하루 합계 카운터(결정 9-c, 2026-12-04): 테스트를 끝내면 이름 하나만 담은 POST /api/count.
 * 닉네임·답·결과는 보내지 않는다(E2E 서버에서는 fixtures가 204로 받는다).
 */
test("테스트 완주 → /api/count {name: test_complete} 한 번, 닉네임·답 없음", async ({ page }) => {
  test.slow();
  const sent: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST" && new URL(r.url()).pathname === "/api/count") sent.push(r.postData() ?? "");
  });
  await page.goto("/test/");
  await waitHydrated(page);
  await (await fillNickname(page, "세는중")).click();
  for (const [i, q] of quiz.questions.entries()) {
    await page.locator(`input[type=radio][name="${q.id}"]`).nth(i % q.options.length).check();
    await page.getByRole("button", { name: i === quiz.questions.length - 1 ? "결과 보기" : "다음" }).click();
  }
  await expect(page).toHaveURL(/\/result\/[a-z-]+\/#r=/);
  await expect.poll(() => sent).toEqual(['{"name":"test_complete"}']);
});
