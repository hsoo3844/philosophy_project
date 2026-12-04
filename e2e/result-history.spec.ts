import { answersBy, nameOf, rank, resultUrl, schools } from "./content";
import { expect, markOwnResult, test, waitHydrated } from "./fixtures";

/**
 * 지난 결과와 비교(계획서 C2, 사용자 결정 2026-12-04): 이 기기(localStorage)에만 결과 요약을 남기고,
 * 다시 하면 결론 카드 공유 줄 아래 한 줄로 지난번 철학자와 크게 바뀐 결(±%p)을 보여 준다. '지난 결과 지우기'로 바로 지움.
 */
const first = answersBy((i, n) => (i * 3 + 2) % n);
const second = answersBy((i, n) => (i * 5 + 1) % n);
const KEY = "result-history:v1";

test.describe("지난 결과와 비교", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("처음엔 비교 없음 → 다른 답으로 다시 하면 '지난번(날짜)엔 ○○' + 바뀐 결, 지우면 사라짐", async ({ page }) => {
    await markOwnResult(page);
    const a = rank(first)[0].id;
    const b = rank(second)[0].id;

    await page.goto(resultUrl(a, first));
    await waitHydrated(page);
    const past = page.getByLabel("지난 결과와 비교");
    await expect(page.locator("#top-person")).toContainText(nameOf(a));
    await expect(past).toHaveCount(0);
    // 기기에 남은 것: 철학자·비율·날짜·지문만(답·닉네임 없음)
    const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "[]"), KEY);
    expect(saved).toHaveLength(1);
    expect(Object.keys(saved[0]).sort()).toEqual(["date", "id", "percents", "person"]);
    expect(saved[0].person).toBe(a);
    expect(Object.keys(saved[0].percents).sort()).toEqual(schools.map((s) => s.id).sort());

    await page.goto(resultUrl(b, second));
    await waitHydrated(page);
    await expect(past).toBeVisible();
    await expect(past).toContainText(new RegExp(`지난번\\(\\d+/\\d+\\)엔 ${nameOf(a)}`));
    // 공유 줄은 그대로 첫 화면 안, 비교 줄은 그 바로 아래
    const share = (await page.getByRole("button", { name: "결과 공유" }).boundingBox())!;
    expect(share.y + share.height).toBeLessThanOrEqual(812);

    await past.getByRole("button", { name: /지난 결과 지우기/ }).click();
    await expect(past).toHaveCount(0);
    expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBeNull();
  });

  test("공유받은 결과는 기록하지 않고 비교도 없음", async ({ page }) => {
    const a = rank(first)[0].id;
    await page.goto(resultUrl(a, first, "친구"));
    await waitHydrated(page);
    await expect(page.getByRole("link", { name: "나도 테스트 해 보기 →" })).toBeVisible();
    await expect(page.getByLabel("지난 결과와 비교")).toHaveCount(0);
    expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBeNull();
  });

  test("기록에 있는 내 결과는 새 탭에서 다시 열어도 내 결과('나도 테스트 해 보기' 없음)", async ({ page, context }) => {
    await markOwnResult(page);
    const a = rank(first)[0].id;
    await page.goto(resultUrl(a, first));
    await waitHydrated(page);
    await expect.poll(() => page.evaluate((k) => localStorage.getItem(k), KEY)).not.toBeNull();
    const tab = await context.newPage(); // 새 탭: sessionStorage 없음, localStorage는 같음
    await tab.goto(resultUrl(a, first));
    await waitHydrated(tab);
    await expect(tab.getByText("나와 가장 닮은 철학자")).toBeVisible();
    await expect(tab.getByRole("link", { name: "나도 테스트 해 보기 →" })).toHaveCount(0);
  });
});
