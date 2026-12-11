import { content, nameOf } from "./content";
import { expect, test, waitHydrated } from "./fixtures";

test.describe("철학자 페이지", () => {
  const withThinker = content.thinkers.filter((t) => t.status === "approved").map((t) => t.id);
  const id = withThinker.includes("kant") ? "kant" : withThinker[0];

  test(`주장 펼쳐보기(한 번에 하나), 핵심 개념·생애 (${id})`, async ({ page }) => {
    const thinker = content.thinkers.find((t) => t.id === id)!;
    await page.goto(`/philosophers/${id}/`);
    await waitHydrated(page);
    await expect(page.getByRole("heading", { level: 1, name: nameOf(id) })).toBeVisible();

    const whys = page.locator("section[aria-labelledby=claims-title]").getByRole("button", { name: "이유" });
    await expect(whys).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      await whys.nth(i).click();
      await expect(whys.nth(i)).toHaveAttribute("aria-expanded", "true");
      const panel = page.locator(`[id="${await whys.nth(i).getAttribute("aria-controls")}"]`);
      await expect(panel).toBeVisible();
      await expect(panel).toContainText("한계");
      await expect(page.locator('[role=region][id^="claim-"]:not([hidden])')).toHaveCount(1);
    }

    const concepts = page.getByRole("heading", { name: "핵심 개념" });
    await expect(concepts).toBeVisible();
    await expect(page.locator("section[aria-labelledby=concepts-title] dt")).toHaveCount(thinker.concepts.length);
    await expect(page.getByRole("heading", { name: "생애" })).toBeVisible();
    await expect(page.locator("section[aria-labelledby=life-title] li")).toHaveCount(thinker.life.length);
  });

  test("철학자 목록 → 개별 페이지", async ({ page }) => {
    await page.goto("/philosophers/");
    const p = content.philosophers[0];
    await page.getByRole("main").getByRole("link", { name: new RegExp(p.name) }).first().click();
    await expect(page).toHaveURL(`/philosophers/${p.id}/`);
  });
});

test.describe("의견 보내기", () => {
  test("들어온 화면이 미리 골라져 있고, 짧으면 안내, 보내면 고맙다는 화면", async ({ page }) => {
    await page.goto("/feedback/?from=%2Fphilosophers%2Fkant%2F");
    await waitHydrated(page);
    await expect(page.getByRole("heading", { level: 1, name: "의견 보내기" })).toBeVisible();
    const where = page.getByRole("combobox", { name: /^화면/ });
    await expect(where).toHaveValue("/philosophers/kant/");
    const body = page.getByLabel("의견", { exact: true });
    await body.fill("짧");
    await page.getByRole("button", { name: "보내기" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "자 이상 적어 주세요" })).toBeVisible();
    // 제출은 가짜 API(fixtures.ts)가 받는다: 화면 흐름만 확인
    await body.fill("E2E 테스트에서 보내는 의견입니다.");
    await page.getByRole("button", { name: "보내기" }).click();
    await expect(page.getByRole("heading", { name: "보냈습니다" })).toBeFocused();
    await page.getByRole("link", { name: "보던 화면으로" }).click();
    await expect(page).toHaveURL("/philosophers/kant/");
  });
});

test.describe("기타 페이지", () => {
  test("없는 주소 → 404 화면", async ({ page, errors }) => {
    const res = await page.goto("/no-such-page/");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page).toHaveTitle(/^없는 페이지 · /);
    await waitHydrated(page);
    // 문서 자체의 404 응답 로그는 의도한 것이라 뺀다
    const rest = errors.filter((e) => !/Failed to load resource.*404/.test(e));
    errors.splice(0, errors.length, ...rest);
  });
});
