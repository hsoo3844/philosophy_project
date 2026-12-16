import quick from "../content/quick-test.json";
import type { Page } from "@playwright/test";
import { expect, expectNoAxeViolations, mobileOnly, test, waitHydrated } from "./fixtures";

/**
 * 이지선다 결말 [공유](사용자 12/14, src/components/quick/QuickShareButton.tsx · src/app/test/quick/ending/[id]/page.tsx):
 * 결말 화면 맨 아래 [다시 하기] 옆에 버튼 하나. 휴대폰은 navigator.share, 그 밖은 클립보드 복사 + '복사됨'.
 * 공유 주소는 결말 공유 페이지(결말 id만, 답·닉네임 없음) → 받은 사람은 결말 제목·이야기·그림 + '나도 해 보기'.
 * 파일 공유가 되는 휴대폰은 결말 인스타 스토리 이미지(/og/quick-story/<id>.jpg, 12/16)도 파일로 함께, 안 되면 주소만.
 */
const TOTAL = quick.stages.reduce((n, s) => n + s.slots.length, 0);
const ID = "lean-epicurean-community";
const ending = quick.endings.find((e) => e.id === ID)!;

/**
 * 공유 창·클립보드를 가짜로: 받은 값을 window에 남긴다(파일은 이름·종류·크기만).
 * files: 이 휴대폰이 파일 공유를 지원하는지(navigator.canShare({files})의 답).
 */
async function mockShare(page: Page, { files = true } = {}) {
  await page.addInitScript((canFiles) => {
    const w = window as unknown as { __shared: unknown[]; __copied: string[] };
    w.__shared = [];
    w.__copied = [];
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (d: ShareData) => {
        w.__shared.push({ ...d, files: d.files?.map((f) => ({ name: f.name, type: f.type, size: f.size })) });
      },
    });
    Object.defineProperty(navigator, "canShare", {
      configurable: true,
      value: (d?: ShareData) => (d?.files?.length ? canFiles : true),
    });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (t: string) => {
          w.__copied.push(t);
        },
      },
    });
  }, files);
}

const sent = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as {
      __shared: { title?: string; text?: string; url?: string; files?: { name: string; type: string; size: number }[] }[];
      __copied: string[];
    };
    return { shared: w.__shared, copied: w.__copied };
  });

test.describe("이지선다 결말 공유", () => {
  test("결말 화면: [공유] 하나가 [다시 하기] 옆, 누르면 공유 창(휴대폰) 또는 복사 + '복사됨'(데스크톱), 주소는 결말 id만", async ({ page }, info) => {
    await mockShare(page);
    await page.goto(`/test/quick/#ending=${ID}`);
    await waitHydrated(page);
    const result = page.locator("section[aria-labelledby=quick-ending-title]");
    await expect(page.locator("#quick-ending-title")).toContainText(ending.title);
    const share = result.getByRole("button", { name: "공유", exact: true });
    await expect(share).toHaveCount(1);
    await expect(share).toBeVisible();
    // [다시 하기]와 같은 줄(모바일은 반반, 데스크톱은 나란히)
    const again = (await result.getByRole("button", { name: "다시 하기" }).boundingBox())!;
    const box = (await share.boundingBox())!;
    expect(Math.abs(box.y - again.y)).toBeLessThan(2);
    expect(box.height).toBeGreaterThanOrEqual(44);
    await share.click();
    const url = `/test/quick/ending/${ID}/`;
    if (info.project.name === "mobile") {
      await expect.poll(async () => (await sent(page)).shared.length).toBe(1);
      const [d] = (await sent(page)).shared;
      expect(d.url).toMatch(new RegExp(`^https?://[^/]+${url}$`));
      expect(d.text).toBe(`이지선다 테스트 결말: ${ending.title}`);
      expect(d.title).toBeTruthy();
      // 파일 공유가 되는 휴대폰: 결말 인스타 스토리 이미지 1장(<결말 id>.jpg)을 함께
      expect(d.files).toHaveLength(1);
      expect(d.files![0]).toMatchObject({ name: `${ID}.jpg`, type: "image/jpeg" });
      expect(d.files![0].size).toBeGreaterThan(10_000);
      expect((await sent(page)).copied).toEqual([]);
    } else {
      await expect.poll(async () => (await sent(page)).copied.length).toBe(1);
      const [t] = (await sent(page)).copied;
      expect(t).toMatch(new RegExp(`^이지선다 테스트 결말: ${ending.title} https?://[^/]+${url}$`));
      await expect(result.locator("[data-quick-share]")).toHaveText("복사됨");
      expect((await sent(page)).shared).toEqual([]);
    }
  });

  test("파일 공유가 안 되는 휴대폰은 예전처럼 주소만 공유", mobileOnly, async ({ page }) => {
    await mockShare(page, { files: false });
    await page.goto(`/test/quick/#ending=${ID}`);
    await waitHydrated(page);
    await page.getByRole("button", { name: "공유", exact: true }).click();
    await expect.poll(async () => (await sent(page)).shared.length).toBe(1);
    const [d] = (await sent(page)).shared;
    expect(new URL(d.url!).pathname).toBe(`/test/quick/ending/${ID}/`);
    expect(d.text).toBe(`이지선다 테스트 결말: ${ending.title}`);
    expect(d.files).toBeUndefined();
    expect((await sent(page)).copied).toEqual([]);
  });

  test("끝까지 넘긴 결말(닉네임 있음)을 공유해도 주소·문장에 닉네임·답이 없다", mobileOnly, async ({ page }) => {
    test.setTimeout(90_000);
    await mockShare(page);
    await page.goto("/test/quick/");
    await waitHydrated(page);
    await page.getByLabel(/닉네임/).fill("민지");
    await page.getByRole("button", { name: "출발하기" }).click();
    const card = page.locator("[data-card]");
    for (let i = 1; i <= TOTAL; i++) {
      if (!(await card.isVisible())) await page.locator("[data-walker]").locator("..").click({ position: { x: 12, y: 12 } });
      await expect(card).toBeVisible();
      await page.locator(`button[data-side=${i % 2 ? "yes" : "no"}]`).click();
    }
    await expect(page.locator("#quick-ending-title")).toContainText("민지");
    const title = (await page.locator("#quick-ending-title").innerText()).split("\n").at(-1)!.trim();
    const id = quick.endings.find((e) => e.title === title)!.id;
    await page.getByRole("button", { name: "공유", exact: true }).click();
    await expect.poll(async () => (await sent(page)).shared.length).toBe(1);
    const [d] = (await sent(page)).shared;
    expect(new URL(d.url!).pathname).toBe(`/test/quick/ending/${id}/`);
    expect(new URL(d.url!).search + new URL(d.url!).hash).toBe("");
    expect(d.files?.map((f) => f.name)).toEqual([`${id}.jpg`]);
    expect(JSON.stringify(d)).not.toContain("민지");
  });

  for (const scheme of ["light", "dark"] as const)
    test(`공유 주소를 열면 그 결말: 제목·이야기·그림·'나도 해 보기', 닉네임 없이, axe 0(${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(`/test/quick/ending/${ID}/`);
      const h1 = page.getByRole("heading", { level: 1 });
      await expect(h1).toContainText(ending.title);
      await expect(page.locator("main")).toContainText(ending.story);
      const img = page.locator("[data-portrait] svg[role=img]");
      await expect(img).toBeVisible();
      await expect(img).toHaveAttribute("aria-label", new RegExp(`^${ending.title}: 여든 살 당신, `));
      expect(await page.locator("[data-portrait]").getAttribute("data-portrait")).toMatch(new RegExp(`^${ID}\\|`));
      const again = page.getByRole("link", { name: "나도 해 보기" });
      await expect(again).toHaveAttribute("href", "/test/quick/");
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", new RegExp(`/og/quick/${ID}\\.jpg$`));
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
      await expectNoAxeViolations(page);
      await again.click();
      await expect(page).toHaveURL(/\/test\/quick\/$/);
    });

  test("결말 62개 모두 공유 페이지가 있고 제목이 맞다, 스토리 이미지도 있다", mobileOnly, async ({ request }) => {
    for (const e of quick.endings) {
      const r = await request.get(`/test/quick/ending/${e.id}/`);
      expect(r.status(), e.id).toBe(200);
      expect(await r.text(), e.id).toContain(e.title);
      const img = await request.get(`/og/quick-story/${e.id}.jpg`);
      expect(img.status(), e.id).toBe(200);
      expect(img.headers()["content-type"], e.id).toContain("image/jpeg");
    }
  });
});
