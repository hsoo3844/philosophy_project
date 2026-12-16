import { content, philosophers, schools } from "./content";
import { expect, test, mobileOnly } from "./fixtures";

/**
 * 12/3 이후 바뀐 화면 중 E2E가 비어 있던 곳:
 * - 생각의 결(계열 이름 → 성향 이름, 학파는 '뿌리'), 결 색 7가지(data-school)
 * - 모든 철학자 페이지(새 철학자 포함)가 열리고 결·뿌리가 맞게 나옴
 * - 질문 합침 옛 주소 /q/relation-compare/ → /q/relation-gaze/(카드 딥링크는 새 카드 id로)
 */

/** 화면에 '○○ 계열'·학파명을 라벨로 쓰지 않는다(CLAUDE.md 코드 규칙). 설명 문장(profileNote 등)은 예외. */
const OLD_LABEL = /(스토아|에피쿠로스|실존|염세|도가|불교|공동체) 계열/;

test.describe("생각의 결", mobileOnly, () => {
  test(`철학자 목록: 사람이 있는 결마다 이름·뿌리, 결 색은 서로 다르고 파랑(accent)이 아님`, async ({ page }) => {
    await page.goto("/philosophers/");
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1, name: "철학자" })).toBeVisible();
    await expect(main).toContainText("학파 구분은 아닙니다");
    await expect(main).not.toContainText(OLD_LABEL);

    // 명단을 줄여(12/9) 사람이 없는 결은 목록에서 빠진다
    await expect(main.locator("section[data-school]")).toHaveCount(schools.filter((s) => s.philosophers.length > 0).length);
    for (const s of schools.filter((x) => x.philosophers.length > 0)) {
      const section = main.locator(`section[data-school="${s.id}"]`);
      await expect(section.getByRole("heading", { level: 2 })).toContainText(s.persona);
      await expect(section).toContainText(`뿌리: ${s.roots}`);
      await expect(section.getByRole("link")).toHaveCount(s.philosophers.length);
    }

    const colors = await page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.color = "var(--accent)";
      document.body.append(probe);
      const accent = getComputedStyle(probe).color;
      probe.remove();
      const byId = Object.fromEntries(
        [...document.querySelectorAll<HTMLElement>("section[data-school] h2 .text-sc")].map((el) => [
          el.closest<HTMLElement>("section")!.dataset.school!,
          getComputedStyle(el).color,
        ]),
      );
      return { accent, byId };
    });
    const values = Object.values(colors.byId);
    const listed = schools.filter((s) => s.philosophers.length > 0).length;
    expect(values).toHaveLength(listed);
    expect(new Set(values).size, "목록에 보이는 결 색이 모두 다름").toBe(listed);
    expect(values).not.toContain(colors.accent);
  });

});

// 철학자마다 테스트 하나(병렬로 돈다). 새 철학자가 늘면 자동으로 따라 늘어난다.
test.describe("철학자 페이지(모두): 이름·머리에 결 라벨 없음·결 설명 줄(뿌리)", mobileOnly, () => {
  for (const p of philosophers) {
    test(p.id, async ({ page }) => {
      const school = schools.find((s) => s.id === p.school)!;
      const res = await page.goto(`/philosophers/${p.id}/`);
      expect(res?.status()).toBe(200);
      const main = page.getByRole("main");
      await expect(main.getByRole("heading", { level: 1 })).toContainText(p.name);
      // 머리의 '● 생각의 결 · ○○' 라벨은 뺐다(사용자 12/9). 결 이름은 성향 설명 줄에 남는다
      await expect(main.locator("header").getByText(/생각의 결/)).toHaveCount(0);
      // 라벨 줄('생각의 결: …')에만 옛 '○○ 계열'이 없어야 한다(profileNote 같은 설명 문장은 학파명을 그대로 쓸 수 있음)
      const labelLine = main.locator("p").filter({ hasText: /^생각의 결 ‘/ });
      await expect(labelLine).toContainText(school.persona);
      await expect(labelLine).toContainText(`뿌리: ${school.roots}`);
      await expect(labelLine).not.toContainText(OLD_LABEL);
    });
  }
});

test.describe("질문 합침", mobileOnly, () => {
  const gaze = content.topics.flatMap((t) => t.questions).find((q) => q.id === "relation-gaze");

  test("옛 주소 /q/relation-compare/ → /q/relation-gaze/로 옮겨짐, 카드 딥링크는 새 카드 id로", async ({ page }) => {
    expect(gaze, "relation-gaze 질문").toBeDefined();
    await page.goto("/q/relation-compare/#relation-compare-nietzsche");
    await expect(page).toHaveURL(/\/q\/relation-gaze\/#relation-gaze-nietzsche$/);
    await expect(page.locator("#relation-gaze-nietzsche")).toBeVisible();
    await page.goto("/q/relation-compare/");
    await expect(page).toHaveURL("/q/relation-gaze/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(gaze!.title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/q\/relation-gaze\/$/);
  });
});
