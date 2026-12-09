import type { APIRequestContext, Page } from "@playwright/test";
import { content, philosophers, schools } from "./content";
import { counter, expect, expectNoAxeViolations, gotoHome, test, track, waitHydrated } from "./fixtures";

/** 홈 콘텐츠(PR #77): 오늘의 한 문장 · 카드 한 줄 · 생각 스타일 7가지. */

// ── 오늘의 한 문장: 한국 날짜로 고르는 규칙(src/lib/content/daily.ts)을 테스트 쪽에서 따로 계산해 맞춰 본다 ──
const DAY = 86_400_000;
const KST = 9 * 3_600_000;
const candidates = content.cards
  .filter((c) => c.status === "approved")
  .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}
const kstDay = (instant: Date) => new Date(instant.getTime() + KST).toISOString().slice(0, 10);
function expectedDaily(instant: Date) {
  const n = candidates.length;
  let stride = 7;
  while (n > 1 && gcd(stride, n) !== 1) stride++;
  const key = kstDay(instant);
  const d = Math.floor(Date.parse(`${key}T00:00:00Z`) / DAY);
  return candidates[(((d * stride) % n) + n) % n];
}

// 한국 시간 2026-12-03 23:30 = UTC 14:30. 한 시간 뒤면 한국은 다음 날.
const NIGHT = new Date("2026-12-03T14:30:00Z");
const NEXT_DAY = new Date("2026-12-03T15:30:00Z");

const daily = (page: Page) => page.getByRole("region", { name: "오늘의 한 문장" });

async function openHomeAt(page: Page, when: Date) {
  await page.clock.setFixedTime(when);
  await gotoHome(page);
  // HTML에는 빌드한 날의 문장이 미리 있다: 그 시각의 날짜 문장으로 바뀔 때까지
  await expect(daily(page)).toHaveAttribute("data-day", kstDay(when));
}

/** 모바일(640px 미만)은 접혀 있어 출처·원어·'이 질문 보기'가 숨어 있다: '더 보기'로 펼친다. */
async function expandDaily(page: Page, isMobile: boolean) {
  if (!isMobile) return;
  const more = daily(page).getByRole("button", { name: /더 보기/ });
  await more.click();
  await expect(daily(page).getByRole("button", { name: /접기/ })).toHaveAttribute("aria-expanded", "true");
}

test.describe("오늘의 한 문장", () => {
  test("한국 날짜로 고른 문장, 자정(KST)이 지나면 바뀜", async ({ page, isMobile }) => {
    const today = expectedDaily(NIGHT);
    await openHomeAt(page, NIGHT);
    await expandDaily(page, isMobile);
    await expect(daily(page).locator("blockquote")).toContainText(today.excerpt.ko);
    await expect(daily(page)).toContainText(philosophers.find((p) => p.id === today.philosopher)!.name);
    await expect(daily(page)).toContainText("원문 발췌");

    const tomorrow = expectedDaily(NEXT_DAY);
    expect(tomorrow.id, "후보가 2장 이상이면 다음 날은 다른 카드").not.toBe(today.id);
    await page.clock.setFixedTime(NEXT_DAY);
    await page.reload();
    await expect(daily(page).locator("blockquote")).toContainText(tomorrow.excerpt.ko);
  });

  test("'원어로 보기'에 원문과 '이 요약이 놓친 것', '왜 이 문장?' 설명", async ({ page, isMobile }) => {
    const today = expectedDaily(NIGHT);
    await openHomeAt(page, NIGHT);
    await expandDaily(page, isMobile);
    const original = daily(page).getByRole("button", { name: /원어로 보기/ });
    await original.click();
    await expect(original).toHaveAttribute("aria-expanded", "true");
    const panel = page.locator(`[id="${await original.getAttribute("aria-controls")}"]`);
    await expect(panel).toContainText(today.excerpt.original);
    await expect(panel).toContainText("이 카드 요약이 놓친 것");
    // 설명은 한 번에 하나
    const why = daily(page).getByRole("button", { name: "왜 이 문장?" });
    await why.click();
    await expect(why).toHaveAttribute("aria-expanded", "true");
    await expect(original).toHaveAttribute("aria-expanded", "false");
  });

  test("'이 질문 보기'가 그 질문 팝업을 엶", async ({ page, isMobile }) => {
    const today = expectedDaily(NIGHT);
    await openHomeAt(page, NIGHT);
    await expandDaily(page, isMobile);
    await daily(page).getByRole("link", { name: /이 질문 보기/ }).click();
    const dlg = page.getByRole("dialog");
    await expect(dlg).toBeVisible();
    await expect(page).toHaveURL(`/q/${today.question}/`);
    await expect(dlg.locator(`article[id="${today.id}"]`)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page).toHaveURL("/");
  });

  test("모바일: 처음엔 문장 2줄 + 인용 수준·출처로 접혀 있고 '더 보기'로 펼치고 접음", async ({ page, isMobile }) => {
    const today = expectedDaily(NIGHT);
    const name = philosophers.find((p) => p.id === today.philosopher)!.name;
    await openHomeAt(page, NIGHT);
    const more = daily(page).getByRole("button", { name: /더 보기/ });
    const ask = daily(page).getByRole("link", { name: /이 질문 보기/ });
    if (!isMobile) {
      // 640px 이상은 늘 펼친 형태
      await expect(more).toBeHidden();
      await expect(ask).toBeVisible();
      return;
    }
    await expect(more).toHaveAttribute("aria-expanded", "false");
    await expect(ask).toBeHidden();
    // 접혀도 인용 수준 라벨과 '철학자 · 책'은 보인다(설명 가능성 원칙, 디자인 리뷰 12/3)
    const caption = daily(page).locator("figcaption");
    await expect(caption.getByText("원문 발췌")).toBeVisible();
    await expect(caption).toContainText(`${name} · ${today.source.book}`);
    // 문장은 2줄로 잘림: 문장 칸 + 출처 한 줄
    const h = await daily(page).locator("#daily-body").evaluate((el) => el.getBoundingClientRect().height);
    expect(h).toBeLessThan(80);

    await more.click();
    const fold = daily(page).getByRole("button", { name: /접기/ });
    await expect(fold).toHaveAttribute("aria-expanded", "true");
    await expect(ask).toBeVisible();
    await expect(caption).toContainText(today.source.location);
    // 펼쳐 둔 설명은 접을 때 같이 닫힌다
    const original = daily(page).getByRole("button", { name: /원어로 보기/ });
    await original.click();
    await expect(original).toHaveAttribute("aria-expanded", "true");
    await fold.click();
    await expect(more).toHaveAttribute("aria-expanded", "false");
    await expect(ask).toBeHidden();
  });
});

/** 빌드한 날(KST): 배포 HTML의 data-day. 그날 정오를 '방문 시각'으로 쓴다. */
async function builtNoon(request: APIRequestContext, addDays = 0) {
  const html = await (await request.get("/")).text();
  const day = /data-day="(\d{4}-\d{2}-\d{2})"/.exec(html)![1];
  return { html, when: new Date(Date.parse(`${day}T12:00:00+09:00`) + addDays * DAY) };
}

/** /data/daily.json 응답을 풀어 줄 때까지 잡아 둔다. */
async function holdDailyList(page: Page) {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  await page.route("**/data/daily.json", async (route) => {
    await gate;
    await route.continue();
  });
  return release;
}

test.describe("오늘의 한 문장: HTML에 미리 그리기", () => {
  test("빌드한 날 문장이 HTML에 있고, 그날 방문하면 목록 없이도 그대로", async ({ page, request }) => {
    const { html, when } = await builtNoon(request);
    const built = expectedDaily(when);
    const shown = html.replace(/<script[\s\S]*?<\/script>/g, "");
    expect(shown).toContain(built.excerpt.ko.replace(/&/g, "&amp;").replace(/'/g, "&#x27;").replace(/"/g, "&quot;"));
    await holdDailyList(page);
    await openHomeAt(page, when);
    await expect(daily(page).locator("blockquote")).toContainText(built.excerpt.ko);
  });

  // 예약 배포가 늦거나 실패해 옛 HTML이 남은 경우(하루·여러 날)
  for (const days of [1, 5]) {
    test(`${days}일 지난 HTML: 하이드레이션 뒤 그날 문장으로 바뀜, 레이아웃 흔들림 작음`, async ({ page, request, isMobile }) => {
      const { when: builtWhen } = await builtNoon(request);
      const { when } = await builtNoon(request, days);
      const old = expectedDaily(builtWhen);
      const today = expectedDaily(when);
      expect(today.id).not.toBe(old.id);
      const release = await holdDailyList(page);
      await page.addInitScript(() => {
        const w = window as unknown as { shift: number; shiftSources: string[] };
        w.shift = 0;
        w.shiftSources = [];
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as unknown as { value: number; sources?: { node?: Element | null }[] }[]) {
            w.shift += e.value;
            for (const src of e.sources ?? []) {
              const n = src.node;
              if (n) w.shiftSources.push(`${e.value.toFixed(4)} <${n.tagName.toLowerCase()}${n.className ? "." + String(n.className).split(" ")[0] : ""}>`);
            }
          }
        }).observe({ type: "layout-shift", buffered: true });
      });
      await page.clock.setFixedTime(when);
      // 목록을 잡아 둔 동안은 load 이벤트가 오지 않을 수 있어(preload) gotoHome 대신 직접 기다린다
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await waitHydrated(page);
      await expect(daily(page).locator("blockquote")).toContainText(old.excerpt.ko);
      await expect(counter(page)).toHaveText(/^1 \/ \d+$/);
      const below = () => counter(page).evaluate((e) => e.getBoundingClientRect().top + window.scrollY);
      const y0 = await below();
      release();
      await expect(daily(page).locator("blockquote")).toContainText(today.excerpt.ko);
      await expect(daily(page)).toHaveAttribute("data-day", kstDay(when));
      await expect(daily(page)).toContainText(philosophers.find((p) => p.id === today.philosopher)!.name);
      // 모바일은 접힌 형태라 어느 날 문장이든 높이가 같다. 640px 이상은 출처가 두 줄인 날이 있어 몇 줄만큼 움직일 수 있다
      // (빌드 날짜에 따라 문장이 달라지므로 데스크톱은 위치 대신 CLS 값만 본다)
      if (isMobile) expect(await below()).toBe(y0);
      // 바뀐 화면이 그려진 뒤의 레이아웃 흔들림
      const { shift, sources } = await page.evaluate(
        () =>
          new Promise<{ shift: number; sources: string }>((r) =>
            requestAnimationFrame(() =>
              setTimeout(() => {
                const w = window as unknown as { shift: number; shiftSources: string[] };
                r({ shift: w.shift, sources: w.shiftSources.join(", ") });
              }, 100),
            ),
          ),
      );
      // 모바일 기준 0.01 → 0.02(2026-12-07): 리눅스 CI에서만 0.011~0.0117이 나오고 맥은 0.0012 이하. 모바일 띠 높이 변화가 아니라 글꼴 렌더링 차이.
      // Google '좋음' 기준은 0.1이고, 640·1280은 #203에서 0.019 이하를 이미 받아들였다. 넘으면 어떤 요소가 움직였는지 메시지에 남긴다.
      expect(shift, `CLS 움직인 요소: ${sources}`).toBeLessThan(isMobile ? 0.02 : 0.05);
    });
  }

  test("다른 날인데 목록을 못 받으면 옛 문장을 두지 않고 접음, 빌드한 날이면 그대로", async ({ page, request }) => {
    await page.route("**/data/daily.json", (route) => route.fulfill({ contentType: "application/json", body: "x" }));
    const { when: later } = await builtNoon(request, 1);
    await page.clock.setFixedTime(later);
    await gotoHome(page);
    await expect(daily(page)).toHaveCount(0);

    const { when } = await builtNoon(request);
    await page.clock.setFixedTime(when);
    await page.reload();
    await waitHydrated(page);
    await expect(daily(page).locator("blockquote")).toContainText(expectedDaily(when).excerpt.ko);
  });
});

test.describe("카드 한 줄", () => {
  test("갈래마다 대표 철학자의 굵은 한 줄 + 인용 수준 라벨", async ({ page }) => {
    await gotoHome(page);
    const card = track(page).locator('li[data-active="true"]');
    const href = await card.locator("a").first().getAttribute("href");
    const qid = href!.split("/")[2];
    const question = content.topics.flatMap((t) => t.questions).find((q) => q.id === qid)!;
    const approved = content.cards.filter((c) => c.status === "approved" && c.question === qid);
    const axesWithCard = question.axes.filter((a) => approved.some((c) => c.axis === a.id));

    const lines = card.getByRole("list", { name: "철학자 한 줄" }).getByRole("listitem");
    await expect(lines).toHaveCount(axesWithCard.length);
    for (const [i, axis] of axesWithCard.entries()) {
      // 그 갈래 철학자 순서대로 첫 공개 카드
      const lead = axis.philosophers
        .map((pid) => approved.find((c) => c.philosopher === pid))
        .find(Boolean)!;
      await expect(lines.nth(i)).toContainText(lead.hook);
      await expect(lines.nth(i)).toContainText(/직접 인용|의역|해석/);
    }
  });
});

test.describe("생각 스타일", () => {
  const gallery = (page: Page) => page.getByRole("list", { name: /생각 스타일, 좌우로 넘기기/ });
  const styleDialog = (page: Page) => page.getByRole("dialog");

  test(`${schools.length}가지 카드, 좁은 화면에서는 가로로 넘김`, async ({ page, isMobile }) => {
    await gotoHome(page);
    const cards = gallery(page).getByRole("button");
    await expect(cards).toHaveCount(schools.length);
    if (isMobile) {
      const scrollable = await gallery(page).evaluate((el) => el.scrollWidth > el.clientWidth);
      expect(scrollable, "가로 스크롤").toBe(true);
      await cards.last().scrollIntoViewIfNeeded();
      await expect(cards.last()).toBeInViewport();
    }
  });

  test("팝업: 포커스는 팝업 안, Esc로 닫으면 누른 카드로 돌아감", async ({ page }) => {
    await gotoHome(page);
    const first = gallery(page).getByRole("button").first();
    await first.click();
    const dlg = styleDialog(page);
    await expect(dlg).toBeVisible();
    await expect(dlg.getByRole("heading", { level: 3 })).toBeVisible();
    await expect(dlg.getByRole("button", { name: /닫기/ })).toBeFocused();
    await expectNoAxeViolations(page, "dialog[open]");
    await page.keyboard.press("Escape");
    await expect(styleDialog(page)).toHaveCount(0);
    await expect(first).toBeFocused();
  });

  test("바깥 누르기·닫기 버튼으로 닫힘, 철학자 링크는 그 페이지로", async ({ page }) => {
    await gotoHome(page);
    // 철학자 링크를 보려면 사람이 있는 결이어야 한다(12/9 명단 10명으로 빈 결이 생김)
    const second = gallery(page).getByRole("button").nth(schools.findIndex((s, i) => i > 0 && s.philosophers.length > 0));
    await second.click();
    await expect(styleDialog(page)).toBeVisible();
    await page.mouse.click(5, 5); // 모바일은 아래 시트, 데스크톱은 가운데 팝업: 왼쪽 위는 배경
    await expect(styleDialog(page)).toHaveCount(0);

    await second.click();
    await styleDialog(page).getByRole("button", { name: /닫기/ }).click();
    await expect(styleDialog(page)).toHaveCount(0);

    await second.click();
    const links = styleDialog(page).locator('a[href^="/philosophers/"]');
    await expect(links.first()).toBeVisible();
    const href = await links.first().getAttribute("href");
    await links.first().click();
    await expect(page).toHaveURL(href!);
  });
});
