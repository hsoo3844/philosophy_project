import type { Page } from "@playwright/test";
import { philosophers } from "./content";
import {
  categoryButton,
  counter,
  expect,
  gotoHome,
  listToggle,
  menuButton,
  siteMenu,
  test,
  track,
  viewButton,
  waitCardSettled,
  waitHydrated,
} from "./fixtures";

/** '2 / 9' → 9 */
async function total(page: Page) {
  return Number((await counter(page).innerText()).split("/")[1]);
}
const dialog = (page: Page) => page.getByRole("dialog");
const activeCard = (page: Page) => track(page).locator('li[data-active="true"]');

test.describe("홈 카드 넘기기", () => {
  test("버튼으로 넘기기(데스크톱)", async ({ page, isMobile }) => {
    test.skip(isMobile, "터치 기기에서는 화살표 버튼을 숨긴다");
    await gotoHome(page);
    const n = await total(page);
    const prev = page.getByRole("button", { name: "이전 카드" });
    const next = page.getByRole("button", { name: "다음 카드" });
    await expect(prev).toBeDisabled();
    await next.click();
    await expect(counter(page)).toHaveText(`2 / ${n}`);
    await expect(activeCard(page)).toHaveAttribute("data-index", "1");
    await prev.click();
    await expect(counter(page)).toHaveText(`1 / ${n}`);
  });

  test("화살표 버튼은 터치 기기에서 숨김", async ({ page, isMobile }) => {
    test.skip(!isMobile, "모바일 전용");
    await gotoHome(page);
    await expect(page.getByRole("button", { name: "다음 카드" })).toBeHidden();
  });

  test("키보드 ←→로 넘기기", async ({ page }) => {
    await gotoHome(page);
    const n = await total(page);
    await track(page).focus();
    await page.keyboard.press("ArrowRight");
    await expect(counter(page)).toHaveText(`2 / ${n}`);
    await page.keyboard.press("ArrowRight");
    await expect(counter(page)).toHaveText(`3 / ${n}`);
    await page.keyboard.press("ArrowLeft");
    await expect(counter(page)).toHaveText(`2 / ${n}`);
  });

  test("키보드 End·Home으로 마지막·첫 카드", async ({ page }) => {
    await gotoHome(page);
    const n = await total(page);
    await track(page).focus();
    await page.keyboard.press("End");
    await expect(counter(page)).toHaveText(`${n} / ${n}`);
    await waitCardSettled(page);
    await page.keyboard.press("Home");
    await expect(counter(page)).toHaveText(`1 / ${n}`);
  });

  test("키보드 연타: →를 빠르게 두 번 누르면 두 장 넘어감", async ({ page }) => {
    await gotoHome(page);
    const n = await total(page);
    await track(page).focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(counter(page)).toHaveText(`3 / ${n}`);
    await waitCardSettled(page);
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect(counter(page)).toHaveText(`1 / ${n}`);
  });

  test("손가락으로 밀기(모바일)", async ({ page, isMobile }) => {
    test.skip(!isMobile, "터치 밀기는 모바일에서");
    await gotoHome(page);
    const n = await total(page);
    // 폰트에 따라 카드가 화면 아래로 밀릴 수 있어(CI 리눅스) 먼저 화면 안으로, 밀 위치도 보이는 부분 안에서
    await track(page).evaluate((el) => el.scrollIntoView({ block: "center" }));
    const box = (await track(page).boundingBox())!;
    const vh = page.viewportSize()!.height;
    const y = Math.max(box.y, 0) + (Math.min(box.y + box.height, vh) - Math.max(box.y, 0)) / 2;
    // 실제 손가락처럼 터치 시작 → 조금씩 이동 → 뗌(CDP 터치 이벤트)
    const cdp = await page.context().newCDPSession(page);
    const x0 = box.x + box.width * 0.8;
    const dx = box.width * 0.6;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y }] });
    for (let i = 1; i <= 12; i++) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 - (dx * i) / 12, y }] });
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect(counter(page)).toHaveText(`2 / ${n}`);
    await expect(dialog(page)).toHaveCount(0);
  });

  test("마우스로 끌어 넘기기 → 팝업은 안 뜸(데스크톱)", async ({ page, isMobile }) => {
    test.skip(isMobile, "마우스 끌기는 데스크톱에서");
    await gotoHome(page);
    const n = await total(page);
    // 위에 내용이 늘면 카드가 화면 아래로 밀리므로 먼저 화면 가운데로
    await track(page).evaluate((el) => el.scrollIntoView({ block: "center" }));
    const box = (await activeCard(page).boundingBox())!;
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width * 0.7, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.4, y, { steps: 10 });
    await page.mouse.up();
    await expect(counter(page)).toHaveText(`2 / ${n}`);
    await expect(dialog(page)).toHaveCount(0);
    await expect(page).toHaveURL("/");
  });

  test("옆 카드를 누르면 그 카드로, 가운데 카드를 누르면 팝업", async ({ page }) => {
    await gotoHome(page);
    const n = await total(page);
    const side = track(page).locator('li[data-index="1"] a').first();
    await side.click({ position: { x: 10, y: 60 } });
    await expect(counter(page)).toHaveText(`2 / ${n}`);
    await expect(dialog(page)).toHaveCount(0);
    await waitCardSettled(page);
    await activeCard(page).locator("a").first().click();
    await expect(dialog(page)).toBeVisible();
    await expect(page).toHaveURL(/\/q\/[\w-]+\/$/);
  });
});

test.describe("홈 카테고리·보기 방식", () => {
  test("카테고리 팝업에서 고르면 그 질문만, 첫 카드부터", async ({ page }) => {
    await gotoHome(page);
    await track(page).focus();
    await page.keyboard.press("ArrowRight");
    await categoryButton(page).click();
    const sheet = dialog(page);
    await expect(sheet.getByRole("heading", { name: "요즘 무슨 고민이 있어요?" })).toBeVisible();
    const choice = sheet.getByRole("button", { name: /관계/ });
    const count = Number((await choice.innerText()).match(/질문 (\d+)개/)![1]);
    await choice.click();
    await expect(sheet).toBeHidden();
    await expect(counter(page)).toHaveText(`1 / ${count}`);
    await expect(categoryButton(page)).toContainText("관계");
    // 닫기 버튼으로도 닫힌다
    await categoryButton(page).click();
    await dialog(page).getByRole("button", { name: "닫기" }).click();
    await expect(dialog(page)).toHaveCount(0);
  });

  test("전체보기 켜고 끄기, 목록 항목을 누르면 팝업", async ({ page }) => {
    await gotoHome(page);
    await listToggle(page).click();
    await expect(listToggle(page)).toHaveAttribute("aria-pressed", "true");
    await expect(track(page)).toHaveCount(0);
    await expect(viewButton(page, "카드")).toHaveAttribute("aria-pressed", "true");
    const region = page.getByRole("region", { name: "질문 카드" });
    const items = region.locator("section :is(ul, ol) > li > a");
    await expect(items.nth(3)).toBeVisible();
    await items.first().click();
    await expect(dialog(page)).toBeVisible();
    await expect(dialog(page).locator("article").first()).toBeVisible();
    await dialog(page).getByRole("button", { name: /닫기/ }).click();
    await expect(dialog(page)).toHaveCount(0);
    await listToggle(page).click();
    await expect(track(page)).toBeVisible();
  });

  test(`철학자 보기: ${philosophers.length}명, 계열별 묶음, 카테고리 숨김`, async ({ page }) => {
    await gotoHome(page);
    await viewButton(page, "철학자").click();
    await expect(viewButton(page, "철학자")).toHaveAttribute("aria-pressed", "true");
    const region = page.getByRole("region", { name: "질문 카드" });
    await expect(region.locator('a[href^="/philosophers/"]')).toHaveCount(philosophers.length);
    const schoolsUsed = new Set(philosophers.map((p) => p.school)).size;
    await expect(region.getByRole("heading", { level: 2 })).toHaveCount(schoolsUsed);
    await expect(categoryButton(page)).toHaveCount(0);
    await region.getByRole("link", { name: philosophers[0].name, exact: true }).click();
    await expect(page).toHaveURL(`/philosophers/${philosophers[0].id}/`);
  });
});

test.describe("홈 기억(이 탭 동안)", () => {
  test("보던 카드·보기: 철학자 페이지 갔다 뒤로 와도 그대로", async ({ page }) => {
    await gotoHome(page);
    const n = await total(page);
    await track(page).focus();
    // 한 장씩: 스크롤이 끝나 '지금 카드'가 바뀐 뒤 다음 키를 누른다
    await page.keyboard.press("ArrowRight");
    await expect(counter(page)).toHaveText(`2 / ${n}`);
    await page.keyboard.press("ArrowRight");
    await expect(counter(page)).toHaveText(`3 / ${n}`);
    await viewButton(page, "철학자").click();
    await page.locator('a[href="/philosophers/kant/"]').click();
    await expect(page).toHaveURL("/philosophers/kant/");
    await page.goBack();
    await expect(page).toHaveURL("/");
    await expect(viewButton(page, "철학자")).toHaveAttribute("aria-pressed", "true");
    await waitHydrated(page);
    await viewButton(page, "카드").click();
    await expect(counter(page)).toHaveText(`3 / ${n}`);
    await expect(activeCard(page)).toHaveAttribute("data-index", "2");
  });

  test("전체보기·카테고리: 다른 페이지 → 뒤로, 새로고침해도 유지, 새 탭은 처음부터", async ({ page, context }) => {
    await gotoHome(page);
    await listToggle(page).click();
    await categoryButton(page).click();
    await dialog(page).getByRole("button", { name: /관계/ }).click();
    await menuButton(page).click();
    await siteMenu(page).getByRole("link", { name: "소개·번역 원칙" }).click();
    await expect(page).toHaveURL("/about/");
    await page.goBack();
    await expect(page).toHaveURL("/");
    await expect(listToggle(page)).toHaveAttribute("aria-pressed", "true");
    await expect(categoryButton(page)).toContainText("관계");
    await page.reload();
    await expect(listToggle(page)).toHaveAttribute("aria-pressed", "true");
    await expect(categoryButton(page)).toContainText("관계");

    // sessionStorage는 탭마다 따로: 새 탭은 카드·전체부터
    const fresh = await context.browser()!.newContext();
    const p2 = await fresh.newPage();
    await p2.goto(page.url());
    await expect(counter(p2)).toHaveText(/^1 \/ \d+$/);
    await expect(viewButton(p2, "카드")).toHaveAttribute("aria-pressed", "true");
    await expect(categoryButton(p2)).toContainText("전체");
    await fresh.close();
  });
});

test.describe("홈 테스트 진입점", () => {
  test("아래 '테스트 시작' 버튼 → /test/", async ({ page }) => {
    await gotoHome(page);
    const start = page.getByRole("main").getByRole("link", { name: /^테스트 시작/ });
    await expect(start).toHaveCount(1); // 홈의 유일한 진입점
    await start.click();
    await expect(page).toHaveURL("/test/");
    await expect(page.getByLabel("닉네임")).toBeVisible();
  });
});

test.describe("머리글 메뉴", () => {
  test("열기 · Esc로 닫고 포커스는 메뉴 버튼으로", async ({ page }) => {
    await gotoHome(page);
    await menuButton(page).click();
    await expect(siteMenu(page)).toBeVisible();
    await expect(menuButton(page)).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(siteMenu(page)).toBeHidden();
    await expect(menuButton(page)).toBeFocused();
  });

  test("바깥을 누르면 메뉴만 닫히고 아래 항목은 안 눌림", async ({ page }) => {
    await gotoHome(page);
    await listToggle(page).click();
    await menuButton(page).click();
    const item = page.getByRole("region", { name: "질문 카드" }).locator("section :is(ul, ol) > li > a").first();
    const box = (await item.boundingBox())!;
    await page.mouse.click(box.x + 20, box.y + 15);
    await expect(siteMenu(page)).toBeHidden();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page).toHaveURL("/");
  });

  test("홈에서 '홈' → 메뉴 닫히고 처음 상태(카드·전체·첫 카드)", async ({ page }) => {
    await gotoHome(page);
    await categoryButton(page).click();
    await dialog(page).getByRole("button", { name: /관계/ }).click();
    await track(page).focus();
    await page.keyboard.press("ArrowRight");
    await expect(counter(page)).toHaveText(/^2 \//);
    await menuButton(page).click();
    await siteMenu(page).getByRole("link", { name: "홈", exact: true }).click();
    await expect(siteMenu(page)).toBeHidden();
    await expect(categoryButton(page)).toContainText("전체");
    await expect(counter(page)).toHaveText(/^1 \/ \d+$/);
  });

  test("다른 페이지에서 '철학자' → 홈 철학자 보기, '홈' → 카드 보기", async ({ page }) => {
    await page.goto("/about/");
    await waitHydrated(page);
    await menuButton(page).click();
    await siteMenu(page).getByRole("link", { name: "철학자", exact: true }).click();
    await expect(page).toHaveURL("/");
    await expect(viewButton(page, "철학자")).toHaveAttribute("aria-pressed", "true");
    await expect(siteMenu(page)).toBeHidden();

    await page.goto("/privacy/");
    await waitHydrated(page);
    await menuButton(page).click();
    await siteMenu(page).getByRole("link", { name: "홈", exact: true }).click();
    await expect(page).toHaveURL("/");
    await expect(viewButton(page, "카드")).toHaveAttribute("aria-pressed", "true");
  });

  test("홈에서 '질문 전체보기' → 목록, 카테고리 링크 → 이동하며 닫힘", async ({ page }) => {
    await gotoHome(page);
    await menuButton(page).click();
    await siteMenu(page).getByRole("link", { name: "질문 전체보기" }).click();
    await expect(listToggle(page)).toHaveAttribute("aria-pressed", "true");
    await expect(siteMenu(page)).toBeHidden();
    await menuButton(page).click();
    await siteMenu(page).getByRole("link", { name: "관계", exact: true }).click();
    await expect(page).toHaveURL("/topics/relation/");
    await expect(siteMenu(page)).toBeHidden();
    await menuButton(page).click();
    await siteMenu(page).getByRole("link", { name: "나와 닮은 철학자 찾기" }).click();
    await expect(page).toHaveURL("/test/");
  });
});

// 로빙 tabindex(외부 감사 2차): Tab은 지금 카드에만 멈추고, ←→로 넘기면 포커스가 새 카드로 따라간다.
test("카드 넘기기: Tab은 지금 카드 하나에만, ←→로 포커스 이동", async ({ page }) => {
  await gotoHome(page);
  const links = track(page).locator("li > a");
  await expect(track(page).locator('li > a[tabindex="0"]')).toHaveCount(1);
  expect(await links.count()).toBeGreaterThan(1);
  await links.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(counter(page)).toHaveText(/^2 \//);
  await expect(activeCard(page).locator("> a")).toBeFocused();
  await expect(activeCard(page).locator("> a")).toHaveAttribute("tabindex", "0");
  await page.keyboard.press("Tab");
  await expect(track(page).locator("li > a:focus")).toHaveCount(0);
});

// 결과 화면의 '홈으로'(/#me=<철학자>): 그 철학자가 답한 질문 띠(디자인 리뷰 12/3). 해시가 없으면 띠도 테두리도 없다.
test.describe("테스트 마친 사람의 홈(#me)", () => {
  const kant = philosophers.find((p) => p.id === "kant")!;

  test("해시 없으면 띠 없음", async ({ page }) => {
    await gotoHome(page);
    await expect(page.getByRole("button", { name: /답한 질문/ })).toBeHidden();
  });

  test("띠 → 그 철학자 카드만, 닫기 × → 원래대로", async ({ page }) => {
    await page.goto("/#me=kant");
    await expect(counter(page)).toHaveText(/^1 \/ \d+$/);
    await waitHydrated(page);
    const all = await total(page);
    const band = page.getByRole("button", { name: new RegExp(`${kant.name}가 답한 질문 \\d+개`) });
    await expect(band).toBeVisible();
    const n = Number((await band.innerText()).match(/(\d+)개/)![1]);
    await band.click();
    await expect(counter(page)).toHaveText(`1 / ${n}`);
    await expect(categoryButton(page)).toContainText(kant.name);
    await expect(activeCard(page)).toContainText(kant.name);
    await page.getByRole("button", { name: /^닫기: 닮은 철학자/ }).click();
    await expect(band).toBeHidden();
    await expect(counter(page)).toHaveText(`1 / ${all}`);
    expect(new URL(page.url()).hash).toBe("");
  });
});
