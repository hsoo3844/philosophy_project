import { answersBy, nameOf, rank, resultUrl } from "./content";
import { expect, expectNoAxeViolations, expectNoHorizontalOverflow, expectShareRightBelowCard, test, waitHydrated } from "./fixtures";

/**
 * 결과 화면 배치(사용자 12/7, 데스크톱 캡처 기준 요청).
 * - '더 알아보기'는 철학자 이름 줄의 오른쪽 끝(이름과 같은 기준선), 소개 문장 줄에는 없다. 모양은 작은 테두리 버튼, 요소는 링크.
 *   이름이 길어도(정약용(다산)) 375px에서 겹치거나 넘치지 않고, 링크는 줄바꿈 없이 이름이 줄바꿈.
 * - [이미지 저장][결과 공유]는 결론 카드 바깥 바로 아래 한 줄.
 * mobile 프로젝트는 375px, desktop은 1280px.
 */
function answersFor(id: string) {
  let seed = 5;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let k = 0; k < 40000; k++) {
    const a = answersBy((_, n) => Math.floor(rnd() * n));
    if (rank(a)[0].id === id) return a;
  }
  throw new Error(`${id}이 1위인 답을 못 찾음`);
}

test.describe("결과 화면 배치(12/7)", () => {
  test.beforeEach(async ({ page, isMobile }) => {
    if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
  });

  for (const id of ["sigmund-freud", "jeong-yakyong"]) {
    test(`${nameOf(id)}: 이름 줄 오른쪽 끝 '더 알아보기' 버튼, 공유 줄은 카드 밑, 가로 넘침 없음, axe 0`, async ({ page }) => {
      await page.goto(resultUrl(id, answersFor(id), "ㅁㄴㅇ"));
      await waitHydrated(page);
      const card = page.locator("section", { has: page.locator("#top-person") }).first();
      const c = (await card.boundingBox())!;
      const name = page.locator("#top-person");
      const more = card.getByRole("link", { name: `더 알아보기: ${nameOf(id)}` });
      await expect(more).toHaveCount(1);
      await expect(more).toHaveAttribute("href", `/philosophers/${id}/`);
      // 소개 문장 줄에는 없다(링크는 카드 안에 하나)
      await expect(card.getByRole("link", { name: /더 알아보기/ })).toHaveCount(1);
      // 이름은 글자만(12/16 A9): 같은 팝업은 '더 알아보기' 하나
      await expect(name.getByRole("link")).toHaveCount(0);
      await expect(name).toContainText(nameOf(id));

      const pill = more.locator("span").first();
      const p = (await pill.boundingBox())!;
      const n = (await name.boundingBox())!;
      const grade = (await name.locator("span").last().boundingBox())!;
      // 오른쪽 끝: 카드 안쪽 여백(모바일 14px·640px 이상 20px, 12/7 결정 C로 모바일을 줄임) 경계에 붙는다
      const pad = await card.evaluate((el) => parseFloat(getComputedStyle(el).paddingRight) + parseFloat(getComputedStyle(el).borderRightWidth));
      expect(Math.abs(c.x + c.width - pad - (p.x + p.width)), "오른쪽 끝 정렬").toBeLessThanOrEqual(2);
      // 이름 줄: 이름(h1) 오른쪽에 겹치지 않고, 등급 줄보다 위(이름 첫 줄 안)
      expect(p.x, "이름과 겹치지 않음").toBeGreaterThanOrEqual(n.x + n.width);
      expect(p.y + p.height / 2, "이름 줄 높이").toBeLessThan(grade.y);
      expect(p.y, "이름 줄 높이").toBeGreaterThanOrEqual(n.y - 4);
      // 링크 글자는 한 줄, 누르는 영역 44px
      expect(p.height, "한 줄").toBeLessThan(36);
      expect((await more.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      // 버튼 모양: 둥근 테두리, 파란 채움 아님
      const look = await pill.evaluate((el) => {
        const s = getComputedStyle(el);
        return { radius: parseFloat(s.borderTopLeftRadius), border: parseFloat(s.borderTopWidth), bg: s.backgroundColor };
      });
      expect(look.radius).toBeGreaterThan(8);
      expect(look.border).toBeGreaterThanOrEqual(1);
      const accent = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--accent").trim());
      expect(look.bg).not.toBe(accent);

      await expectShareRightBelowCard(page);
      await expectNoHorizontalOverflow(page);
      await expectNoAxeViolations(page);
      await page.emulateMedia({ colorScheme: "dark" });
      await expectNoAxeViolations(page);
    });
  }

  test("'더 알아보기'를 누르면 철학자 팝업(주소는 철학자 페이지), 키보드 포커스가 보인다", async ({ page }) => {
    await page.goto(resultUrl("sigmund-freud", answersFor("sigmund-freud")));
    await waitHydrated(page);
    const more = page.getByRole("link", { name: "더 알아보기: 프로이트" });
    await more.focus();
    const outline = await more.locator("span").first().evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).toBe("solid");
    await more.click();
    await expect(page).toHaveURL(/\/philosophers\/sigmund-freud\/$/);
    // 12/7 사용자 결정: 결과 화면의 철학자 링크는 팝업(뒤에 결과가 그대로)
    await expect(page.getByRole("dialog", { name: "프로이트" })).toBeVisible();
  });
});
