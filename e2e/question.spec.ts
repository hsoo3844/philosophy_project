import type { Page } from "@playwright/test";
import { content, publicCardsOf } from "./content";
import { expect, gotoHome, moveToQuestionWithCards, test, track, waitHydrated } from "./fixtures";

const dialog = (page: Page) => page.getByRole("dialog");

/** 홈 가운데 카드를 눌러 질문 팝업을 연다. */
async function openModal(page: Page) {
  await gotoHome(page);
  await moveToQuestionWithCards(page, publicCardsOf);
  await page.evaluate(() => ((window as unknown as { __marker: number }).__marker = 1));
  await track(page).locator('li[data-active="true"] a').first().click();
  await expect(dialog(page)).toBeVisible();
  // 팝업 내용은 열 때 /data/q/<id>.json을 받아 그린다(지연 로딩): 카드가 뜰 때까지 기다린다
  await expect(dialog(page).locator("article").first()).toBeVisible();
  await expect(dialog(page).getByRole("status", { name: "불러오는 중" })).toHaveCount(0);
  return dialog(page);
}
const sameDocument = (page: Page) =>
  page.evaluate(() => (window as unknown as { __marker?: number }).__marker === 1);

const approved = content.cards.filter((c) => c.status === "approved");

test.describe("질문 팝업", () => {
  test("열면 주소가 /q/<id>/, 페이지 이동 없이 같은 문서", async ({ page }) => {
    const dlg = await openModal(page);
    await expect(page).toHaveURL(/\/q\/[\w-]+\/$/);
    expect(await sameDocument(page)).toBe(true);
    const id = new URL(page.url()).pathname.split("/")[2];
    const question = content.topics.flatMap((t) => t.questions).find((q) => q.id === id)!;
    await expect(dlg.getByRole("heading", { level: 2, name: question.title })).toBeVisible();
    await expect(dlg.getByRole("region", { name: "어디서 갈리나" })).toBeVisible();
    await expect(dlg.locator("article").first()).toBeVisible();
  });

  test("내용을 못 받으면 안내와 '다시 시도', 다시 시도하면 뜬다", async ({ page, errors }) => {
    let fail = true;
    await page.route("**/data/q/*.json", (route) => (fail ? route.fulfill({ status: 500, body: "" }) : route.continue()));
    await gotoHome(page);
    await track(page).locator('li[data-active="true"] a').first().click();
    const dlg = dialog(page);
    await expect(dlg.getByRole("alert")).toContainText("내용을 불러오지 못했어요");
    fail = false;
    await dlg.getByRole("button", { name: "다시 시도" }).click();
    await expect(dlg.locator("article").first()).toBeVisible();
    // 일부러 만든 500 응답 로그는 뺀다
    const rest = errors.filter((e) => !/Failed to load resource.*500/.test(e));
    errors.splice(0, errors.length, ...rest);
  });

  test("'왜?'는 한 번에 하나만 펼침", async ({ page }) => {
    const dlg = await openModal(page);
    // 카드 두 장을 펼쳐(카드 상세는 여러 장 동시에 열림) 각 카드의 '원어로 보기'를 견준다
    const toggles = dlg.getByRole("button", { name: /^자세히/ });
    await toggles.nth(0).click();
    await toggles.nth(0).click();
    const whys = dlg.getByRole("button", { name: /원어로 보기/ });
    expect(await whys.count()).toBeGreaterThan(1);
    await whys.nth(0).click();
    await expect(whys.nth(0)).toHaveAttribute("aria-expanded", "true");
    await expect(dlg.locator(`[id="${await whys.nth(0).getAttribute("aria-controls")}"]`)).toBeVisible();
    await whys.nth(1).click();
    await expect(whys.nth(1)).toHaveAttribute("aria-expanded", "true");
    await expect(whys.nth(0)).toHaveAttribute("aria-expanded", "false");
    await expect(dlg.locator('button[aria-controls][aria-expanded="true"]:not([aria-controls$="-detail"])')).toHaveCount(1);
  });

  test("Esc로 닫힘(주소는 /로, 같은 문서)", async ({ page }) => {
    await openModal(page);
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
    await expect(page).toHaveURL("/");
    expect(await sameDocument(page)).toBe(true);
  });

  // 2026-12-03 QA에서 찾은 버그(설명 펼친 채 Esc → 팝업까지 닫힘), PR #77에서 고침
  test("Esc는 펼친 '왜?' 설명을 먼저 닫고, 한 번 더 누르면 팝업을 닫는다", async ({ page }) => {
    const dlg = await openModal(page);
    await dlg.getByRole("button", { name: /^자세히/ }).first().click();
    const why = dlg.getByRole("button", { name: /원어로 보기/ }).first();
    await why.click();
    await expect(why).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(why).toHaveAttribute("aria-expanded", "false");
    await expect(why).toBeFocused();
    await expect(dlg).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toHaveCount(0);
    await expect(page).toHaveURL("/");
    expect(await sameDocument(page)).toBe(true);
  });

  test("뒤로 가기로 닫힘(같은 문서)", async ({ page }) => {
    await openModal(page);
    await page.goBack();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page).toHaveURL("/");
    expect(await sameDocument(page)).toBe(true);
  });

  test("닫기 버튼, 바깥 누르기로 닫힘", async ({ page, isMobile }) => {
    const dlg = await openModal(page);
    await dlg.getByRole("button", { name: /닫기/ }).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page).toHaveURL("/");
    test.skip(isMobile, "모바일 팝업은 화면 전체라 바깥이 없다");
    await track(page).locator('li[data-active="true"] a').first().click();
    await expect(dialog(page)).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(dialog(page)).toHaveCount(0);
    await expect(page).toHaveURL("/");
  });
});

test.describe("질문 페이지", () => {
  test("직접 열기", async ({ page }) => {
    const card = approved[0];
    await page.goto(`/q/${card.question}/`);
    await expect(page.getByRole("heading", { level: 1 })).not.toBeEmpty();
    await expect(page.locator("article").first()).toBeVisible();
  });

  // 12/4: 쟁점 칩 안 sr-only(absolute)가 스크롤 상자 밖으로 빠져 휴대폰에서 페이지가 가로로 넘쳤다(CI에서 공감 버튼 클릭이 어긋남)
  test("질문 페이지는 가로로 넘치지 않는다(쟁점 칩 줄 포함)", async ({ page }) => {
    await page.goto(`/q/${approved[0].question}/`);
    await waitHydrated(page);
    const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(sw).toBeLessThanOrEqual(cw);
  });

  test("#카드id 딥링크로 열면 그 카드가 펼쳐져 있고, 공감 버튼이 동작", async ({ page }) => {
    const card = approved[0];
    await page.goto(`/q/${card.question}/#${card.id}`);
    await waitHydrated(page);
    const article = page.locator(`article[id="${card.id}"]`);
    await expect(article.getByRole("button", { name: /접기/ }).first()).toHaveAttribute("aria-expanded", "true");
    await expect(article.locator(`[id="${card.id}-detail"]`)).toBeVisible();
    const near = article.getByRole("button", { name: /나랑 비슷해/ });
    await near.click();
    await expect(near).toHaveAttribute("aria-pressed", "true");
    // 아래쪽 '접기'(근거 끝, 공감 버튼 위)로도 접힌다
    await article.getByRole("button", { name: /접기/ }).last().click();
    await expect(article.locator(`[id="${card.id}-detail"]`)).toBeHidden();
  });
});
