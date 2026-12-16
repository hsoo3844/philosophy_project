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

/** 포커스·마우스를 문장 추천 밖으로: 바로 위 순서 안내 줄의 글자 부분을 누른다(제목 h1을 누르면 맨 위로 굴러 문장 추천이 화면 밖이 됨, 12/16 B7). */
async function away(page: Page) {
  await page.getByText(/^(무작위 순서|최근 2주 많이 연 순서)\./).click({ position: { x: 4, y: 4 } });
}

/** 빌드한 날 정오(KST)로 시계를 맞추고(가짜 시계) 홈을 열어 문장 추천을 화면 안으로. 목록을 받아 화살표가 보일 때까지. */
async function open(page: Page, day: string) {
  await page.clock.install({ time: new Date(`${day}T12:00:00+09:00`) });
  await gotoHome(page);
  // 문장 추천은 질문 카드 아래(12/16 B7)라 1280×800 첫 화면 밖이다. 화면 밖이면 자동 넘김이 멈추므로 화면 안으로 굴려 둔다
  await box(page).scrollIntoViewIfNeeded();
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
    await away(page);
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
    await away(page);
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
    await away(page);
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

/** 상자(테두리 있는 칸)·화살표·문장 칸의 화면 위치. */
async function layout(page: Page) {
  return box(page).evaluate((sec) => {
    const r = (el: Element | null) => {
      const q = el!.getBoundingClientRect();
      return { l: q.left, r: q.right, t: q.top, b: q.bottom, w: q.width, h: q.height };
    };
    const card = sec.querySelector("h2")!.parentElement!;
    return {
      vw: document.documentElement.clientWidth,
      card: r(card),
      cardPadR: parseFloat(getComputedStyle(card).paddingRight),
      prev: r(sec.querySelector("button[aria-label='이전 문장']")),
      next: r(sec.querySelector("button[aria-label='다음 문장']")),
      title: r(sec.querySelector("h2")),
      quote: r(sec.querySelector("blockquote")),
      link: r(sec.querySelector("blockquote a")),
      caption: r(sec.querySelector("figcaption")),
      titleText: sec.querySelector("h2")!.textContent,
    };
  });
}

/** 상자 가운데에서 dx만큼 마우스로 끈다(steps번에 나눠). 놓기 전 문장 칸의 transform을 돌려준다. */
async function dragBy(page: Page, dx: number, steps = 12) {
  // 모바일은 아래 고정 탭 바가 화면 아래끝 문장을 가릴 수 있어(질문이 늘어 문장 추천이 아래로 감) 가운데로 굴린 뒤 끈다
  await box(page).locator("blockquote").evaluate((el) => el.scrollIntoView({ block: "center" }));
  const r =(await box(page).locator("blockquote").boundingBox())!;
  const x = r.x + r.width / 2;
  const y = r.y + r.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y, { steps });
  const mid = await box(page).locator("figure").evaluate((el) => (el as HTMLElement).style.transform);
  await page.mouse.up();
  return mid;
}

test.describe("문장 추천: 배치(12/10 사용자)", () => {
  for (const width of [375, 1280]) {
    test(`${width}px: 화살표는 상자 양옆 바깥·화면 안·44px, 말한 사람은 상자 오른쪽 아래, 문장은 칸 세로 가운데`, async ({ page, request }) => {
      await page.setViewportSize({ width, height: 800 });
      const day = await builtDay(request);
      await open(page, day);
      const L = await layout(page);
      for (const b of [L.prev, L.next]) {
        expect(b.w).toBeGreaterThanOrEqual(44);
        expect(b.h).toBeGreaterThanOrEqual(44);
        expect(b.l).toBeGreaterThanOrEqual(0);
        expect(b.r).toBeLessThanOrEqual(L.vw);
        // 세로로 상자 가운데쯤
        expect(Math.abs((b.t + b.b) / 2 - (L.card.t + L.card.b) / 2)).toBeLessThanOrEqual(2);
      }
      expect(L.prev.r).toBeLessThanOrEqual(L.card.l);
      expect(L.next.l).toBeGreaterThanOrEqual(L.card.r);
      // 제목 줄에는 '문장 추천'만, 이름은 문장 아래 오른쪽 끝
      expect(L.titleText).toBe("문장 추천");
      expect(L.caption.t).toBeGreaterThanOrEqual(L.quote.b - 1);
      expect(L.caption.b).toBeLessThanOrEqual(L.card.b);
      const name = box(page).locator("[data-source]");
      const nr = (await name.boundingBox())!;
      expect(Math.abs(nr.x + nr.width - (L.card.r - 1 - L.cardPadR))).toBeLessThanOrEqual(2);
      // 넘겨도: 문장은 칸 세로 가운데, 상자 높이 그대로
      const next = box(page).getByRole("button", { name: "다음 문장" });
      for (let k = 0; k < 6; k++) {
        const M = await layout(page);
        expect(M.card.h).toBe(L.card.h);
        expect(Math.abs((M.link.t + M.link.b) / 2 - (M.quote.t + M.quote.b) / 2)).toBeLessThanOrEqual(1.5);
        await next.click();
        await expect(sentence(page)).toContainText(nth(day, k + 1).excerpt.ko);
      }
      await expectNoHorizontalOverflow(page);
    });
  }

  test("화면 읽기: 링크 이름에 말한 사람, 보이는 이름 줄은 한 번만 읽힘", async ({ page, request }) => {
    const day = await builtDay(request);
    await open(page, day);
    const it = nth(day, 0);
    const person = content.philosophers.find((p) => p.id === it.philosopher)!.name;
    await expect(box(page).getByRole("link")).toHaveAccessibleName(new RegExp(`— ${person}, 이 문장의 카드 보기$`));
    await expect(box(page).locator("figcaption")).toHaveAttribute("aria-hidden", "true");
  });
});

test.describe("문장 추천: 끌어서 넘기기(12/10 사용자)", () => {
  test.use({ reducedMotion: "no-preference" });

  test("마우스로 왼쪽으로 끌면 다음, 오른쪽이면 이전, 끄는 동안 따라옴, 끈 뒤 클릭(팝업) 무시", async ({ page, request }) => {
    const day = await builtDay(request);
    await open(page, day);
    const w = (await layout(page)).card.w;
    const mid = await dragBy(page, -w * 0.35);
    expect(mid).toMatch(/^translateX\(-\d/);
    await expect(sentence(page)).toContainText(nth(day, 1).excerpt.ko);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page).toHaveURL("/");
    // 놓은 뒤 문장 칸은 제자리
    expect(await box(page).locator("figure").evaluate((el) => (el as HTMLElement).style.transform)).toBe("");
    await dragBy(page, w * 0.35);
    await expect(sentence(page)).toContainText(nth(day, 0).excerpt.ko);
    await dragBy(page, w * 0.35);
    await expect(sentence(page)).toContainText(nth(day, -1).excerpt.ko);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(box(page).locator("[aria-live]")).toHaveAttribute("aria-live", "polite");
  });

  test("짧고 느리게 끌면 제자리로, 끈 다음 그냥 누르면 팝업은 열림", async ({ page, request }) => {
    const day = await builtDay(request);
    await open(page, day);
    const w = (await layout(page)).card.w;
    await dragBy(page, -w * 0.1, 30);
    await expect(sentence(page)).toContainText(nth(day, 0).excerpt.ko);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    // 제자리로 돌아가는 움직임 뒤 transform 없음
    await expect.poll(() => box(page).locator("figure").evaluate((el) => getComputedStyle(el).transform)).toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
    await page.clock.runFor(1_000); // 끈 뒤 클릭 무시 시간(400ms) 지남
    await box(page).locator("blockquote a").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page).toHaveURL(`/q/${nth(day, 0).question}/#${nth(day, 0).id}`);
  });

  test("빠르게 튕기면 짧아도 넘김", async ({ page, request }) => {
    const day = await builtDay(request);
    await open(page, day);
    // 속도는 이벤트 시각으로 재므로 브라우저 안에서 짧은 간격으로 보낸다(CDP 왕복 지연에 흔들리지 않게)
    await box(page).locator("blockquote").evaluate(async (el) => {
      const r = el.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const ev = (type: string, dx: number) =>
        el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: "touch", isPrimary: true, clientX: x + dx, clientY: y }));
      const tick = () => new Promise((r) => setTimeout(r, 8));
      ev("pointerdown", 0);
      await tick();
      ev("pointermove", -12);
      await tick();
      ev("pointermove", -40);
      ev("pointerup", -40);
    });
    await expect(sentence(page)).toContainText(nth(day, 1).excerpt.ko);
  });
});

test("동작 줄이기면 끄는 동안 따라오지 않고 넘김만", async ({ page, request }) => {
  const day = await builtDay(request);
  await open(page, day);
  const w = (await layout(page)).card.w;
  const mid = await dragBy(page, -w * 0.35);
  expect(mid).toBe("");
  await expect(sentence(page)).toContainText(nth(day, 1).excerpt.ko);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
