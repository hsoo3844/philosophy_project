import type { Page } from "@playwright/test";
import { answersBy, content, quiz, rank, resultUrl } from "./content";
import {
  categoryButton,
  expect,
  expectNoAxeViolations,
  expectNoHorizontalOverflow,
  gotoHome,
  sheetList,
  menuButton,
  siteMenu,
  test,
  track,
  waitHydrated,
  fillNickname,
  mobileOnly,
} from "./fixtures";

/**
 * 접근성(axe WCAG 2 A·AA 위반 0) + 가로 넘침 없음 + 콘솔 에러 없음(fixtures에서 자동).
 * 밝게·어둡게는 핵심 화면만(홈 카드, 질문 팝업, 테스트 문항, 결과, 철학자).
 * 데스크톱은 밝게의 눌러서 바뀌는 화면만, 정적 화면과 어둡게는 모바일에서만(2026-12-04 중복 정리).
 */
/** still: 눌러서 바뀌는 것이 없는 정적 화면(데스크톱에서는 반복하지 않는다). */
type Screen = { name: string; open: (page: Page) => Promise<void>; scope?: string; still?: boolean };

const answers = answersBy((i, n) => (i * 2) % n);
const topPerson = rank(answers)[0].id;
const firstApproved = content.cards.find((c) => c.status === "approved")!;

const core: Screen[] = [
  { name: "홈 카드", open: gotoHome },
  {
    name: "질문 팝업",
    open: async (page) => {
      await gotoHome(page);
      await track(page).locator('li[data-active="true"] a').first().click();
      await expect(page.getByRole("dialog").locator("article").first()).toBeVisible();
      await page.getByRole("dialog").getByRole("button", { name: /^자세히/ }).first().click();
      await page.getByRole("dialog").getByRole("button", { name: /^원어/ }).first().click();
    },
    scope: "dialog[open]",
  },
  {
    name: "테스트 문항",
    open: async (page) => {
      await page.goto("/test/#full");
      await waitHydrated(page);
      await (await fillNickname(page, "접근성")).click();
      await page.locator(`input[name="${quiz.questions[0].id}"]`).first().check();
    },
  },
  {
    name: "결과",
    open: async (page) => {
      await page.goto(resultUrl(topPerson, answers, "접근성"));
      await expect(page.locator("#top-person")).toBeVisible();
      // 근거 묶음('왜 이 결과?')을 연 상태로 검사. 막대 섹션은 12/7부터 처음부터 보인다
      await waitHydrated(page);
      await page.getByRole("button", { name: "이유", exact: true }).click();
      await expect(page.locator("#why-result")).toBeVisible();
    },
  },
  {
    name: "철학자(주장 펼침)",
    open: async (page) => {
      await page.goto("/philosophers/kant/");
      await waitHydrated(page);
      await page.getByRole("button", { name: "이유" }).first().click();
    },
  },
];

const others: Screen[] = [
  {
    name: "홈 카테고리 시트(전체 목록)",
    open: async (page) => {
      await gotoHome(page);
      await categoryButton(page).click();
      await expect(sheetList(page)).toBeVisible();
    },
  },
  {
    name: "메뉴 열림",
    open: async (page) => {
      await page.goto("/about/");
      await waitHydrated(page);
      await menuButton(page).click();
      await expect(siteMenu(page)).toBeVisible();
    },
  },
  {
    name: "질문 페이지(카드 펼침)",
    open: async (page) => {
      await page.goto(`/q/${firstApproved.question}/#${firstApproved.id}`);
      await waitHydrated(page);
    },
  },
  { name: "테스트 시작", still: true, open: async (page) => void (await page.goto("/test/")) },
  {
    name: "자세한 테스트 시작",
    still: true,
    open: async (page) => {
      await page.goto("/test/#full");
      await expect(page.getByLabel("닉네임")).toBeVisible();
    },
  },
  { name: "대주제", still: true, open: async (page) => void (await page.goto(`/topics/${content.topics[0].id}/`)) },
  { name: "철학자 목록", still: true, open: async (page) => void (await page.goto("/philosophers/")) },
  { name: "소개", still: true, open: async (page) => void (await page.goto("/about/")) },
  { name: "개인정보처리방침", still: true, open: async (page) => void (await page.goto("/privacy/")) },
  { name: "의견 보내기", still: true, open: async (page) => void (await page.goto("/feedback/")) },
];

for (const scheme of ["light", "dark"] as const) {
  test.describe(`접근성 · ${scheme === "light" ? "밝게" : "어둡게"}`, () => {
    test.use({ colorScheme: scheme });
    for (const s of scheme === "light" ? [...core, ...others] : core) {
      // 데스크톱에서 빼는 것: 정적 화면, 어둡게 전부(색은 화면 크기와 무관). 모바일은 모두 돈다.
      test(s.name, s.still || scheme === "dark" ? mobileOnly : {}, async ({ page }) => {
        test.slow(); // axe 전체 검사는 CPU를 많이 써서 바쁜 컴퓨터에서 30초를 넘을 수 있다(2026-12-04 부하 시험)
        await s.open(page);
        await waitHydrated(page);
        await expectNoAxeViolations(page, s.scope);
        await expectNoHorizontalOverflow(page);
      });
    }
  });
}
