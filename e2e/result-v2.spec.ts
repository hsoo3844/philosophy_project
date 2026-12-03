import type { Page } from "@playwright/test";
import { scoreTest } from "../src/lib/scoring/score";
import { thinkingStyle } from "../src/lib/scoring/style";
import { answersBy, content, nameOf, quiz, rank, resultUrl, schools } from "./content";
import { expect, test, waitHydrated } from "./fixtures";

/**
 * 회귀 방지:
 * - 결과 화면 위계(#81): 결론 = 가장 닮은 철학자(h1), 생각 스타일 접힘, 비율 줄 전체 버튼
 * - 색 규칙(#85): 파랑은 링크·버튼·근거에만, 비활성 주요 버튼 대비
 * - 숨은 질문(#84): 공개 카드 없는 질문은 배포 빌드에 없음
 * - 의견 보내기 '새 질문 제안'(#83)
 */
const GRADE = /(아주 가까움|가까움|조금 가까움|조금 먼 편|먼 편) · \d+점/;
const answers = answersBy((i, n) => (i * 3 + 2) % n);
const top = rank(answers)[0].id;
const style = thinkingStyle(scoreTest(quiz, schools, answers), quiz, schools);
const schoolName = (id: string) => schools.find((s) => s.id === id)!.name;

async function openResult(page: Page) {
  await page.goto(resultUrl(top, answers, "회귀"));
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await waitHydrated(page);
}

test.describe("결과 화면 위계(#81)", () => {
  test("h1 = 가장 닮은 철학자 이름 · 등급 · 점수, 다시 열어도 같은 결과", async ({ page, browser }) => {
    await openResult(page);
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toHaveCount(1);
    await expect(h1).toContainText(nameOf(top));
    await expect(h1).toHaveText(GRADE);
    await expect(page.getByText("회귀님과 가장 닮은 철학자")).toBeVisible();

    const ctx = await browser.newContext();
    const p2 = await ctx.newPage();
    await p2.goto(page.url());
    await expect(p2.getByRole("heading", { level: 1 })).toHaveText(await h1.innerText());
    await ctx.close();
  });

  test("생각 스타일은 접혀 있고 '이 스타일 자세히'·'왜 이 스타일?'로 펼침", async ({ page }) => {
    await openResult(page);
    const section = page.getByRole("region", { name: schools.find((s) => s.id === style.main)!.persona });
    await expect(section).toContainText(`${schoolName(style.main)} 쪽이 가장 두드러져요`);
    const more = section.getByRole("button", { name: /이 스타일 자세히/ });
    const why = section.getByRole("button", { name: /왜 이 스타일/ });
    const detail = page.locator("#style-detail");
    const whyPanel = page.locator(`[id="${await why.getAttribute("aria-controls")}"]`);
    await expect(detail).toBeHidden();
    await expect(whyPanel).toBeHidden();

    await more.click();
    await expect(more).toHaveAttribute("aria-expanded", "true");
    await expect(detail).toBeVisible();
    await expect(detail).toContainText("이렇게 생각하는 편이에요");
    await more.click();
    await expect(detail).toBeHidden();

    await why.click();
    await expect(why).toHaveAttribute("aria-expanded", "true");
    await expect(whyPanel).toContainText("%p");
  });

  // 결정(외부 감사 2차, 2026-12-03): '이 스타일 자세히'도 ExplainProvider에 묶어 "왜?" 설명들과 한 번에 하나만 펼친다
  // ('설명은 기본 접힘·한 번에 하나' 원칙). Esc로 닫으면 '자세히' 버튼으로 포커스가 돌아온다.
  test("'이 스타일 자세히'와 '왜 이 스타일?'은 한 번에 하나만 펼침", async ({ page }) => {
    await openResult(page);
    const more = page.getByRole("button", { name: /이 스타일 자세히/ });
    const why = page.getByRole("button", { name: /왜 이 스타일/ });
    await more.click();
    await expect(page.locator("#style-detail")).toBeVisible();
    await why.click();
    await expect(why).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#style-detail")).toBeHidden();
    await more.click();
    await expect(why).toHaveAttribute("aria-expanded", "false");
  });

  test("다음 행동: 홈 이동 주요 버튼 하나(/#me=철학자) + 결론 아래 작은 링크, 공유는 보조", async ({ page }) => {
    await openResult(page);
    const cta = page.getByRole("region", { name: "다른 철학자들의 생각도 궁금하다면" });
    const button = cta.getByRole("link", { name: "질문 카드 둘러보기 →" });
    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute("href", `/#me=${top}`);
    await expect(cta).toContainText(nameOf(top));
    // 홈 이동은 첫 화면 안 주요 버튼 하나(12/3 결과 덜어내기로 결론 아래 작은 링크는 정리), '홈으로' 같은 중복 없음
    const homeLinks = page.locator(`main a[href="/#me=${top}"]`);
    await expect(homeLinks).toHaveCount(1);
    expect((await button.boundingBox())!.y).toBeLessThan(page.viewportSize()!.height * 1.6);
    await expect(page.getByRole("link", { name: "홈으로" })).toHaveCount(0);
    // 주요 버튼(채움)은 이것 하나: 공유 버튼은 채움이 아님
    await expect(page.locator("main .btn-primary")).toHaveCount(1);
    for (const name of ["결과 공유", "테스트 공유"]) {
      const bg = await page.getByRole("button", { name }).evaluate((el) => getComputedStyle(el).backgroundColor);
      const accent = await page.evaluate(() => {
        const probe = document.createElement("span");
        probe.style.backgroundColor = "var(--accent)";
        document.body.append(probe);
        const c = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return c;
      });
      expect(bg).not.toBe(accent);
    }
    await button.click();
    await expect(page).toHaveURL(new RegExp(`/#me=${top}$`));
  });

  test("첫 화면은 결론만: 닮은 철학자·스타일·실천 1개·홈 버튼, 나머지 섹션은 제목·한 줄 요약만 보이고 접힘", async ({ page }) => {
    await openResult(page);
    const folds = page.getByRole("button", { name: /^펼치기\s?: / });
    await expect(folds.first()).toBeVisible();
    expect(await folds.count()).toBeGreaterThanOrEqual(4);
    for (const b of await folds.all()) {
      await expect(b).toHaveAttribute("aria-expanded", "false");
      const section = page.locator(`[id="${(await b.getAttribute("aria-controls"))!.replace(/-body$/, "-title")}"]`);
      await expect(section).toBeVisible();
      await expect(page.locator(`[id="${await b.getAttribute("aria-controls")}"]`)).toBeHidden();
    }
    // 펼치면 근거가 나온다(지우지 않고 접기만)
    await page.getByRole("button", { name: /^펼치기\s?: .*얼마나 닮았나/ }).click();
    await expect(page.getByRole("button", { name: "어떻게 골랐나요?" })).toBeVisible();
  });

  test("'계열별 비율' 목록은 없고, '나 vs 닮은 철학자' 막대가 근거를 품음: 1위 = 결론 계열·파란 막대 하나, 줄을 열면 점수 준 내 답, Esc로 그 줄로", async ({ page }) => {
    await openResult(page);
    await expect(page.getByRole("heading", { name: /^계열별 비율/ })).toHaveCount(0);
    await page.getByRole("button", { name: /^펼치기\s?: .*얼마나 닮았나/ }).click();
    const list = page.getByRole("list", { name: new RegExp(`${nameOf(top)}의 생각의 결 비율`) });
    // 줄 = 목록의 직속 항목(펼친 근거 안의 목록은 빼고)
    const rows = list.locator(":scope > li");
    await expect(rows).toHaveCount(schools.length);
    const first = rows.first().getByRole("button");
    await expect(first).toContainText(schoolName(style.main));
    await expect(first).toContainText(/[+−±]\d+%p/);
    await expect(first).toHaveAccessibleName(new RegExp(`${schoolName(style.main)}.*왜 \\d+%인지 점수를 준 내 답 보기`));
    await expect(list.locator(".bg-accent")).toHaveCount(1);
    await expect(rows.first().locator(".bg-accent")).toHaveCount(1);
    expect((await first.boundingBox())!.height).toBeGreaterThanOrEqual(44);

    await first.click();
    await expect(first).toHaveAttribute("aria-expanded", "true");
    const panel = page.locator(`[id="${await first.getAttribute("aria-controls")}"]`);
    await expect(panel).toBeVisible();
    await expect(panel).toContainText(/이 점수를 준 내 답|점수를 준 답이 없어요/);
    // 한 번에 하나: 다른 줄을 열면 앞 줄은 닫힘
    const second = rows.nth(1).getByRole("button");
    await second.click();
    await expect(first).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("Escape");
    await expect(second).toHaveAttribute("aria-expanded", "false");
    await expect(second).toBeFocused();
  });
});

/** 계산된 글자색이 accent 토큰 색인지. */
async function isAccent(page: Page, sel: string) {
  return page.evaluate((sel) => {
    const probe = document.createElement("span");
    probe.style.color = "var(--accent)";
    document.body.append(probe);
    const accent = getComputedStyle(probe).color;
    probe.remove();
    const els = [...document.querySelectorAll<HTMLElement>(sel)];
    if (els.length === 0) throw new Error(`요소 없음: ${sel}`);
    return els.map((el) => getComputedStyle(el).color === accent);
  }, sel);
}

for (const scheme of ["light", "dark"] as const) {
  test.describe(`색 규칙(#85) · ${scheme === "light" ? "밝게" : "어둡게"}`, () => {
    test.use({ colorScheme: scheme });

    test("해시태그 칩·생각의 결 라벨은 파랑이 아님(링크·버튼이 아니라서)", async ({ page }) => {
      const card = content.cards.find((c) => c.status === "approved")!;
      await page.goto(`/q/${card.question}/`);
      await expect(page.locator('ul[aria-label="키워드"] li').first()).toBeVisible();
      expect(await isAccent(page, 'ul[aria-label="키워드"] li')).not.toContain(true);

      // 홈 생각 스타일 팝업의 '생각의 결 · ○○' 라벨
      await page.goto("/");
      await waitHydrated(page);
      await page.getByRole("list", { name: /생각 스타일, 좌우로 넘기기/ }).getByRole("button").first().click();
      const label = page.getByRole("dialog").getByText(/^생각의 결 · /);
      await expect(label).toBeVisible();
      expect(await label.evaluate((el) => el.tagName)).not.toMatch(/^(A|BUTTON)$/);
      expect(await isAccent(page, "dialog[open] p")).not.toContain(true);
    });

    test("비활성 '다음' 버튼 글자 대비 4.5 이상", async ({ page }) => {
      await page.goto("/test/");
      await waitHydrated(page);
      await page.getByLabel("닉네임").fill("대비");
      await page.getByRole("button", { name: "시작하기" }).click();
      const next = page.getByRole("button", { name: "다음" });
      await expect(next).toBeDisabled();
      const ratio = await next.evaluate((el) => {
        const rgb = (c: string) => c.match(/[\d.]+/g)!.slice(0, 4).map(Number);
        const lum = ([r, g, b]: number[]) => {
          const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
          return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
        };
        // 배경이 투명하면 부모로 올라간다
        let node: Element | null = el;
        let bg = getComputedStyle(el).backgroundColor;
        while (node && (bg === "rgba(0, 0, 0, 0)" || bg === "transparent")) {
          node = node.parentElement;
          bg = node ? getComputedStyle(node).backgroundColor : "rgb(255, 255, 255)";
        }
        const s = getComputedStyle(el);
        const opacity = Number(s.opacity);
        const fg = rgb(s.color);
        const b = rgb(bg);
        // opacity가 있으면 글자색을 배경과 섞어 계산
        const mixed = fg.slice(0, 3).map((v, i) => v * opacity + b[i] * (1 - opacity));
        const [l1, l2] = [lum(mixed), lum(b)].sort((x, y) => y - x);
        return (l1 + 0.05) / (l2 + 0.05);
      });
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    });
  });
}

test.describe("숨은 질문(#84)", () => {
  const hidden = content.topics
    .flatMap((t) => t.questions)
    .filter((q) => !content.cards.some((c) => c.question === q.id && c.status === "approved"));

  // 콘텐츠에서 공개 카드가 없는 질문을 찾아 검사한다(하드코딩하지 않음). 모두 공개면 건너뛴다.
  // 숨김 규칙 자체는 단위 테스트(src/lib/content/data.test.ts)가 픽스처로, 빌드 결과는 check:built가 지킨다.
  const q = hidden[0];
  const person = q?.axes.flatMap((a) => a.philosophers)[0];
  test("공개 카드가 없는 질문은 배포 빌드에서 404, 철학자 페이지에도 안 나옴", async ({ page, errors }) => {
    test.skip(!q, "공개 카드가 없는 질문이 지금 없음(모두 승인됨)");
    const res = await page.goto(`/q/${q!.id}/`);
    expect(res?.status()).toBe(404);
    errors.splice(0, errors.length, ...errors.filter((e) => !/Failed to load resource.*404/.test(e)));

    await page.goto(`/philosophers/${person}/`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("main")).not.toContainText(q!.title);
    await expect(page.locator(`a[href^="/q/${q!.id}/"]`)).toHaveCount(0);
  });
});

test.describe("의견 보내기 · 새 질문 제안(#83)", () => {
  test("고르면 안내 문구가 바뀌고, 보낼 때 그 영역이 담김", async ({ page }) => {
    let sent: { body?: string; page?: string } | null = null;
    await page.route("**/api/feedback", async (route) => {
      sent = route.request().postDataJSON();
      await route.fulfill({ status: 201, json: { ok: true } });
    });
    await page.goto("/feedback/");
    await waitHydrated(page);
    const body = page.getByLabel("의견", { exact: true });
    const before = await body.getAttribute("placeholder");
    await page.getByLabel(/어느 화면에 대한 의견/).selectOption({ label: "새 질문 제안" });
    await expect(body).not.toHaveAttribute("placeholder", before!);
    await expect(body).toHaveAccessibleDescription(/^(?!불편한 점, 틀린 내용)/);
    await body.fill("이별한 사람에게 다시 연락해도 될까?");
    await page.getByRole("button", { name: "보내기" }).click();
    await expect(page.getByRole("heading", { name: "의견 고마워요!" })).toBeVisible();
    expect(sent).toMatchObject({ page: "area:idea", body: "이별한 사람에게 다시 연락해도 될까?" });
  });
});
