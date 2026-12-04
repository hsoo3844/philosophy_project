import type { Page } from "@playwright/test";
import { answersBy, nameOf, quiz, rank } from "./content";
import { expect, fillNickname, test, waitHydrated } from "./fixtures";

/**
 * 결과 주소의 해시(#r=, 답)가 빠지는 회귀(2026-12-04 사용자 보고: 휴대폰에서 테스트를 끝냈더니 `/result/<id>/`만 남고 공유 버튼 없음).
 * 원인: 테스트 도중 새 배포가 나가면 Next 16이 결과 RSC(index.txt)의 빌드 id가 달라 하드 이동하면서 해시를 떨어뜨림.
 * 고침: 결과 이동은 문서 이동(location.assign), 이 탭의 마지막 결과를 sessionStorage에 두어 해시 없이 오면 되살림.
 */
const pick = (i: number, n: number) => (i * 2 + 1) % n;

async function finishTest(page: Page) {
  await page.goto("/test/");
  await waitHydrated(page);
  await (await fillNickname(page, "해시")).click();
  for (const [i, q] of quiz.questions.entries()) {
    await page.locator(`input[type=radio][name="${q.id}"]`).nth(pick(i, q.options.length)).check();
    const last = i === quiz.questions.length - 1;
    await page.getByRole("button", { name: last ? "결과 보기" : "다음" }).click();
  }
}

test.describe("결과 주소의 답(#r=) 지키기", () => {
  test("테스트 도중 새 배포(결과 RSC의 빌드 id가 다름) → 그래도 주소에 #r=, 결과와 공유 버튼", async ({ page }) => {
    test.slow();
    await page.route(/\/result\/.*index\.txt/, async (route) => {
      const res = await route.fetch();
      const body = (await res.text()).replace(/"b":"[^"]*"/, '"b":"new-deploy"');
      await route.fulfill({ response: res, body });
    });
    const expected = rank(answersBy(pick))[0].id;
    await finishTest(page);
    await expect(page).toHaveURL(new RegExp(`/result/${expected}/#r=`));
    await expect(page.locator("#top-person")).toContainText(nameOf(expected));
    await expect(page.getByRole("button", { name: "결과 공유" })).toBeVisible();
  });

  test("같은 탭에서 해시 없이 내 결과 주소로 오면 내 결과를 되살림, 다른 철학자 주소는 '답이 없어요'", async ({ page }) => {
    test.slow();
    const expected = rank(answersBy(pick))[0].id;
    await finishTest(page);
    await expect(page).toHaveURL(new RegExp(`/result/${expected}/#r=`));
    const full = page.url();

    await page.goto(`/result/${expected}/`);
    await expect(page).toHaveURL(full);
    await expect(page.locator("#top-person")).toContainText(nameOf(expected));
    await expect(page.getByRole("button", { name: "결과 공유" })).toBeVisible();
    await expect(page.getByText("이 링크에는 답이 없어요")).toHaveCount(0);

    const other = rank(answersBy(pick)).find((p) => p.id !== expected)!.id;
    await page.goto(`/result/${other}/`);
    await expect(page.getByRole("heading", { name: "이 링크에는 답이 없어요" })).toBeVisible();
    await expect(page).not.toHaveURL(/#r=/);
  });
});
