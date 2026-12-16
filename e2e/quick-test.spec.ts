import quick from "../content/quick-test.json";
import type { Page } from "@playwright/test";
import { expect, expectNoAxeViolations, mobileOnly, test, waitHydrated } from "./fixtures";

const TOTAL = quick.stages.reduce((n, s) => n + s.slots.length, 0);

/** 몸짓 컷 중이면(다음 카드가 숨어 있음) 장면을 눌러 건너뛰고, 카드가 보일 때까지 기다린다. */
async function ready(page: Page) {
  const card = page.locator("[data-card]");
  if (!(await card.isVisible())) await page.locator("[data-walker]").locator("..").click({ position: { x: 12, y: 12 } });
  await expect(card).toBeVisible();
}
/** 답 버튼(12/9부터 글자는 카드마다 다른 행동 문장): 오른쪽 = yes, 왼쪽 = no. */
const side = (page: Page, sw: "yes" | "no") => page.locator(`button[data-side=${sw}]`);
/** 버튼으로 답하기(컷 건너뛰고). */
async function answer(page: Page, sw: "yes" | "no") {
  await ready(page);
  await side(page, sw).click();
}

test.describe("이지선다 테스트(초안, /test/quick/)", () => {
  // 사용자 12/10 "테스트 기본을 이지선다로": /test/ 주 버튼 '시작하기' = 이지선다, 자세한 테스트는 아래 조용한 버튼(#full)
  test("테스트 탭 시작 화면: 주 버튼 '시작하기' → 이지선다, 아래 '자세한 테스트' → 닉네임 화면, 뒤로 → 다시 기본", async ({ page }) => {
    await page.goto("/test/");
    await waitHydrated(page);
    await expect(page.getByRole("heading", { name: "이지선다 테스트" })).toBeVisible();
    await expect(page.getByText(`카드 ${TOTAL}장 · 약 2분`, { exact: true })).toBeVisible();
    const full = page.getByRole("link", { name: /^자세한 테스트\(\d+문항\)/ });
    await expect(full).toHaveAttribute("href", "#full");
    await waitHydrated(page, full);
    await full.click();
    await expect(page).toHaveURL(/\/test\/#full$/);
    await expect(page.getByRole("heading", { name: "자세한 테스트", exact: true })).toBeVisible();
    await expect(page.getByLabel("닉네임")).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("heading", { name: "이지선다 테스트" })).toBeVisible();

    const entry = page.getByRole("main").getByRole("link", { name: "시작하기", exact: true });
    await expect(entry).toHaveAttribute("href", "/test/quick/");
    await entry.click();
    await expect(page).toHaveURL(/\/test\/quick\/$/);
    await expect(page.getByRole("heading", { name: "이지선다 테스트" })).toBeVisible();
    await expect(page.getByRole("button", { name: "출발하기" })).toBeVisible();
  });

  test("시작 → 버튼·끌기·키보드로 끝까지 → 결말·닮은 철학자, axe 0, 375 넘침 0", mobileOnly, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/test/quick/");
    await waitHydrated(page);
    await expect(page.getByRole("heading", { name: "이지선다 테스트" })).toBeVisible();
    await expectNoAxeViolations(page);
    await page.getByRole("button", { name: "출발하기" }).click();
    await expect(page.getByText(`1 / ${TOTAL}`)).toBeVisible();
    await expectNoAxeViolations(page);

    // 끌기 1번(오른쪽): 다음 카드로
    const card = page.locator("[data-card]");
    const first = await card.getAttribute("data-card");
    const b = (await card.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2 + 160, b.y + b.height / 2 + 4, { steps: 10 });
    await page.mouse.up();
    await expect(page.getByText(`2 / ${TOTAL}`)).toBeVisible();
    expect(await card.getAttribute("data-card")).not.toBe(first);

    // 키보드 ← 1번
    await ready(page);
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByText(`3 / ${TOTAL}`)).toBeVisible();

    // 나머지는 버튼으로
    for (let i = 3; i <= TOTAL; i++) {
      await answer(page, i % 2 ? "yes" : "no");
      if (i < TOTAL) await expect(page.getByText(`${i + 1} / ${TOTAL}`)).toBeVisible();
    }
    const title = page.locator("#quick-ending-title");
    await expect(title).toBeVisible();
    await expect(title).toContainText("당신의 인생");
    const shown = (await title.textContent())!.replace("당신의 인생", "").trim();
    expect(quick.endings.map((e) => e.title)).toContain(shown);
    await expect(page.getByRole("heading", { name: "닮은 철학자", exact: true })).toBeVisible();
    await expect(page.getByText(/닿는 비율 약/)).toBeVisible();
    await expect(page.getByRole("link", { name: "자세한 테스트", exact: true })).toHaveAttribute("href", "/test/#full");
    await expectNoAxeViolations(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });

  test("엔딩 바로가기(개발용): 목록에서 결말 몇 개가 실제 결과 화면으로 열리고, 주소(#ending=)로도 열림", mobileOnly, async ({ page }) => {
    await page.goto("/test/quick/");
    await waitHydrated(page);
    await page.getByRole("button", { name: /엔딩 바로가기/ }).click();
    for (const id of ["h-rainbow", "deep-stoic", "lean-taoist-buddhist", "mix-community"]) {
      const ending = quick.endings.find((e) => e.id === id)!;
      await page.locator(`a[href="#ending=${id}"]`).click();
      await expect(page.locator("#quick-ending-title")).toContainText(ending.title);
      await expect(page.getByRole("heading", { name: "닮은 철학자", exact: true })).toBeVisible();
      await page.getByRole("button", { name: /결말 목록으로/ }).click();
      await expect(page.locator(`a[href="#ending=${id}"]`)).toBeVisible();
    }
    await page.goto("/test/quick/#ending=h-all-no");
    await page.reload();
    await waitHydrated(page);
    await expect(page.locator("#quick-ending-title")).toContainText(quick.endings.find((e) => e.id === "h-all-no")!.title);
    await expect(page.getByText("드문 결말")).toBeVisible();
  });

  test("닉네임 · 이전 카드 두 번 · 캐릭터 바뀜: 상태가 그대로 돌아오고 결말에 닉네임, axe 0, 375 넘침 0", mobileOnly, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/test/quick/");
    await waitHydrated(page);
    await page.getByLabel(/닉네임/).fill("민지");
    await page.getByRole("button", { name: "출발하기" }).click();
    const back = page.getByRole("button", { name: "이전 카드로 돌아가기" });
    const home = page.getByRole("button", { name: "처음 화면(테스트 준비)으로 돌아가기" });
    await expect(home).toBeVisible();
    await expect(page.locator("[data-nickname]")).toHaveText("민지의 인생");

    const story = page.locator("[data-story]");
    const walker = page.locator("[data-walker]");
    const snap = async () => ({
      card: await page.locator("[data-card]").getAttribute("data-card"),
      story: await story.textContent(),
      walker: await walker.getAttribute("data-walker"),
      sign: await page.getByText(new RegExp(`\\d+ / ${TOTAL}`)).textContent(),
    });
    // 3장 넘긴 뒤(4번째 카드 = 학교 단계로 바뀐 뒤) 두 번 뒤로 → 2번째 카드 상태와 같아야
    await answer(page, "yes");
    await expect(page.getByText(`2 / ${TOTAL}`)).toBeVisible();
    await ready(page);
    const at2 = await snap();
    await answer(page, "no");
    await expect(page.getByText(`3 / ${TOTAL}`)).toBeVisible();
    await answer(page, "yes");
    await expect(page.getByText(`4 / ${TOTAL}`)).toBeVisible();
    expect(await walker.getAttribute("data-walker")).not.toBe(at2.walker); // 아이 → 학생
    await back.click();
    await expect(page.getByText(`3 / ${TOTAL}`)).toBeVisible();
    await page.keyboard.press("Backspace");
    await expect(page.getByText(`2 / ${TOTAL}`)).toBeVisible();
    await ready(page);
    expect(await snap()).toEqual(at2);
    await page.keyboard.press("ArrowUp");
    await expect(page.getByText(`1 / ${TOTAL}`)).toBeVisible();
    await expect(home).toBeVisible();
    await expectNoAxeViolations(page);

    // 끝까지: 모습이 바뀐 적이 있어야 하고, 결말 제목·본문에 닉네임
    const seen = new Set<string>();
    for (let i = 1; i <= TOTAL; i++) {
      seen.add((await walker.getAttribute("data-walker"))!);
      await answer(page, i % 3 ? "no" : "yes");
      if (i < TOTAL) await expect(page.getByText(`${i + 1} / ${TOTAL}`)).toBeVisible();
    }
    expect(seen.size).toBeGreaterThan(1);
    await expect(page.locator("#quick-ending-title")).toContainText("민지의 인생");
    await expect(page.locator("section[aria-labelledby=quick-ending-title]")).not.toContainText("당신은");
    // 결말에선 길 장면 대신 '살아온 삶' 그림(12/11, quick-portrait.spec.ts), 대체 글에 닉네임
    await expect(page.locator("[data-walker]")).toHaveCount(0); // 결말엔 길 장면을 그리지 않음
    await expect(page.locator("[data-portrait] svg[role=img]")).toHaveAttribute("aria-label", /여든 살 민지, /);
    await expectNoAxeViolations(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    // 닉네임은 이 브라우저에만(새 탭으로 다시 열면 채워져 있음, 결과는 그 탭에만이라 새 탭은 시작 화면)
    const tab = await page.context().newPage();
    await tab.goto("/test/quick/");
    await waitHydrated(tab);
    await expect(tab.getByLabel(/닉네임/)).toHaveValue("민지");
    await expect(tab.getByRole("button", { name: "출발하기" })).toBeVisible();
  });

  // 사용자 12/10 "결과 페이지에서 철학자 관련 버튼 누르고 뒤로 가면 테스트 처음 화면으로 돌아감 → 결과 화면 유지"
  // 12/16 점검 문서 A3: 결말의 철학자·카드 링크는 결과 화면과 같은 팝업(화면 이동 없음). 팝업 안 링크로 옮겨 갔다 와도 결말 그대로
  test("결과 → 철학자 팝업 → 뒤로: 같은 결과(제목·철학자·캐릭터·스크롤), '처음부터 다시 걷기' 뒤엔 시작 화면", mobileOnly, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/test/quick/");
    await waitHydrated(page);
    await page.getByRole("button", { name: "출발하기" }).click();
    for (let i = 1; i <= TOTAL; i++) await answer(page, i % 2 ? "yes" : "no");
    const title = page.locator("#quick-ending-title");
    await expect(title).toBeVisible();
    const result = page.locator("section[aria-labelledby=quick-ending-title]");
    const before = { title: await title.textContent(), text: await result.textContent(), portrait: await page.locator("[data-portrait]").getAttribute("data-portrait") }; // 결말엔 길 장면 대신 '살아온 삶' 그림
    const person = result.locator('a[href^="/philosophers/"]').first();
    await person.scrollIntoViewIfNeeded();
    const y = await page.evaluate(() => Math.round(window.scrollY));
    expect(y).toBeGreaterThan(0);
    await person.click();
    const dlg = page.locator("dialog[open]");
    await expect(dlg).toBeVisible();
    await expect(page).toHaveURL(/\/philosophers\/[a-z-]+\/$/);
    // 팝업 안 링크로 다른 페이지에 갔다가 뒤로 → 팝업이 다시 열리고, 또 뒤로 → 결말
    await dlg.locator('a[href^="/q/"]').first().click();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(page).toHaveURL(/\/q\//);
    await page.goBack();
    await expect(dlg).toBeVisible();
    await expect(page).toHaveURL(/\/philosophers\/[a-z-]+\/$/);
    await page.goBack();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(page).toHaveURL(/\/test\/quick\/$/);
    await expect(title).toHaveText(before.title!);
    await expect(result).toHaveText(before.text!);
    await expect(page.locator("[data-portrait]")).toHaveAttribute("data-portrait", before.portrait!);
    await expect(page.getByRole("button", { name: "출발하기" })).toHaveCount(0);
    // 떠날 때 눌렀던 철학자 링크가 다시 화면 안(맨 위로 돌아가지 않음). 정확한 px는 클릭 때 Playwright가 더 스크롤할 수 있어 보지 않는다
    await expect(person).toBeInViewport();
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    // 카드(질문) 팝업: 팝업 안 링크로 갔다 와도 같음
    await result.locator('a[href^="/q/"]').first().click();
    await expect(dlg).toBeVisible();
    await expect(page).toHaveURL(/\/q\/[a-z0-9-]+\/#/);
    await dlg.locator('a[href^="/philosophers/"]').first().click();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(page).toHaveURL(/\/philosophers\//);
    await page.goBack();
    await expect(dlg).toBeVisible();
    await page.goBack();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(page).toHaveURL(/\/test\/quick\/$/);
    await expect(title).toHaveText(before.title!);
    await expect(result).toHaveText(before.text!);
    // 처음부터 다시 걷기 → 시작 화면, 새로 고쳐도 시작 화면
    await page.getByRole("button", { name: "다시 하기" }).click();
    await expect(page.getByRole("button", { name: "출발하기" })).toBeVisible();
    await page.reload();
    await waitHydrated(page);
    await expect(page.getByRole("button", { name: "출발하기" })).toBeVisible();
    await expect(title).toHaveCount(0);
  });

  // 사용자 12/16 "테스트 완료 후 홈 -> 다시 테스트 누르면 이전 결과가 유지됨": 새 진입은 늘 준비 화면, 뒤로 돌아온 결말 항목만 되살림
  test("완주 → 홈 → 테스트 진입(홈 버튼·탭 '시작하기'·주소 입력)은 준비 화면, 뒤로 돌아가면 같은 결말", mobileOnly, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/test/quick/");
    await waitHydrated(page);
    await page.getByRole("button", { name: "출발하기" }).click();
    for (let i = 1; i <= TOTAL; i++) await answer(page, i % 3 ? "yes" : "no");
    const title = page.locator("#quick-ending-title");
    await expect(title).toBeVisible();
    const ended = await title.textContent();
    const fresh = async () => {
      await expect(page).toHaveURL(/\/test\/quick\/$/);
      await waitHydrated(page);
      await expect(page.getByRole("button", { name: "출발하기" })).toBeVisible();
      await expect(title).toHaveCount(0);
    };
    const tabs = page.getByRole("navigation", { name: "주요 메뉴" });
    // ① 아래 탭 '질문'(홈) → 홈 아래쪽 '테스트 시작'
    await tabs.getByRole("link", { name: "질문" }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.locator('#main a[href="/test/quick/"], main a[href="/test/quick/"]').getByText("테스트 시작").last().click();
    await fresh();
    // ② 뒤로 두 번 → 결말을 봤던 항목: 같은 결말
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/test\/quick\/$/);
    await expect(title).toHaveText(ended!);
    await expect(page.getByRole("button", { name: "출발하기" })).toHaveCount(0);
    // ③ 아래 탭 '테스트' → '시작하기'
    await tabs.getByRole("link", { name: "테스트" }).click();
    await expect(page).toHaveURL(/\/test\/$/);
    await page.getByRole("link", { name: "시작하기" }).click();
    await fresh();
    // ④ 주소 직접 입력
    await page.goto("/");
    await waitHydrated(page);
    await page.goto("/test/quick/");
    await fresh();
  });

  test("넘기면 그 답의 장면 컷을 보여 준 뒤 걷고, 화면을 누르면 건너뛴다(모션 켬)", mobileOnly, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/test/quick/");
    await waitHydrated(page);
    await page.getByRole("button", { name: "출발하기" }).click();
    const walker = page.locator("[data-walker]");
    const card = page.locator("[data-card]");
    await expect(walker).toHaveAttribute("data-pose", "");
    await side(page, "yes").click();
    await expect(walker).toHaveAttribute("data-pose", quick.stages[0].slots[0][0].yes.pose);
    await expect(card).toBeHidden();
    // 컷이 끝나도 걷는 동안엔 카드를 띄우지 않고, 걷기가 끝난 뒤 카드(사용자 12/10).
    // 부하에 흔들리지 않게 페이지 안에서 '걷기 시작 → 카드 보임' 간격을 잰다(걷기 1.9 → 3.3초, 옆모습은 2.1초에 내려감)
    await expect(walker).toHaveAttribute("data-pose", "", { timeout: 5000 });
    await expect(card).toBeVisible();
    const watch = (tapWhileWalking: boolean) =>
      page.evaluate(
        (tap) =>
          new Promise<{ gap: number; walking: boolean }>((res) => {
            const w = document.querySelector("[data-walker]")!;
            (document.querySelector("button[data-side=yes]") as HTMLElement).click();
            let started = 0;
            const tick = () => {
              const c = document.querySelector("[data-card]");
              const hidden = !c || c.classList.contains("invisible");
              if (!started && w.classList.contains("quick-walking") && hidden && !w.getAttribute("data-pose")) {
                started = performance.now();
                if (tap)
                  w.parentElement!.dispatchEvent(
                    new PointerEvent("pointerdown", { bubbles: true, pointerId: 1, pointerType: "touch", isPrimary: true }),
                  );
              }
              if (started && !hidden)
                return res({ gap: performance.now() - started, walking: w.classList.contains("quick-walking") });
              requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
          }),
        tapWhileWalking,
      );
    const walked = await watch(false);
    expect(walked.gap).toBeGreaterThan(1000); // 컷 끝(2.1초) → 걷기 끝(3.3초)
    await expect(page.getByText(`3 / ${TOTAL}`)).toBeVisible();
    // 걷는 도중 누르면 걸음 끝 자리(걷기 멈춤)로 가고 바로 카드
    const tapped = await watch(true);
    expect(tapped.gap).toBeLessThan(400);
    expect(tapped.walking).toBe(false);
    await expect(page.getByText(`4 / ${TOTAL}`)).toBeVisible();
    for (const n of [3, 2]) {
      await page.getByRole("button", { name: "이전 카드로 돌아가기" }).click();
      await expect(page.getByText(`${n} / ${TOTAL}`)).toBeVisible();
    }
    // 다음 답: 컷 도중 장면을 누르면 바로 다음 카드(답은 더해지지 않음)
    await side(page, "no").click();
    await expect(walker).not.toHaveAttribute("data-pose", "");
    await walker.locator("..").click({ position: { x: 12, y: 12 } });
    await expect(walker).toHaveAttribute("data-pose", "", { timeout: 300 });
    await expect(card).toBeVisible();
    await expect(page.getByText(`3 / ${TOTAL}`)).toBeVisible();
    // 컷·걷기 동안 답 버튼(다음 카드의 행동 문장)은 자리만 두고 안 보이고·못 누르고·포커스 안 됨(사용자 12/11 "미리 스포되는 느낌")
    const answers = page.locator(".quick-answers");
    await expect(answers).not.toHaveAttribute("data-hidden");
    await expect.poll(() => answers.evaluate((e) => getComputedStyle(e).opacity)).toBe("1");
    const h0 = (await answers.boundingBox())!.height;
    await side(page, "yes").focus();
    await side(page, "yes").click();
    await expect(answers).toHaveAttribute("data-hidden", "");
    expect(await answers.evaluate((e) => getComputedStyle(e).opacity)).toBe("0");
    expect((await answers.boundingBox())!.height).toBe(h0);
    expect(await page.evaluate(() => !!document.activeElement?.closest(".quick-answers"))).toBe(false);
    await expect(answers.getByRole("button")).toHaveCount(0); // inert: 낭독·접근성 트리에서 빠짐
    await side(page, "yes").click({ force: true, timeout: 1000 }).catch(() => {});
    await expect(page.getByText(`4 / ${TOTAL}`)).toBeVisible();
    // 키(→)로는 건너뛰기만(보지 못한 카드에 답하지 않음), 카드와 함께 버튼이 보임
    await page.keyboard.press("ArrowRight");
    await expect(walker).toHaveAttribute("data-pose", "", { timeout: 300 });
    await expect(card).toBeVisible();
    await expect(answers).not.toHaveAttribute("data-hidden");
    await expect.poll(() => answers.evaluate((e) => getComputedStyle(e).opacity)).toBe("1");
    await expect(page.getByText(`4 / ${TOTAL}`)).toBeVisible();
  });

  test("이야기 줄: 연한 띠에 본문색 글자, 답 뒤엔 컷·걷기 동안 보이다 카드가 나올 때 사라지고, 첫 카드·이전 카드는 1초 뒤(사용자 12/10)", mobileOnly, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/test/quick/");
    await waitHydrated(page);
    const story = page.locator("[data-story]");
    const opacity = () => story.evaluate((e) => Number(getComputedStyle(e).opacity));
    // 첫 카드(컷 없이 바로 뜸): 약 1초 보였다가 페이드. 부하에 흔들리지 않게 페이지 안에서 '카드 보임 → 사라짐' 간격을 잰다
    const first = await page.evaluate(
      () =>
        new Promise<number>((res) => {
          (Array.from(document.querySelectorAll("button")).find((b) => b.textContent?.includes("출발하기")) as HTMLElement).click();
          let card = 0;
          const tick = () => {
            if (!card && document.querySelector("[data-card]")) card = performance.now();
            if (card && document.querySelector("[data-story][data-gone]")) return res(performance.now() - card);
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }),
    );
    expect(first).toBeGreaterThan(800);
    await expect.poll(opacity, { timeout: 2000 }).toBe(0);
    // 띠는 종이와 비슷한 톤(선 색), 글자는 본문색
    const colors = await page.locator("[data-story-text]").evaluate((e) => {
      const v = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
      const probe = document.createElement("i");
      document.body.append(probe);
      const rgb = (c: string) => ((probe.style.color = c), getComputedStyle(probe).color);
      const out = { bg: getComputedStyle(e).backgroundColor, fg: getComputedStyle(e).color, line: rgb(v("--line")), ink: rgb(v("--ink")) };
      probe.remove();
      return out;
    });
    expect(colors.bg).toBe(colors.line);
    expect(colors.fg).toBe(colors.ink);
    // 다음 답: 컷이 시작되면 새 이야기가 보이고, 컷·걷기 동안 남아 있다가 카드가 나타나기 시작할 때 사라짐
    const tp = page.evaluate(
      () =>
        new Promise<{ card: number; gone: number; early: boolean }>((res) => {
          const t0 = performance.now();
          (document.querySelector("button[data-side=yes]") as HTMLElement).click();
          let card = 0;
          let hid = false; // 넘기는 0.25초 동안은 옛 카드가 날아가며 보임 → 한 번 숨은 뒤 다시 보일 때가 새 카드
          let early = false;
          const tick = () => {
            const c = document.querySelector("[data-card]");
            if (c?.classList.contains("invisible")) hid = true;
            if (!card && hid && c && !c.classList.contains("invisible")) card = performance.now() - t0;
            if (hid && !card && document.querySelector("[data-story][data-gone]")) early = true;
            if (card && document.querySelector("[data-story][data-gone]")) return res({ card, gone: performance.now() - t0, early });
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }),
    );
    await expect(story).toContainText(quick.stages[0].slots[0][0].yes.story.slice(0, 6));
    // 답 뒤 이야기는 카드가 들어올 자리(카드 위끝)에서, 시선이 위로 가지 않게(사용자 12/11)
    await expect(story).toHaveAttribute("data-mid", "");
    const t = await tp;
    expect(t.early).toBe(false);
    expect(t.card).toBeGreaterThan(3000); // 컷 2.1초 + 걷기 1.4초 동안 이야기가 보임
    expect(t.gone - t.card).toBeLessThan(300);
    // 카드는 멀리서 작게 → 커지며 들어오므로(0.4초) 이야기 자리를 먼저 재고, 카드는 움직임이 끝난 뒤 잰다
    const sb = await story.boundingBox();
    await page.waitForFunction(() =>
      document
        .querySelector("[data-card]")!
        .getAnimations()
        .every((a) => (a as CSSAnimation).animationName !== "quick-card-in" || a.playState === "finished"),
    );
    const cb = await page.locator("[data-card]").boundingBox();
    expect(Math.abs(sb!.y + sb!.height / 2 - (cb!.y + cb!.height / 2))).toBeLessThan(2); // 카드 자리 세로 가운데(12/11)
    // 이전 카드: 그 앞 이야기로 돌아가 다시 보였다가 1초 뒤 사라짐
    await page.getByRole("button", { name: "이전 카드로 돌아가기" }).click();
    await expect(page.getByText(`1 / ${TOTAL}`)).toBeVisible();
    await expect(story).toContainText("아직 아무것도 없어요.");
    await expect(story).not.toHaveAttribute("data-mid");
    await expect(story).toHaveAttribute("data-gone", "", { timeout: 2000 });
  });

  test("마지막 답 뒤: 컷·걷기가 끝날 때까지 결말이 없고, 끝나면 맨 위부터 결말(사용자 12/11)", mobileOnly, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/test/quick/");
    await waitHydrated(page);
    await page.getByRole("button", { name: "출발하기" }).click();
    for (let i = 0; i < TOTAL - 1; i++) await answer(page, i % 2 ? "yes" : "no");
    await ready(page);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.evaluate(() => window.scrollTo(0, 200));
    const t = await page.evaluate(
      () =>
        new Promise<{ early: boolean; at: number }>((res) => {
          const t0 = performance.now();
          let early = false;
          (document.querySelector("button[data-side=yes]") as HTMLElement).click();
          const tick = () => {
            const end = document.getElementById("quick-ending-title");
            const walking = document.querySelector("[data-walker]")?.closest(".quick-drag-area");
            if (end && walking) early = true;
            if (end) return res({ early, at: performance.now() - t0 });
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }),
    );
    expect(t.early).toBe(false);
    expect(t.at).toBeGreaterThan(3000); // 컷 2.1초 + 걷기 1.4초
    await expect(page.locator("#quick-ending-title")).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page.locator("[data-story]")).toHaveCount(0);
  });

  test("마지막 답 뒤 컷 중 누르면 바로 결말", mobileOnly, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/test/quick/");
    await waitHydrated(page);
    await page.getByRole("button", { name: "출발하기" }).click();
    for (let i = 0; i < TOTAL - 1; i++) await answer(page, "yes");
    await ready(page);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await side(page, "no").click();
    await expect(page.locator("[data-walker]")).not.toHaveAttribute("data-pose", "");
    await expect(page.locator("#quick-ending-title")).toHaveCount(0);
    await page.locator("[data-walker]").locator("..").click({ position: { x: 12, y: 12 } });
    await expect(page.locator("#quick-ending-title")).toBeVisible({ timeout: 500 });
  });

  test("1번 카드에서 뒤로(버튼·브라우저) → 준비 화면, 그 밖엔 이전 카드. 플레이 중엔 아래 탭 숨김, 667에서 버튼이 화면 안", mobileOnly, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/test/quick/");
    await waitHydrated(page);
    const tabs = page.locator("[data-site-tabs]");
    await expect(tabs).toBeVisible();
    await page.getByRole("button", { name: "출발하기" }).click();
    await expect(page.getByText(`1 / ${TOTAL}`)).toBeVisible();
    await expect(tabs).toBeHidden();
    // 양쪽 행동 버튼 · 뒤로가 모두 화면(667) 안: 스크롤 끝까지 내려도 아래 가장자리 위. 버튼 이름 = 행동 문장, 글자가 버튼 밖으로 넘치지 않음
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const first = quick.stages[0].slots[0][0];
    await expect(side(page, "yes")).toHaveAccessibleName(first.yes.action.replace(" / ", " "));
    await expect(side(page, "no")).toHaveAccessibleName(first.no.action.replace(" / ", " "));
    for (const b of [side(page, "yes"), side(page, "no"), page.getByRole("button", { name: "처음 화면(테스트 준비)으로 돌아가기" })]) {
      const box = (await b.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.y + box.height).toBeLessThanOrEqual(667);
      expect(await b.evaluate((el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true);
    }
    await page.getByRole("button", { name: "처음 화면(테스트 준비)으로 돌아가기" }).click();
    await expect(page.getByRole("button", { name: "출발하기" })).toBeVisible();
    await expect(tabs).toBeVisible();

    // 브라우저 뒤로: 3번 카드 → 2번 → 1번 → 준비 화면
    await page.getByRole("button", { name: "출발하기" }).click();
    await answer(page, "yes");
    await answer(page, "no");
    await expect(page.getByText(`3 / ${TOTAL}`)).toBeVisible();
    await page.goBack();
    await expect(page.getByText(`2 / ${TOTAL}`)).toBeVisible();
    await page.goBack();
    await expect(page.getByText(`1 / ${TOTAL}`)).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("button", { name: "출발하기" })).toBeVisible();
    expect(new URL(page.url()).pathname).toBe("/test/quick/");
  });

  // 사용자 12/10 모바일 "끌어서 넘기면 화면이 올라갔다 내려갔다 함 → 터치 영역 넓히고 화면 드래그 막기"
  for (const [w, h] of [
    [375, 667],
    [412, 915],
  ] as const) {
    test(`손가락 끌기(${w}×${h}): 장면 칸 어디서든 카드만 가로로, 페이지 스크롤·위치 변화 0, 비스듬·세로 끌기도 스크롤 0`, mobileOnly, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto("/test/quick/");
      await waitHydrated(page);
      await page.getByRole("button", { name: "출발하기" }).click();
      await expect(page.getByText(`1 / ${TOTAL}`)).toBeVisible();
      const cdp = await page.context().newCDPSession(page);
      const touch = (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0) =>
        cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
      const pos = () =>
        page.evaluate(() => ({
          y: window.scrollY,
          top: document.querySelector("[data-drag-area]")!.getBoundingClientRect().top,
          card: document.querySelector("[data-card]")!.getBoundingClientRect().left,
        }));
      const area = (await page.locator("[data-drag-area]").boundingBox())!;
      const card = page.locator("[data-card]");
      await expect(card).toBeVisible();
      const before = await pos();

      // 1) 카드 밖(장면 칸 아래쪽, 캐릭터 근처)에서 시작해 위아래로 흔들며 가로 40px: 카드만 가로로 움직이고 페이지는 그대로, 놓으면 제자리
      const sx = area.x + area.width / 2;
      const sy = area.y + area.height - 60;
      await touch("touchStart", sx, sy);
      for (let i = 1; i <= 8; i++) {
        await touch("touchMove", sx + i * 5, sy + (i % 2 ? -30 : 30));
        const p = await pos();
        expect(p.y).toBe(before.y);
        expect(p.top).toBe(before.top);
      }
      expect((await pos()).card).toBeGreaterThan(before.card + 20);
      await touch("touchEnd");
      await expect(page.getByText(`1 / ${TOTAL}`)).toBeVisible();
      await expect.poll(async () => Math.round((await pos()).card)).toBe(Math.round(before.card));

      // 2) 세로 끌기: 카드도 페이지도 움직이지 않음
      await touch("touchStart", sx, area.y + 80);
      for (let i = 1; i <= 8; i++) await touch("touchMove", sx + 2, area.y + 80 + i * 25);
      const mid = await pos();
      expect(mid.y).toBe(before.y);
      expect(mid.top).toBe(before.top);
      await touch("touchEnd");
      await expect(page.getByText(`1 / ${TOTAL}`)).toBeVisible();

      // 3) 임계값 넘게 오른쪽으로(비스듬히): 다음 카드, 그동안 페이지 그대로
      await touch("touchStart", sx - 60, area.y + area.height / 2);
      for (let i = 1; i <= 10; i++) {
        await touch("touchMove", sx - 60 + i * 18, area.y + area.height / 2 + i * 4);
        expect((await pos()).y).toBe(before.y);
      }
      await touch("touchEnd");
      await expect(page.getByText(`2 / ${TOTAL}`)).toBeVisible();
      expect((await pos()).y).toBe(before.y);
    });
  }
});
