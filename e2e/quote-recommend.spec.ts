import type { APIRequestContext, Page } from "@playwright/test";
import { content } from "./content";
import { expect, expectNoAxeViolations, expectNoHorizontalOverflow, gotoHome, test } from "./fixtures";

/**
 * 홈 '문장 추천'(12/9 사용자 결정): 자동 넘김(가짜 시계) · 멈춤 조건 · 동작 줄이기 · 화살표·키보드 · axe.
 * 순서·간격 규칙(src/lib/content/recommend.ts)을 여기서 따로 계산해 맞춰 본다.
 */
const DAY = 86_400_000;
const candidates = content.cards.filter((c) => c.status === "approved").sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}
/** 그 날짜(YYYY-MM-DD)에서 k일 뒤의 문장 = 추천 k번째. */
function nth(day: string, k: number) {
  const n = candidates.length;
  let stride = 7;
  while (n > 1 && gcd(stride, n) !== 1) stride++;
  const d = Math.floor(Date.parse(`${day}T00:00:00Z`) / DAY) + k;
  return candidates[(((d * stride) % n) + n) % n];
}
const wait = (text: string) => Math.min(10_000, 6_000 + 80 * [...text].length);

const box = (page: Page) => page.getByRole("region", { name: "문장 추천" });
const sentence = (page: Page) => box(page).locator("blockquote");

async function builtDay(request: APIRequestContext) {
  const html = await (await request.get("/")).text();
  return /data-day="(\d{4}-\d{2}-\d{2})"/.exec(html)![1];
}

/** 빌드한 날 정오(KST)로 시계를 맞추고(가짜 시계) 홈을 연다. 목록을 받아 화살표가 보일 때까지. */
async function open(page: Page, day: string) {
  await page.clock.install({ time: new Date(`${day}T12:00:00+09:00`) });
  await gotoHome(page);
  await expect(box(page).getByRole("button", { name: "다음 문장" })).toBeVisible();
  await expect(sentence(page)).toContainText(nth(day, 0).excerpt.ko);
}

test.describe("문장 추천: 자동 넘김", () => {
  test.use({ reducedMotion: "no-preference" });

  test("문장 길이만큼 기다렸다 다음 문장(내일의 문장), 그 전엔 그대로", async ({ page, request }) => {
    const day = await builtDay(request);
    await open(page, day);
    // 시계는 실제 시간으로도 흐르므로, 포커스로 멈췄다가 풀어 타이머를 지금부터 다시 세게 한다
    await box(page).locator("blockquote a").focus();
    await expect(box(page)).toHaveAttribute("data-run", "false");
    await page.locator("h1").click();
    await expect(box(page)).toHaveAttribute("data-run", "true");
    const first = nth(day, 0).excerpt.ko;
    await page.clock.runFor(wait(first) - 500);
    await expect(sentence(page)).toContainText(first);
    await page.clock.runFor(1_000);
    await expect(sentence(page)).toContainText(nth(day, 1).excerpt.ko);
    // 자동 넘김은 읽어 주지 않는다
    await expect(box(page).locator("[aria-live]")).toHaveAttribute("aria-live", "off");
  });

  test("멈춤: 마우스 올림 · 포커스 · 탭 숨김", async ({ page, request, isMobile }) => {
    const day = await builtDay(request);
    await open(page, day);
    const first = nth(day, 0).excerpt.ko;
    if (!isMobile) {
      await box(page).hover();
      await expect(box(page)).toHaveAttribute("data-run", "false");
      await page.clock.runFor(20_000);
      await expect(sentence(page)).toContainText(first);
      await page.mouse.move(0, 0);
    }
    await box(page).locator("blockquote a").focus();
    await expect(box(page)).toHaveAttribute("data-run", "false");
    await page.clock.runFor(20_000);
    await expect(sentence(page)).toContainText(first);
    await page.locator("h1").click();
    await expect(box(page)).toHaveAttribute("data-run", "true");

    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect(box(page)).toHaveAttribute("data-run", "false");
    await page.clock.runFor(20_000);
    await expect(sentence(page)).toContainText(first);
  });
});

test.describe("문장 추천: 조작", () => {
  test("동작 줄이기면 자동으로 넘기지 않음", async ({ page, request }) => {
    const day = await builtDay(request);
    await open(page, day);
    await expect(box(page)).toHaveAttribute("data-run", "false");
    await page.clock.runFor(30_000);
    await expect(sentence(page)).toContainText(nth(day, 0).excerpt.ko);
  });

  test("화살표·키보드 ←→로 넘기고 끝에서 돌아옴, 넘기면 polite로 알림, 화살표 44px", async ({ page, request }) => {
    const day = await builtDay(request);
    await open(page, day);
    const next = box(page).getByRole("button", { name: "다음 문장" });
    const prev = box(page).getByRole("button", { name: "이전 문장" });
    for (const b of [next, prev]) {
      const r = (await b.boundingBox())!;
      expect(r.width).toBeGreaterThanOrEqual(44);
      expect(r.height).toBeGreaterThanOrEqual(44);
    }
    await next.click();
    await expect(sentence(page)).toContainText(nth(day, 1).excerpt.ko);
    await expect(box(page).locator("[aria-live]")).toHaveAttribute("aria-live", "polite");
    await prev.click();
    await prev.click();
    await expect(sentence(page)).toContainText(nth(day, -1).excerpt.ko); // 처음에서 이전 = 마지막(돌아감)
    await box(page).locator("blockquote a").focus();
    await page.keyboard.press("ArrowRight");
    await expect(sentence(page)).toContainText(nth(day, 0).excerpt.ko);
    await page.keyboard.press("ArrowRight");
    await expect(sentence(page)).toContainText(nth(day, 1).excerpt.ko);
  });

  test("넘겨도 높이·아래 위치 그대로, 넘침·axe 0", async ({ page, request }) => {
    const day = await builtDay(request);
    await open(page, day);
    const h0 = (await box(page).boundingBox())!.height;
    const next = box(page).getByRole("button", { name: "다음 문장" });
    for (let k = 1; k <= 8; k++) {
      await next.click();
      await expect(sentence(page)).toContainText(nth(day, k).excerpt.ko);
      expect((await box(page).boundingBox())!.height).toBe(h0);
    }
    await expectNoHorizontalOverflow(page);
    await expectNoAxeViolations(page, "section[aria-labelledby='quote-title']");
  });
});

test.describe("문장 추천: 넘김 방향(12/9 사용자 \"좌우로 전환\")", () => {
  test.use({ reducedMotion: "no-preference" });

  /** 지금 문장의 넘김 움직임: 클래스와 첫 키프레임 transform. */
  const motion = (page: Page) =>
    sentence(page)
      .locator("a > span")
      .first()
      .evaluate((el) => {
        const a = el.getAnimations()[0];
        return { cls: el.className, from: a ? String((a.effect as KeyframeEffect).getKeyframes()[0].transform) : null };
      });

  test("다음(›·→)은 오른쪽에서, 이전(‹·←)은 왼쪽에서 들어옴, 위아래 움직임 없음", async ({ page, request }) => {
    const day = await builtDay(request);
    await open(page, day);
    await box(page).locator("blockquote a").focus(); // 자동 넘김 멈춤
    await box(page).getByRole("button", { name: "다음 문장" }).click();
    await expect(sentence(page)).toContainText(nth(day, 1).excerpt.ko);
    let m = await motion(page);
    expect(m.cls).toContain("animate-slide-next");
    // CSS 압축이 translateX(28px)를 translate(28px)로 줄인다: 가로 한 값만(세로 없음), 양수 = 오른쪽에서
    if (m.from) expect(m.from).toMatch(/^translateX?\(\d[^,]*\)$/);
    await box(page).getByRole("button", { name: "이전 문장" }).click();
    await expect(sentence(page)).toContainText(nth(day, 0).excerpt.ko);
    m = await motion(page);
    expect(m.cls).toContain("animate-slide-prev");
    if (m.from) expect(m.from).toMatch(/^translateX?\(-\d[^,]*\)$/);
    await page.keyboard.press("ArrowRight");
    expect((await motion(page)).cls).toContain("animate-slide-next");
    await page.keyboard.press("ArrowLeft");
    expect((await motion(page)).cls).toContain("animate-slide-prev");
    expect((await motion(page)).cls).not.toContain("animate-rise");
  });

  test("자동 넘김은 다음 방향(오른쪽에서)", async ({ page, request }) => {
    const day = await builtDay(request);
    await open(page, day);
    await box(page).locator("blockquote a").focus();
    await page.locator("h1").click();
    await expect(box(page)).toHaveAttribute("data-run", "true");
    await page.clock.runFor(wait(nth(day, 0).excerpt.ko) + 500);
    await expect(sentence(page)).toContainText(nth(day, 1).excerpt.ko);
    expect((await motion(page)).cls).toContain("animate-slide-next");
  });
});

test("동작 줄이기면 넘길 때 움직임 클래스 없음", async ({ page, request }) => {
  const day = await builtDay(request);
  await open(page, day);
  await box(page).getByRole("button", { name: "다음 문장" }).click();
  await expect(sentence(page)).toContainText(nth(day, 1).excerpt.ko);
  expect(await sentence(page).locator("a > span").first().getAttribute("class")).toBeNull();
});
