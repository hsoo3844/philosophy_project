import { byPriority } from "../src/lib/content/priority";
import { content } from "./content";
import { categoryButton, expect, expectNoAxeViolations, gotoHome, listToggle, test, track } from "./fixtures";

/**
 * 홈 질문 순서(2026-12-03): 2030이 실제로 많이 꺼내는 고민 순(topics.json의 priority). 공감 수로 정렬하지 않는다.
 * 기댓값은 콘텐츠에서 바로 계산한다(질문이 늘어도 테스트를 고치지 않게).
 */
const published = new Set(content.cards.filter((c) => c.status === "approved").map((c) => c.question));
const visible = content.topics.flatMap((t) => t.questions.filter((q) => published.has(q.id)).map((q) => ({ ...q, topic: t })));
const ordered = byPriority(visible);

test("카드 넘기기 '전체'는 고민 순, 첫 카드 = priority 1위, 순서 이유는 '왜?'로", async ({ page }) => {
  await gotoHome(page);
  const cards = track(page).locator("li[data-index]");
  await expect(cards).toHaveCount(ordered.length);
  for (const [i, q] of ordered.slice(0, 5).entries()) await expect(cards.nth(i)).toContainText(q.title);

  const why = page.getByRole("button", { name: "왜?" }).first();
  await expect(page.getByText("2030이 실제로 많이 꺼내는 고민 순서예요.")).toBeVisible();
  await why.click();
  const panel = page.locator(`[id="${await why.getAttribute("aria-controls")}"]`);
  await expect(panel).toContainText("공감 수나 조회 수로 정하지 않고");
});

test("대주제를 고르면 그 안에서도 고민 순", async ({ page }) => {
  await gotoHome(page);
  const topic = content.topics.find((t) => t.questions.filter((q) => published.has(q.id)).length > 2)!;
  const inTopic = ordered.filter((q) => q.topic.id === topic.id);
  await categoryButton(page).click();
  await page.getByRole("dialog").getByRole("button", { name: new RegExp(topic.name) }).click();
  const cards = track(page).locator("li[data-index]");
  await expect(cards).toHaveCount(inTopic.length);
  for (const [i, q] of inTopic.entries()) await expect(cards.nth(i)).toContainText(q.title);
});

test("전체보기 '전체'는 한 목록(고민 순), 질문마다 '왜 이 순서?'에 근거 한 줄, 한 번에 하나", async ({ page }) => {
  await gotoHome(page);
  await listToggle(page).click();
  const list = page.getByRole("region", { name: /전체 \d+/ });
  const rows = list.locator("ol > li");
  await expect(rows).toHaveCount(ordered.length);
  await expect(rows.first()).toContainText(ordered[0].title);
  await expect(rows.last()).toContainText(ordered[ordered.length - 1].title);

  const whys = list.getByRole("button", { name: "왜 이 순서?" });
  await whys.nth(0).click();
  await expect(list.getByText(ordered[0].priorityReason!)).toBeVisible();
  await whys.nth(1).click();
  await expect(list.getByText(ordered[0].priorityReason!)).toBeHidden();
  await expect(list.getByText(ordered[1].priorityReason!)).toBeVisible();
  await expectNoAxeViolations(page);
});
