import type { Page } from "@playwright/test";
import { content } from "./content";
import { expect, gotoHome, test, track, waitHydrated } from "./fixtures";

const dialog = (page: Page) => page.getByRole("dialog");

/** 홈 가운데 카드를 눌러 질문 팝업을 연다. */
async function openModal(page: Page) {
  await gotoHome(page);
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
    const whys = dlg.getByRole("button", { name: /이 문장은 누구의 말인가/ });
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

  // 버그(2026-12-03 QA): '왜?' 설명을 펼친 상태에서 Esc를 한 번 누르면 설명만 닫혀야 하는데
  // (ExplainProvider의 Esc 처리 + 예전 점검 스크립트의 기대) <dialog>의 cancel도 같이 일어나 팝업까지 닫힌다.
  test.fixme("Esc는 펼친 '왜?' 설명을 먼저 닫고, 한 번 더 누르면 팝업을 닫는다", async ({ page }) => {
    const dlg = await openModal(page);
    const whys = dlg.getByRole("button", { name: /이 문장은 누구의 말인가/ });
    await whys.nth(1).click();
    await expect(whys.nth(1)).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(whys.nth(1)).toHaveAttribute("aria-expanded", "false");
    await expect(whys.nth(1)).toBeFocused();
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

  test("#카드id 딥링크로 열면 그 카드가 펼쳐져 있고, 공감 버튼이 동작", async ({ page }) => {
    const card = approved[0];
    await page.goto(`/q/${card.question}/#${card.id}`);
    await waitHydrated(page);
    const article = page.locator(`article[id="${card.id}"]`);
    await expect(article.getByRole("button", { name: /접기/ })).toHaveAttribute("aria-expanded", "true");
    await expect(article.locator(`[id="${card.id}-detail"]`)).toBeVisible();
    const near = article.getByRole("button", { name: /나랑 비슷해/ });
    await near.click();
    await expect(near).toHaveAttribute("aria-pressed", "true");
    await article.getByRole("button", { name: /접기/ }).click();
    await expect(article.locator(`[id="${card.id}-detail"]`)).toBeHidden();
  });
});
