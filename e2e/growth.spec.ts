import { josaOnly } from "../src/lib/ko/josa";
import { farthestPerson } from "../src/lib/scoring/people";
import { answersBy, candidates, content, nameOf, rank, resultUrl } from "./content";
import { expect, expectNoAxeViolations, test, waitHydrated } from "./fixtures";

/**
 * 성장 콘텐츠(사용자 승인 2026-12-03): '오늘 이렇게'·'지금 묻는 질문'·'건네는 한마디'·'이 사람도 흔들렸다'.
 * build:e2e는 content/_examples/(예시, 배포에는 안 들어감)를 함께 넣는다. 기댓값은 콘텐츠에서 바로 읽는다.
 */
const approved = <T extends { status: string }>(xs: T[]) => xs.filter((x) => x.status === "approved");
const drafts = <T extends { status: string }>(xs: T[]) => xs.filter((x) => x.status !== "approved");

// 승인된 실천과 질문이 있는 철학자, 그리고 그 사람이 1위일 때 가장 먼 사람에게 승인된 한마디가 있는 답
const withGrowth = content.practices.find((p) => approved(p.items).length > 0)?.thinker;
function findAnswers() {
  if (!withGrowth) return null;
  let seed = 11;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let k = 0; k < 40000; k++) {
    const answers = answersBy((_, n) => Math.floor(rnd() * n));
    const r = rank(answers);
    if (r[0].id !== withGrowth) continue;
    const far = farthestPerson(r, candidates).id;
    const word = content.asks.find((a) => a.thinker === far)?.toOpposite;
    if (word?.status === "approved") return { answers, far, word };
  }
  return null;
}
const hit = findAnswers();

test.describe("결과 화면: 오늘 이렇게 · 지금 묻는 질문 · 건네는 한마디(2열 링크 카드)", () => {
  test.skip(!hit, "승인된 성장 콘텐츠가 있는 결과를 찾지 못함");

  // 12/3 4묶음(사용자 요청 '펼치는 액션이 너무 많다'): 실천·질문은 펼침 없는 링크 카드. 자세한 근거(왜·출처·놓친 것)는 철학자 페이지·카드에.
  test("승인 항목만 카드로(실천 최대 2·질문 최대 2), 인용 수준·출처는 카드에 늘 보임, 질문 카드는 공개 카드일 때만 카드로 링크", async ({ page }) => {
    const { answers, far, word } = hit!;
    await page.goto(resultUrl(withGrowth!, answers, "성장"));
    await waitHydrated(page);
    const name = nameOf(withGrowth!);
    const items = approved(content.practices.find((p) => p.thinker === withGrowth)!.items).slice(0, 2);
    const region = page.getByRole("region", { name: new RegExp(`^${name}(이|가) 당신에게$`) });

    // 카드마다 붙던 라벨은 묶음 제목(h3) 하나로(12/7): 목록 이름이 그 제목, 카드 안에는 라벨 없음
    const practiceList = region.getByRole("list", { name: `${name}${josaOnly(name, "이라면")} 오늘 이렇게` });
    await expect(region.getByRole("heading", { level: 3, name: `${name}${josaOnly(name, "이라면")} 오늘 이렇게` })).toBeVisible();
    const practiceTiles = practiceList.getByRole("link");
    await expect(practiceTiles).toHaveCount(items.length);
    for (const it of items) await expect(region).toContainText(it.title);
    for (const t of await practiceTiles.all()) {
      await expect(t).toHaveAttribute("href", `/philosophers/${withGrowth}/#practice-title`);
      // 인용 수준 라벨은 원문 발췌 옆에만(감사 4차 #2): 실천 카드에는 근거 출처만
      await expect(t).toContainText("근거: 『");
      await expect(t).not.toContainText(/직접 인용|의역|해석/);
      await expect(t).not.toContainText("오늘 이렇게");
    }
    for (const it of drafts(content.practices.find((p) => p.thinker === withGrowth)!.items)) await expect(page.getByText(it.title)).toHaveCount(0);

    const ask = content.asks.find((a) => a.thinker === withGrowth)!.askYou;
    const shown = approved(ask).slice(0, 2);
    const askTiles = region.getByRole("list", { name: "지금 당신에게 묻는 질문" }).getByRole("link");
    await expect(askTiles).toHaveCount(shown.length);
    for (const q of drafts(ask)) await expect(page.getByText(q.question)).toHaveCount(0);
    const publicCards = new Map(content.cards.filter((c) => c.status === "approved").map((c) => [c.id, c]));
    for (const [i, q] of shown.entries()) {
      const card = q.cardId ? publicCards.get(q.cardId) : undefined;
      await expect(askTiles.nth(i)).toHaveAttribute("href", card ? `/q/${card.question}/#${card.id}` : `/philosophers/${withGrowth}/`);
      await expect(askTiles.nth(i)).toContainText("의 생각을 옮긴 질문");
      await expect(askTiles.nth(i)).not.toContainText("지금 당신에게 묻는 질문");
    }

    const farTile = page.getByRole("region", { name: "다른 철학자와 비교" }).getByRole("list", { name: "가장 먼 사람" }).getByRole("link");
    await expect(farTile).toHaveCount(1);
    await expect(farTile).toContainText(nameOf(far));
    await expect(farTile).toContainText(word.text);
    await expect(farTile).toContainText("건네는 한마디");
    await expectNoAxeViolations(page);
  });

  test("결과 화면에 '더 보기'·'펼치기' 없음, 실천 카드를 누르면 철학자 페이지의 '오늘 해 볼 것'(왜·출처·놓친 것)", async ({ page }) => {
    await page.goto(resultUrl(withGrowth!, hit!.answers));
    await waitHydrated(page);
    await expect(page.getByRole("button", { name: /더 보기|^펼치기/ })).toHaveCount(0);
    await page.getByRole("list", { name: /오늘 이렇게$/ }).getByRole("link").first().click();
    await expect(page).toHaveURL(new RegExp(`/philosophers/${withGrowth}/#practice-title$`));
    // 12/7: 결과 화면에서는 철학자 팝업으로 열리고 '오늘 해 볼 것'으로 내려가 있다
    const dlg = page.getByRole("dialog");
    await expect(dlg.locator("#practice-title")).toBeInViewport();
    const practiceWhy = dlg.getByRole("button", { name: /이걸 권했나/ }).first();
    await practiceWhy.click();
    const panel = page.locator(`[id="${await practiceWhy.getAttribute("aria-controls")}"]`);
    await expect(panel).toContainText("이 실천이 놓친 것");
    await expect(panel).toContainText("출처:");
    // 실천 제목 옆에는 인용 수준 칩이 없고, 원문 발췌가 있으면 그 옆에만
    const item = practiceWhy.locator("xpath=ancestor::li[1]");
    await expect(item.locator("h3")).not.toContainText(/직접 인용|의역|해석/);
    const quote = panel.locator("figure");
    if (await quote.count()) await expect(quote).toContainText(/직접 인용|의역|해석/);
    else await expect(panel).not.toContainText(/직접 인용|의역|해석/);
    await expect(item.getByText(/^근거: 『/)).toBeVisible();
  });
});

test.describe("철학자 페이지: 이 사람도 흔들렸다 · 오늘 해 볼 것", () => {
  const crisis = content.crises.find((x) => x.status === "approved");
  const draftCrisis = content.crises.find((x) => x.status !== "approved");

  test("승인된 이야기·실천은 보이고, 확실하지 않은 점은 접혀 있음", async ({ page }) => {
    test.skip(!crisis, "승인된 '흔들렸다' 이야기가 없음");
    await page.goto(`/philosophers/${crisis!.thinker}/`);
    await waitHydrated(page);
    const region = page.getByRole("region", { name: "이 사람도 흔들렸다" });
    await expect(region).toContainText(crisis!.title);
    await expect(region).toContainText(crisis!.heldOnto);
    if (crisis!.uncertain) {
      await expect(page.getByText(crisis!.uncertain)).toBeHidden();
      await region.getByRole("button", { name: "확실하지 않은 점" }).click();
      await expect(page.getByText(crisis!.uncertain)).toBeVisible();
    }
    const items = approved(content.practices.find((p) => p.thinker === crisis!.thinker)?.items ?? []);
    if (items.length) await expect(page.getByRole("region", { name: "오늘 해 볼 것" }).getByRole("listitem")).toHaveCount(items.length);
    await expectNoAxeViolations(page);
  });

  test("초안 이야기는 보이지 않고 섹션도 없음", async ({ page }) => {
    test.skip(!draftCrisis, "초안 이야기가 없음");
    await page.goto(`/philosophers/${draftCrisis!.thinker}/`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("region", { name: "이 사람도 흔들렸다" })).toHaveCount(0);
    await expect(page.getByText(draftCrisis!.story)).toHaveCount(0);
  });
});

test("홈 카테고리 팝업: '요즘 무슨 고민이 있어요?'와 대주제별 질문 키워드", async ({ page }) => {
  await page.goto("/");
  await waitHydrated(page);
  await page.getByRole("button", { name: /카테고리/ }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByRole("heading", { name: "요즘 무슨 고민이 있어요?" })).toBeVisible();
  const visible = new Set(content.cards.filter((c) => c.status === "approved").map((c) => c.question));
  const topic = content.topics.find((t) => t.questions.some((q) => q.keyword && visible.has(q.id)))!;
  const words = topic.questions.filter((q) => q.keyword && visible.has(q.id)).map((q) => q.keyword!).slice(0, 4);
  await expect(sheet.getByRole("button", { name: new RegExp(topic.name) })).toContainText(words.join(" · "));
});
