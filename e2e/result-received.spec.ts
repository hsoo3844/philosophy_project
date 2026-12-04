import { answersBy, nameOf, rank, resultUrl } from "./content";
import { expect, markOwnResult, test, waitHydrated } from "./fixtures";

/**
 * 공유받은 결과 링크(계획서 C4, 2026-12-04): 친구 결과로 들어온 사람이 '남의 결과'임을 알고 바로 내 테스트로 가게.
 * - 이 탭에서 테스트를 끝낸 내 결과가 아니면: 결론 카드의 공유 줄 자리에 '나도 테스트 해 보기 →'(/test/),
 *   닉네임이 없으면 '나' 대신 '이 사람'으로.
 * - 내 결과면 그대로 [이미지 저장][결과 공유].
 */
const answers = answersBy((i, n) => (i * 5 + 1) % n);
const top = rank(answers)[0].id;

test.describe("공유받은 결과 → 나도 해 보기", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("닉네임 없는 남의 결과: '이 사람과 가장 닮은 철학자', 첫 화면 안에 '나도 테스트 해 보기' → /test/", async ({ page }) => {
    await page.goto(resultUrl(top, answers));
    await waitHydrated(page);
    const card = page.locator("section", { has: page.locator("#top-person") });
    await expect(page.locator("#top-person")).toContainText(nameOf(top));
    await expect(card.getByText("이 사람과 가장 닮은 철학자")).toBeVisible();
    await expect(card.getByText("이 사람의 생각 스타일")).toBeVisible();
    // 남의 결과를 다시 공유하는 버튼 대신 테스트 진입
    await expect(card.getByRole("button", { name: "결과 공유" })).toHaveCount(0);
    const go = card.getByRole("link", { name: "나도 테스트 해 보기 →" });
    const box = (await go.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(812);
    expect(box.height).toBeGreaterThanOrEqual(44);
    // '왜 이 결과?'도 그대로 첫 화면 안
    const why = (await page.getByRole("button", { name: "왜 이 결과?" }).boundingBox())!;
    expect(why.y + why.height).toBeLessThanOrEqual(812);
    await go.click();
    await expect(page).toHaveURL(/\/test\/$/);
  });

  test("닉네임 있는 남의 결과: '{닉네임}님과 가장 닮은 철학자' + 나도 해 보기", async ({ page }) => {
    await page.goto(resultUrl(top, answers, "친구"));
    await waitHydrated(page);
    await expect(page.getByText("친구님과 가장 닮은 철학자")).toBeVisible();
    await expect(page.getByRole("link", { name: "나도 테스트 해 보기 →" })).toBeVisible();
  });

  test("내 결과(이 탭에서 테스트를 끝냄)는 그대로: '나와', [이미지 저장][결과 공유], 해 보기 없음", async ({ page }) => {
    await markOwnResult(page);
    await page.goto(resultUrl(top, answers));
    await waitHydrated(page);
    await expect(page.getByText("나와 가장 닮은 철학자")).toBeVisible();
    await expect(page.getByRole("button", { name: "결과 공유" })).toBeVisible();
    await expect(page.getByRole("link", { name: "나도 테스트 해 보기 →" })).toHaveCount(0);
  });
});
