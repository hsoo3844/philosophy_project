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

test.describe("결과 화면: 오늘 이렇게 · 지금 묻는 질문 · 건네는 한마디", () => {
  test.skip(!hit, "승인된 성장 콘텐츠가 있는 결과를 찾지 못함");

  test("승인 항목만 보이고, 질문의 카드는 공개 카드일 때만 링크", async ({ page }) => {
    const { answers, far, word } = hit!;
    await page.goto(resultUrl(withGrowth!, answers, "성장"));
    await waitHydrated(page);
    const name = nameOf(withGrowth!);
    const items = content.practices.find((p) => p.thinker === withGrowth)!.items;

    const practice = page.getByRole("region", { name: new RegExp(`${name}(이)?라면 오늘 이렇게`) });
    // 첫 화면에는 1개, 나머지는 '더 보기'(지인 테스트 피드백 12/3)
    await expect(practice.getByRole("listitem")).toHaveCount(1);
    if (approved(items).length > 1) await practice.getByRole("button", { name: /개 더 보기/ }).click();
    await expect(practice.getByRole("listitem")).toHaveCount(approved(items).length);
    await expect(page.getByRole("button", { name: /^펼치기\s?: / }).first()).toBeVisible();
    // 펼치면 이름이 '접기'로 바뀌므로 남은 '펼치기'의 첫 번째를 차례로 누른다
    while (await page.getByRole("button", { name: /^펼치기\s?: / }).count()) await page.getByRole("button", { name: /^펼치기\s?: / }).first().click();
    for (const it of approved(items)) await expect(practice).toContainText(it.how);
    for (const it of drafts(items)) await expect(page.getByText(it.how)).toHaveCount(0);

    const ask = content.asks.find((a) => a.thinker === withGrowth)!.askYou;
    const askRegion = page.getByRole("region", { name: /지금 당신에게 묻는 질문/ });
    await expect(askRegion.getByRole("listitem")).toHaveCount(approved(ask).length);
    for (const q of drafts(ask)) await expect(page.getByText(q.question)).toHaveCount(0);
    const publicCards = new Set(content.cards.filter((c) => c.status === "approved").map((c) => c.id));
    const linked = approved(ask).filter((q) => q.cardId && publicCards.has(q.cardId));
    await expect(askRegion.getByRole("link", { name: "이 질문의 카드 →" })).toHaveCount(linked.length);

    const farRegion = page.getByRole("region", { name: new RegExp(nameOf(far)) }).filter({ hasText: "가장 먼 사람" });
    await expect(farRegion).toContainText(word.text);
    await expect(farRegion).toContainText("건네는 한마디");
    await expectNoAxeViolations(page);
  });

  test("'왜?'는 한 번에 하나: 실천의 왜 → 질문의 왜 → 한마디의 왜", async ({ page }) => {
    await page.goto(resultUrl(withGrowth!, hit!.answers));
    await waitHydrated(page);
    await expect(page.getByRole("button", { name: /^펼치기\s?: / }).first()).toBeVisible();
    // 펼치면 이름이 '접기'로 바뀌므로 남은 '펼치기'의 첫 번째를 차례로 누른다
    while (await page.getByRole("button", { name: /^펼치기\s?: / }).count()) await page.getByRole("button", { name: /^펼치기\s?: / }).first().click();
    const practiceWhy = page.getByRole("button", { name: /이걸 권했나/ }).first();
    const askWhy = page.getByRole("button", { name: "왜 이 질문?" }).first();
    const wordWhy = page.getByRole("button", { name: "왜 이 말?" });

    await practiceWhy.click();
    await expect(practiceWhy).toHaveAttribute("aria-expanded", "true");
    const practicePanel = page.locator(`[id="${await practiceWhy.getAttribute("aria-controls")}"]`);
    await expect(practicePanel).toContainText("이 실천이 놓친 것");
    await expect(practicePanel).toContainText("출처:");

    await askWhy.click();
    await expect(askWhy).toHaveAttribute("aria-expanded", "true");
    await expect(practicePanel).toBeHidden();

    await wordWhy.click();
    await expect(wordWhy).toHaveAttribute("aria-expanded", "true");
    await expect(askWhy).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("Escape");
    await expect(wordWhy).toBeFocused();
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
