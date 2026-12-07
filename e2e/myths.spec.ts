import { loadMyths } from "../src/lib/content/myths-data";
import { MYTH_VERDICTS, MYTHS_TITLE, mythHref } from "../src/lib/content/myth-labels";
import { nameOf } from "./content";
import { expect, expectNoAxeViolations, expectNoHorizontalOverflow, menuButton, mobileOnly, test, waitHydrated } from "./fixtures";

/**
 * '그 말, 진짜?'(가짜 명언 팩트체크, 사용자 12/7): 메뉴 → 목록 → 항목 팝업(주소 /myths/<id>/) → 원어·자료 펼침 → 닫기.
 * build:e2e는 예시(content/_examples/myths.json, approved 1·초안 1)를 함께 넣는다. 실제 항목은 승인 전이라 초안이다.
 * 375×812(모바일 우선) 한 화면 기준.
 */
const myths = loadMyths(); // e2e/content.ts가 GROWTH_EXAMPLES=1을 먼저 둔다
const shown = myths.filter((m) => m.status === "approved");
const drafts = myths.filter((m) => m.status !== "approved");

test.use({ viewport: { width: 375, height: 812 } });

test.describe("그 말, 진짜?", () => {
  test.skip(shown.length === 0, "공개 항목이 없어 페이지가 없음");

  test("메뉴에서 목록으로, 항목은 팝업(주소 바뀜·뒤로 닫힘), 원어·자료는 접혀 있다", mobileOnly, async ({ page }) => {
    await page.goto("/");
    await waitHydrated(page);
    await menuButton(page).click();
    await page.getByRole("navigation", { name: "사이트 메뉴" }).getByRole("link", { name: MYTHS_TITLE }).click();
    await expect(page).toHaveURL(/\/myths\/$/);
    await expect(page.getByRole("heading", { level: 1, name: MYTHS_TITLE })).toBeVisible();
    await waitHydrated(page);

    // 공개 항목만 목록에(초안은 없음)
    const list = page.locator("main ul").first();
    await expect(list.getByRole("link")).toHaveCount(shown.length);
    for (const m of drafts) await expect(page.getByText(m.claim)).toHaveCount(0);
    await expectNoHorizontalOverflow(page);
    await expectNoAxeViolations(page);

    const m = shown[0];
    await list.getByRole("link", { name: new RegExp(m.claim.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${mythHref(m.id)}$`));
    await expect(dialog.getByRole("heading", { level: 2 })).toContainText(m.claim);
    await expect(dialog).toContainText(`${nameOf(m.philosopher)}의 말로 도는 문장`);
    await expect(dialog).toContainText(MYTH_VERDICTS[m.verdict].text);
    await expect(dialog).toContainText(m.quote.ko);
    await expect(dialog).toContainText(m.meaning);

    // 원어·확인한 자료: 처음엔 접힘 → 펼치면 원문(lang)과 자료 링크(새 탭)
    const original = dialog.locator(`[lang="${m.quote.lang}"]`);
    await expect(original).toBeHidden();
    await dialog.getByText("원어 · 확인한 자료").click();
    await expect(original).toHaveText(m.quote.text);
    const src = dialog.getByRole("link", { name: m.sources[0].label });
    await expect(src).toHaveAttribute("href", m.sources[0].url);
    await expect(src).toHaveAttribute("target", "_blank");
    await expectNoAxeViolations(page, "dialog");
    await expectNoHorizontalOverflow(page);

    // Esc로 닫으면 목록 주소로 돌아간다
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/myths\/$/);
  });

  test("항목 주소로 바로 열면 단독 페이지(목록으로 가는 길·함께 보기)", mobileOnly, async ({ page }) => {
    const m = shown[0];
    await page.goto(mythHref(m.id));
    await expect(page.getByRole("heading", { level: 1 })).toContainText(m.claim);
    await expect(page.getByRole("link", { name: MYTHS_TITLE }).first()).toHaveAttribute("href", "/myths/");
    await expect(page.getByRole("link", { name: new RegExp(`^${nameOf(m.philosopher)} 페이지`) })).toHaveAttribute(
      "href",
      `/philosophers/${m.philosopher}/`,
    );
    await expectNoHorizontalOverflow(page);
  });
});
