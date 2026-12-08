import quick from "../content/quick-test.json";
import { expect, expectNoAxeViolations, mobileOnly, test, waitHydrated } from "./fixtures";

const TOTAL = quick.stages.reduce((n, s) => n + s.slots.length, 0);

test.describe("1단계 테스트(초안, /test/quick/)", () => {
  test("시작 → 버튼·끌기·키보드로 끝까지 → 결말·닮은 철학자, axe 0, 375 넘침 0", mobileOnly, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/test/quick/");
    await waitHydrated(page);
    await expect(page.getByRole("heading", { name: "1단계 테스트" })).toBeVisible();
    await expectNoAxeViolations(page);
    await page.getByRole("button", { name: "출발하기" }).click();
    await expect(page.getByText(`1 / ${TOTAL}`)).toBeVisible();
    await expectNoAxeViolations(page);

    // 끌기 1번(오른쪽 = 나다): 다음 카드로
    const card = page.locator("[data-card]");
    const first = await card.getAttribute("data-card");
    const b = (await card.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2 + 160, b.y + b.height / 2 + 4, { steps: 10 });
    await page.mouse.up();
    await expect(page.getByText(`2 / ${TOTAL}`)).toBeVisible();
    expect(await card.getAttribute("data-card")).not.toBe(first);

    // 키보드 ← 1번
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByText(`3 / ${TOTAL}`)).toBeVisible();

    // 나머지는 버튼으로
    for (let i = 3; i <= TOTAL; i++) {
      await page.getByRole("button", { name: i % 2 ? "나다" : "아니다" }).click();
      if (i < TOTAL) await expect(page.getByText(`${i + 1} / ${TOTAL}`)).toBeVisible();
    }
    const title = page.locator("#quick-ending-title");
    await expect(title).toBeVisible();
    await expect(title).toContainText("당신의 인생");
    const shown = (await title.textContent())!.replace("당신의 인생", "").trim();
    expect(quick.endings.map((e) => e.title)).toContain(shown);
    await expect(page.getByText("이 삶과 닮은 철학자")).toBeVisible();
    await expect(page.getByText(/이 결말에 닿는 비율 약/)).toBeVisible();
    await expect(page.getByRole("link", { name: "2단계 테스트로 더 자세히" })).toHaveAttribute("href", "/test/");
    await expectNoAxeViolations(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });

  test("엔딩 바로가기(개발용): 목록에서 결말 몇 개가 실제 결과 화면으로 열리고, 주소(#ending=)로도 열림", mobileOnly, async ({ page }) => {
    await page.goto("/test/quick/");
    await waitHydrated(page);
    await page.getByRole("button", { name: /엔딩 바로가기/ }).click();
    for (const id of ["h-rainbow", "deep-stoic", "lean-taoist-buddhist", "mix-community"]) {
      const ending = quick.endings.find((e) => e.id === id)!;
      await page.locator(`a[href="#ending=${id}"]`).click();
      await expect(page.locator("#quick-ending-title")).toContainText(ending.title);
      await expect(page.getByText("이 삶과 닮은 철학자")).toBeVisible();
      await page.getByRole("button", { name: /결말 목록으로/ }).click();
      await expect(page.locator(`a[href="#ending=${id}"]`)).toBeVisible();
    }
    await page.goto("/test/quick/#ending=h-all-no");
    await page.reload();
    await waitHydrated(page);
    await expect(page.locator("#quick-ending-title")).toContainText(quick.endings.find((e) => e.id === "h-all-no")!.title);
    await expect(page.getByText("드문 결말")).toBeVisible();
  });

  test("닉네임 · 이전 카드 두 번 · 캐릭터 바뀜: 상태가 그대로 돌아오고 결말에 닉네임, axe 0, 375 넘침 0", mobileOnly, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/test/quick/");
    await waitHydrated(page);
    await page.getByLabel(/닉네임/).fill("민지");
    await page.getByRole("button", { name: "출발하기" }).click();
    const back = page.getByRole("button", { name: "이전 카드로 돌아가기" });
    await expect(back).toBeDisabled();
    await expect(page.locator("[data-nickname]")).toHaveText("민지의 인생");

    const story = page.locator("p.line-clamp-2");
    const walker = page.locator("[data-walker]");
    const snap = async () => ({
      card: await page.locator("[data-card]").getAttribute("data-card"),
      story: await story.textContent(),
      walker: await walker.getAttribute("data-walker"),
      sign: await page.getByText(new RegExp(`\\d+ / ${TOTAL}`)).textContent(),
    });
    // 3장 넘긴 뒤(4번째 카드 = 학교 단계로 바뀐 뒤) 두 번 뒤로 → 2번째 카드 상태와 같아야
    await page.getByRole("button", { name: "나다" }).click();
    await expect(page.getByText(`2 / ${TOTAL}`)).toBeVisible();
    const at2 = await snap();
    await page.getByRole("button", { name: "아니다" }).click();
    await expect(page.getByText(`3 / ${TOTAL}`)).toBeVisible();
    await page.getByRole("button", { name: "나다" }).click();
    await expect(page.getByText(`4 / ${TOTAL}`)).toBeVisible();
    expect(await walker.getAttribute("data-walker")).not.toBe(at2.walker); // 아이 → 학생
    await back.click();
    await expect(page.getByText(`3 / ${TOTAL}`)).toBeVisible();
    await page.keyboard.press("Backspace");
    await expect(page.getByText(`2 / ${TOTAL}`)).toBeVisible();
    expect(await snap()).toEqual(at2);
    await page.keyboard.press("ArrowUp");
    await expect(page.getByText(`1 / ${TOTAL}`)).toBeVisible();
    await expect(back).toBeDisabled();
    await expectNoAxeViolations(page);

    // 끝까지: 모습이 바뀐 적이 있어야 하고, 결말 제목·본문에 닉네임
    const seen = new Set<string>();
    for (let i = 1; i <= TOTAL; i++) {
      seen.add((await walker.getAttribute("data-walker"))!);
      await page.getByRole("button", { name: i % 3 ? "아니다" : "나다" }).click();
      if (i < TOTAL) await expect(page.getByText(`${i + 1} / ${TOTAL}`)).toBeVisible();
    }
    expect(seen.size).toBeGreaterThan(1);
    await expect(page.locator("#quick-ending-title")).toContainText("민지의 인생");
    await expect(page.locator("section[aria-labelledby=quick-ending-title]")).not.toContainText("당신은");
    await expect(page.locator("[data-walker]")).toBeVisible();
    await expectNoAxeViolations(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    // 닉네임은 이 브라우저에만(다시 열면 채워져 있음)
    await page.reload();
    await waitHydrated(page);
    await expect(page.getByLabel(/닉네임/)).toHaveValue("민지");
  });

  test("넘기면 그 답의 몸짓을 1초 보여 준 뒤 걷는다(모션 켬)", mobileOnly, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/test/quick/");
    await waitHydrated(page);
    await page.getByRole("button", { name: "출발하기" }).click();
    const walker = page.locator("[data-walker]");
    await expect(walker).toHaveAttribute("data-pose", "");
    await page.getByRole("button", { name: "나다" }).click();
    await expect(walker).toHaveAttribute("data-pose", quick.stages[0].slots[0][0].yes.pose);
    await expect(walker).toHaveAttribute("data-pose", "", { timeout: 3000 });
  });
});
