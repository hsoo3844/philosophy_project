import { answersBy, nameOf, rank, resultUrl } from "./content";
import { expect, markOwnResult, test, track, waitHydrated } from "./fixtures";

/**
 * 결과 → 홈 띠 → 그 철학자 질문 → 다시 결과(계획서 G3, 2026-12-04).
 * 결과에서 시작한 탐색이 끊기지 않고, 뒤로 가기로 돌아오면 같은 결과(주소의 답 #r=·공유 버튼)가 그대로여야 한다.
 */
const answers = answersBy((i, n) => (i * 3 + 1) % n);
const top = rank(answers)[0].id;
const name = nameOf(top);

test("결과 → '질문 카드 둘러보기' → 띠 → 그 철학자 질문 팝업 → 뒤로 가기 두 번에 같은 결과", async ({ page }) => {
  await markOwnResult(page);
  const url = resultUrl(top, answers, "길찾기");
  await page.goto(url);
  await waitHydrated(page);
  const resultPath = new URL(page.url()).pathname + new URL(page.url()).hash;
  await expect(page.locator("#top-person")).toContainText(name);

  // ① 결과 → 홈(#me=철학자)
  await page.getByRole("link", { name: "질문 카드 →" }).click();
  await expect(page).toHaveURL(new RegExp(`/#me=${top}$`));
  await waitHydrated(page);

  // ② 띠 → 그 철학자 카드만
  const band = page.getByRole("button", { name: new RegExp(`답한 질문 \\d+개`) });
  await expect(band).toContainText(name);
  await band.click();
  const active = track(page).locator('li[data-active="true"]');
  await expect(active).toContainText(name);

  // ③ 그 질문 팝업: 그 철학자의 카드가 들어 있음
  await active.locator("a").first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("article").first()).toBeVisible();
  await expect(dialog).toContainText(name);

  // ④ 뒤로: 팝업 닫힘, 홈(띠 그대로)
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`/#me=${top}$`));
  await expect(band).toBeVisible();

  // ⑤ 한 번 더 뒤로: 같은 결과(답이 담긴 주소, 같은 사람, 내 결과의 공유 버튼)
  await page.goBack();
  await expect(page).toHaveURL((u) => u.pathname + u.hash === resultPath);
  await expect(page.locator("#top-person")).toContainText(name);
  await expect(page.getByRole("button", { name: "결과 공유" })).toBeVisible();
  await expect(page.getByRole("button", { name: "이유", exact: true })).toBeVisible();
});
