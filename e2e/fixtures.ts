import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Locator, type Page } from "@playwright/test";

/**
 * 공통 준비:
 * - 콘솔 에러·페이지 에러를 모아 테스트가 끝날 때 0개인지 확인한다(모든 테스트에 자동).
 * - 정적 서버에는 Cloudflare Pages Function(/api/*)이 없으므로 공감·의견 API를 가짜로 응답한다.
 */
export const test = base.extend<{ errors: string[] }>({
  errors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(`console: ${m.text()}`);
      });
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      await page.route("**/api/empathy**", (route) =>
        route.fulfill({ json: { near: 3, far: 1 } }),
      );
      // 하루 합계 카운터(결정 9-c): 정적 서버에는 함수가 없으므로 204로
      await page.route("**/api/count", (route) => route.fulfill({ status: 204 }));
      await page.route("**/api/feedback", (route) =>
        route.fulfill({ status: 201, json: { ok: true } }),
      );
      await page.route("**/api/verify", (route) =>
        route.fulfill({ status: 201, json: { ok: true } }),
      );
      await use(errors);
      expect(errors, "콘솔 에러 없음").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/**
 * 모바일 프로젝트에서만 돌리는 테스트(화면 크기와 무관한 링크·계산 확인, 375px 고정 화면 등, 2026-12-04 중복 정리).
 * desktop 프로젝트가 playwright.config.ts의 grepInvert로 뺀다. 데스크톱에서만 볼 것이 있는 테스트에는 붙이지 않는다.
 */
export const mobileOnly = { tag: "@mobile-only" };

/** 접근성(WCAG 2 A·AA) 위반 0. sel을 주면 그 영역만 검사한다. */
export async function expectNoAxeViolations(page: Page, sel?: string) {
  let builder = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]);
  if (sel) builder = builder.include(sel);
  const { violations } = await builder.analyze();
  const summary = violations.map(
    (v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`,
  );
  expect(summary, "axe 위반 없음").toEqual([]);
}

/**
 * 결과 화면 공유 줄(사용자 12/7): [이미지 저장][결과 공유]는 결론 카드(섹션) 바깥, 카드 아래 끝 바로 밑(24px 안)에 한 줄로 나란히, 누르는 높이 44px 이상.
 */
export async function expectShareRightBelowCard(page: Page) {
  const card = page.locator("section", { has: page.locator("#top-person") }).first();
  const c = (await card.boundingBox())!;
  const boxes = [];
  for (const name of ["이미지 저장", "결과 공유"]) {
    const button = page.getByRole("button", { name });
    await expect(card.getByRole("button", { name }), `${name}은 카드 바깥`).toHaveCount(0);
    const b = (await button.boundingBox())!;
    expect(b.height, name).toBeGreaterThanOrEqual(44);
    expect(b.y - (c.y + c.height), `${name}은 카드 바로 아래`).toBeGreaterThanOrEqual(0);
    expect(b.y - (c.y + c.height), `${name}은 카드 바로 아래`).toBeLessThanOrEqual(24);
    expect(b.x + b.width, `${name}은 카드 폭 안`).toBeLessThanOrEqual(c.x + c.width + 1);
    boxes.push(b);
  }
  expect(Math.abs(boxes[0].y - boxes[1].y), "두 버튼은 한 줄").toBeLessThanOrEqual(1);
}

/** 화면이 가로로 넘치지 않는다(가로 스크롤 없음). */
export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow, "가로 넘침 없음").toBeLessThanOrEqual(0);
}

/** 홈 카드 넘기기의 'n / 전체' 표시. */
export const counter = (page: Page) =>
  page.getByRole("region", { name: "질문 카드" }).locator("p[aria-live=polite]");

/** 홈 카드 넘기기 목록(가로 스크롤 ul). */
export const track = (page: Page) =>
  page.getByRole("region", { name: "질문 카드" }).getByRole("list", { name: /좌우로 넘기기/ });

/**
 * 카드 넘기기 스크롤이 끝나 '지금 카드'가 가운데에 멈출 때까지 기다린다.
 * (scrollTo({behavior:"smooth"})는 reducedMotion이어도 부드럽게 움직여서, 도중에 누르면 옆 카드가 눌린다)
 */
export async function waitCardSettled(page: Page) {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const ul = document.querySelector<HTMLElement>('section[aria-label="질문 카드"] ul[aria-label$="좌우로 넘기기"]');
          const li = ul?.querySelector<HTMLElement>('li[data-active="true"]');
          if (!ul || !li) return Infinity;
          const a = ul.getBoundingClientRect();
          const b = li.getBoundingClientRect();
          return Math.abs(a.left + a.width / 2 - (b.left + b.width / 2));
        }),
      { message: "가운데 카드가 멈춤" },
    )
    .toBeLessThan(2);
}

/**
 * 홈 카드 넘기기의 '지금 카드'를 공개 카드가 min장 이상인 질문까지 옮긴다(키보드 →).
 * 명단을 10명으로 줄여(12/9, src/lib/people/active.ts) 카드가 1장뿐인 질문이 생겼기 때문.
 */
export async function moveToQuestionWithCards(page: Page, cardsOf: (questionId: string) => number, min = 2) {
  for (let i = 1; i < 40; i++) {
    const href = await track(page).locator('li[data-active="true"] a').first().getAttribute("href");
    const id = href?.match(/^\/q\/([^/]+)\//)?.[1];
    if (id && cardsOf(id) >= min) return waitCardSettled(page);
    await track(page).focus();
    await page.keyboard.press("ArrowRight");
    await expect(counter(page)).toHaveText(new RegExp(`^${i + 1} / `));
  }
  throw new Error(`공개 카드 ${min}장 이상인 질문이 홈에 없음`);
}

/** 홈 보기 방식(카드/철학자) 버튼. */
export const viewButton = (page: Page, name: "카드" | "철학자") =>
  page.getByRole("group", { name: "보기 방식" }).getByRole("button", { name, exact: true });

export const listToggle = (page: Page) => page.getByRole("button", { name: "전체보기" });
export const categoryButton = (page: Page) =>
  page.getByRole("button", { name: /^카테고리/ });
export const menuButton = (page: Page) => page.getByRole("button", { name: "메뉴" });
export const siteMenu = (page: Page) => page.getByRole("navigation", { name: "사이트 메뉴" });
/** 늘 보이는 탭 5개(사용자 12/7): 모바일은 아래 고정 바, 640px 이상은 머리글 아래 줄. */
export const mainTabs = (page: Page) => page.getByRole("navigation", { name: "주요 메뉴" });

/** 홈을 열고 하이드레이션이 끝날 때까지(카드 표시 '1 / N'이 보이고 버튼이 반응) 기다린다. */
export async function gotoHome(page: Page) {
  await page.goto("/");
  await expect(counter(page)).toHaveText(/^1 \/ \d+$/);
  await waitHydrated(page);
}

/**
 * React 하이드레이션이 끝났는지(정적 HTML만 있을 때 누르면 반응이 없다).
 * target을 주면 그 요소 자체가 React에 연결됐는지 본다: 머리글 메뉴가 먼저 연결돼도 본문은 늦을 수 있다
 * (바쁜 컴퓨터에서 닉네임을 하이드레이션 전에 넣어 값이 지워지고 '시작하기'가 꺼진 채 시간 초과, 2026-12-04).
 */
export async function waitHydrated(page: Page, target?: Locator) {
  if (target) {
    await expect
      .poll(() => target.evaluate((el) => Object.keys(el).some((k) => k.startsWith("__reactProps"))), {
        message: "요소가 React에 연결됨",
      })
      .toBe(true);
    return;
  }
  await page.waitForFunction(() => {
    const el = document.querySelector("button[aria-label='메뉴']");
    return !!el && Object.keys(el).some((k) => k.startsWith("__reactProps"));
  });
}

/**
 * 결과 주소를 '이 탭에서 테스트를 끝낸 내 결과'로 연다(계획서 C4: 내 결과가 아니면 공유 줄 대신 '나도 테스트 해 보기').
 * 실제 흐름(TestFlow → saveLastResult)과 같은 sessionStorage 값을 페이지 스크립트보다 먼저 넣는다.
 */
export async function markOwnResult(page: Page) {
  await page.addInitScript(() => {
    if (location.pathname.startsWith("/result/") && /^#(r|a)=/.test(location.hash)) {
      sessionStorage.setItem("last-result:v1", JSON.stringify({ path: location.pathname, hash: location.hash }));
    }
  });
}

/** 테스트 시작 화면에 닉네임을 넣고 '시작하기'가 켜질 때까지(입력이 React 상태에 반영될 때까지) 기다린다. */
export async function fillNickname(page: Page, nickname: string) {
  const input = page.getByLabel("닉네임");
  const start = page.getByRole("button", { name: "시작하기" });
  await waitHydrated(page, input);
  await input.fill(nickname);
  await expect(start).toBeEnabled();
  return start;
}
