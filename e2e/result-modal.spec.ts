import type { Page } from "@playwright/test";
import { HISTORY_KEY } from "../src/lib/result-history";
import { answersBy, nameOf, rank, resultUrl } from "./content";
import { expect, expectNoAxeViolations, test, waitHydrated } from "./fixtures";

/**
 * 결과 화면의 카드·질문·철학자 링크는 팝업(12/7 사용자 결정 ①). 새로 시작하는 버튼(질문 카드 둘러보기 등)은 이동 그대로.
 * - 카드·질문 → 홈과 같은 질문 팝업, 그 카드가 펼쳐진 채. 주소 /q/<질문>/#<카드>, 뒤로 가기로 닫히고 결과는 그대로.
 * - 철학자 → 철학자 팝업(철학자 페이지와 같은 본문) + '페이지로 열기 / 닫기' 띠. 주소 /philosophers/<id>/.
 * - 팝업 안 링크는 일반 페이지 이동(팝업 안에서 또 팝업 없음), 옮겨 간 페이지는 스크롤된다.
 */
test.use({ viewport: { width: 375, height: 812 } });

function answersFor(id: string) {
  let seed = 11;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let k = 0; k < 40000; k++) {
    const a = answersBy((_, n) => Math.floor(rnd() * n));
    if (rank(a)[0].id === id) return a;
  }
  throw new Error(`${id}이 1위인 답을 못 찾음`);
}

const TOP = "nietzsche";
const url = resultUrl(TOP, answersFor(TOP));
const resultPath = new RegExp(`/result/${TOP}/#r=`);

async function openResult(page: Page) {
  await page.goto(url);
  await waitHydrated(page);
  await expect(page.locator("#top-person")).toBeVisible();
}

async function expectScrollsToBottom(page: Page) {
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).not.toBe("hidden");
  await page.mouse.move(187, 400);
  await expect
    .poll(async () => {
      await page.mouse.wheel(0, 4000);
      return page.evaluate(() => Math.ceil(document.scrollingElement!.scrollTop + innerHeight) >= document.scrollingElement!.scrollHeight - 2);
    })
    .toBe(true);
}

test.describe("결과 화면 팝업(12/7)", () => {
  test("카드 링크 → 질문 팝업: 그 카드가 펼쳐져 보이고 주소가 바뀌며, 뒤로 가기로 닫히고 결과는 그대로", async ({ page }) => {
    await openResult(page);
    const tile = page.locator('section[aria-labelledby="for-you-title"] a[href^="/q/"]').first();
    const href = (await tile.getAttribute("href"))!;
    const card = href.split("#")[1];
    await tile.click();
    const dlg = page.getByRole("dialog");
    await expect(dlg).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${href.replace(/[/#]/g, "\\$&")}$`));
    await expect(dlg.locator(`[id="${card}-toggle"]`)).toHaveAttribute("aria-expanded", "true");
    await expect(dlg.locator(`[id="${card}"]`)).toBeInViewport();
    await expect.poll(() => page.evaluate(() => document.documentElement.style.overflow)).toBe("hidden");
    await expectNoAxeViolations(page);

    await page.goBack();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(page).toHaveURL(resultPath);
    await expect(page.locator("#top-person")).toContainText(nameOf(TOP));
    await expect.poll(() => page.evaluate(() => document.documentElement.style.overflow)).toBe("");
  });

  test("비교 카드 → 철학자 팝업: 철학자 페이지 본문, Esc로 닫히면 그 카드로 포커스, '페이지로 열기'는 그 페이지", async ({ page }) => {
    await openResult(page);
    const tile = page.getByRole("list", { name: "가장 먼 사람" }).getByRole("link");
    const id = (await tile.getAttribute("href"))!.split("/")[2];
    await tile.click();
    const dlg = page.getByRole("dialog", { name: nameOf(id) });
    await expect(dlg).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/philosophers/${id}/$`));
    await expect(dlg.getByRole("heading", { level: 2, name: nameOf(id) })).toBeVisible();
    await expect(dlg.getByRole("heading", { level: 3, name: "답한 질문" })).toBeVisible();
    await expectNoAxeViolations(page);

    await page.keyboard.press("Escape");
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(page).toHaveURL(resultPath);
    await expect(tile).toBeFocused();

    await tile.click();
    await expect(dlg).toBeVisible();
    await dlg.getByRole("link", { name: "페이지로 열기" }).click();
    await expect(page).toHaveURL(new RegExp(`/philosophers/${id}/$`));
    await expect(page.getByRole("heading", { level: 1, name: nameOf(id) })).toBeVisible();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
  });

  test("철학자 팝업 안 질문 링크는 일반 이동(팝업 안 팝업 없음), 옮겨 간 페이지가 스크롤된다", async ({ page }) => {
    await openResult(page);
    await page.getByRole("link", { name: `더 알아보기: ${nameOf(TOP)}` }).click();
    const dlg = page.getByRole("dialog", { name: nameOf(TOP) });
    const q = dlg.locator('a[href^="/q/"]').first();
    await expect(q).toBeVisible();
    await q.click();
    await expect(page).toHaveURL(/\/q\/[^/]+\/(#.*)?$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectScrollsToBottom(page);
  });

  test("키보드: 질문 카드 링크를 Enter로 열고, 닫기 버튼으로 닫으면 포커스가 돌아온다", async ({ page }) => {
    await openResult(page);
    const tile = page.locator('section[aria-labelledby="for-you-title"] a[href^="/q/"]').first();
    await tile.focus();
    await page.keyboard.press("Enter");
    const dlg = page.getByRole("dialog");
    await expect(dlg).toBeVisible();
    await dlg.getByRole("button", { name: /닫기/ }).click();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(page).toHaveURL(resultPath);
    await expect(tile).toBeFocused();
  });

  test("새로 시작하는 버튼은 이동 그대로: '질문 카드 둘러보기'", async ({ page }) => {
    await openResult(page);
    await page.getByRole("link", { name: "질문 카드 →" }).click();
    await expect(page).not.toHaveURL(/\/result\//);
    await expect(page.locator("dialog[open]")).toHaveCount(0);
  });
});

test.describe("랜덤 결과(12/7 사용자 결정: 테스트 시작 화면에 항상)", () => {
  test("쿼리 없이도 버튼이 보이고, 누르면 실제 결과 화면 + '랜덤 결과(기록 안 됨)', 지난 결과·하루 합계에 0건", async ({ page }) => {
    const counts: string[] = [];
    page.on("request", (r) => r.url().includes("/api/count") && counts.push(r.url()));
    await page.goto("/test/");
    await waitHydrated(page);
    // 12/10부터 /test/ 기본 시작 화면은 이지선다 안내, 랜덤 결과는 그 맨 아래
    await expect(page.getByRole("heading", { name: "이지선다 테스트" })).toBeVisible();
    await expect(page.getByText("기록 안 됨", { exact: true })).toBeVisible();
    const btn = page.getByRole("button", { name: /랜덤 결과/ });
    await waitHydrated(page, btn);
    await btn.click();
    await expect(page).toHaveURL(/\/result\/[\w-]+\/#r=/);
    await expect(page.locator("#top-person")).toBeVisible();
    await expect(page.getByText("랜덤 결과(기록 안 됨)")).toBeVisible();
    await expect(page.getByRole("link", { name: "나도 테스트하기" })).toHaveCount(0);
    expect(await page.evaluate((k) => localStorage.getItem(k), HISTORY_KEY)).toBeNull();
    expect(counts).toEqual([]);

    // 점검 12/16 A2: '다른 랜덤 결과'는 /test/로 돌아가지 않고 그 자리에서 다른 철학자 결과로(1탭·1화면)
    const first = new URL(page.url()).pathname;
    const next = page.getByRole("button", { name: /다른 랜덤 결과/ });
    await waitHydrated(page, next);
    await next.click();
    await expect(page).toHaveURL((u) => /^\/result\/[\w-]+\/$/.test(u.pathname) && u.pathname !== first && u.hash.startsWith("#r="));
    await expect(page.locator("#top-person")).toBeVisible();
    await expect(page.getByText("랜덤 결과(기록 안 됨)")).toBeVisible();
    expect(await page.evaluate((k) => localStorage.getItem(k), HISTORY_KEY)).toBeNull();
    expect(counts).toEqual([]);
  });
});
