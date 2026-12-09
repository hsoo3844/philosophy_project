import { expect, expectNoAxeViolations, mobileOnly, test, waitHydrated } from "./fixtures";

/**
 * 개념 풀이(계획서 G2): 카드 본문의 개념어를 누르면 아래 시트로 풀이가 뜨고, 닫기·Esc로 닫힌다.
 * 실제 개념 풀이는 사용자 검수 전 초안이라 배포 빌드에 없다. build:e2e는 content/_examples/concepts.json의
 * 예시(칸트 카드의 '미성년', 12/9 명단 10명에 맞춤)를 넣어 화면 동작만 본다.
 */
test("모바일: 카드 본문의 개념어를 눌러 풀이를 열고 닫는다", mobileOnly, async ({ page }) => {
  await page.goto("/q/relation-gaze/#relation-gaze-kant");
  const card = page.locator("article#relation-gaze-kant");
  const term = card.getByRole("button", { name: "미성년 풀이 보기" });
  await expect(term).toBeVisible(); // #카드id로 들어와 상세가 펼쳐진 채
  await waitHydrated(page, term);

  await term.click();
  const sheet = page.getByRole("dialog", { name: "미성년(예시)" });
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText("예시 풀이입니다");
  await expect(sheet).toContainText("칸트 · 예시 출처, 예시 위치");
  await expect(sheet.getByRole("link", { name: "바깥만 보는 시선은 원한이 된다" })).toHaveAttribute("href", "/q/relation-gaze/#relation-gaze-nietzsche");
  // 모바일은 아래 시트: 화면 아래에 붙는다
  const box = (await sheet.boundingBox())!;
  expect(Math.round(box.y + box.height)).toBe(page.viewportSize()!.height);
  await expectNoAxeViolations(page, "dialog[open]");

  await sheet.getByRole("button", { name: /닫기/ }).click();
  await expect(sheet).toHaveCount(0);
  await expect(term).toBeFocused();

  // Esc로도 닫힌다
  await term.click();
  await expect(page.getByRole("dialog", { name: "미성년(예시)" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/\/q\/relation-gaze\/#relation-gaze-kant$/);
});
