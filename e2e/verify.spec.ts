import { answersBy, quiz, rank } from "./content";
import { expect, expectNoAxeViolations, expectNoHorizontalOverflow, fillNickname, test, waitHydrated } from "./fixtures";

/** 지인 검증(링크를 받아 혼자 끝까지): 안내 → 홈 → 테스트 → 결과 → 설문 → 제출. */
const bar = "지인 검증 참여 중";

test("참여하지 않은 방문자에게는 띠가 없고, 메뉴·홈에 입구가 없다", async ({ page }) => {
  await page.goto("/");
  await waitHydrated(page);
  await expect(page.getByRole("complementary", { name: bar })).toHaveCount(0);
  await expect(page.locator('a[href^="/verify"]')).toHaveCount(0);
});

test("안내 → 홈 → 테스트 → 결과 → 설문 → 제출(답·닉네임은 보내지 않음), 제출 뒤 띠가 사라짐", async ({ page }) => {
  test.slow();
  const pick = (i: number, n: number) => (i * 3 + 1) % n;
  const person = rank(answersBy(pick))[0].id;
  await page.goto("/verify/");
  await expect(page.getByRole("heading", { name: "써 보고 알려 주세요" })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await expectNoAxeViolations(page);
  const start = page.getByRole("link", { name: /^시작하기/ });
  await waitHydrated(page);
  await start.click();

  const aside = page.getByRole("complementary", { name: bar });
  await expect(aside).toBeVisible();
  await expectNoAxeViolations(page, "aside");
  await aside.getByRole("link", { name: /테스트 하기/ }).click();
  await expect(page).toHaveURL(/\/test\/#full$/);
  await expect(aside).toHaveCount(0);

  await (await fillNickname(page, "비밀닉")).click();
  for (const [i, q] of quiz.questions.entries()) {
    await page.locator(`input[type=radio][name="${q.id}"]`).nth(pick(i, q.options.length)).check();
    await page.getByRole("button", { name: i === quiz.questions.length - 1 ? "결과 보기" : "다음" }).click();
  }
  await expect(page).toHaveURL(new RegExp(`/result/${person}/#r=`));
  await aside.getByRole("link", { name: /설문 하기/ }).click();
  await expect(page).toHaveURL(/\/verify\/survey\/$/);

  const send = page.getByRole("button", { name: "보내기" });
  await waitHydrated(page, send);
  await send.click();
  const alert = page.locator("main").getByRole("alert");
  await expect(alert).toContainText("1번");
  const why = page.getByRole("textbox", { name: /왜 그 철학자로/ });
  await why.fill("혼자 정하는 답을 골라서");
  const group = (name: RegExp) => page.getByRole("group", { name });
  await group(/^2\./).getByText("4", { exact: true }).click();
  await group(/^3\./).getByText("구분됐어요").click();
  await group(/^5\./).getByText("3", { exact: true }).click();
  await group(/^6\./).getByText("5", { exact: true }).click();
  await group(/^7\./).getByText("결과 화면").click();
  await expectNoHorizontalOverflow(page);
  await expectNoAxeViolations(page);

  // 다른 화면을 다녀와도 쓰던 답이 남는다
  await page.reload();
  await expect(why).toHaveValue("혼자 정하는 답을 골라서");

  await waitHydrated(page, send);
  const request = page.waitForRequest("**/api/verify");
  await send.click();
  const body = (await request).postDataJSON() as Record<string, unknown>;
  expect(body).toMatchObject({ alike: 4, share: 3, again: 5, quote: "yes", stuck: ["result"] });
  expect(JSON.stringify(body)).not.toMatch(/비밀닉|#r=|\/result\//);
  await expect(page.getByRole("heading", { name: "보냈어요. 고마워요!" })).toBeVisible();

  await page.getByRole("link", { name: "홈으로" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("complementary", { name: bar })).toHaveCount(0);
});
