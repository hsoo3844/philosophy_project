import { orderQuestions } from "../src/lib/content/question-order";
import seedOrder from "../src/lib/content/seed-order.json";
import { content } from "./content";
import { categoryButton, expect, expectNoAxeViolations, gotoHome, listToggle, test, track, waitHydrated } from "./fixtures";

/**
 * 홈 질문 순서(사용자 결정 2026-12-04): 최근 14일 열람 수 순, 열람이 적은 동안은 고정 무작위 순서(seed-order.json).
 * E2E 빌드는 열람 파일이 없어 늘 고정 무작위 순서다. 기댓값은 콘텐츠에서 바로 계산한다(질문이 늘어도 테스트를 고치지 않게).
 */
const published = new Set(content.cards.filter((c) => c.status === "approved").map((c) => c.question));
const visible = content.topics.flatMap((t) => t.questions.filter((q) => published.has(q.id)).map((q) => ({ ...q, topic: t })));
const ordered = orderQuestions(visible, seedOrder, null).items;

test("카드 넘기기 '전체'는 고정 무작위 순서, 순서 이유는 '왜?' 한 줄", async ({ page }) => {
  await gotoHome(page);
  const cards = track(page).locator("li[data-index]");
  await expect(cards).toHaveCount(ordered.length);
  for (const [i, q] of ordered.slice(0, 5).entries()) await expect(cards.nth(i)).toContainText(q.title);

  await expect(page.getByText("순서는 무작위로 정해 두었어요.")).toBeVisible();
  const why = page.getByRole("button", { name: "왜?" }).first();
  await why.click();
  const panel = page.locator(`[id="${await why.getAttribute("aria-controls")}"]`);
  await expect(panel).toContainText("한 번 섞어 둔 순서");
});

test("대주제를 고르면 그 안에서도 같은 순서", async ({ page }) => {
  await gotoHome(page);
  const topic = content.topics.find((t) => t.questions.filter((q) => published.has(q.id)).length > 2)!;
  const inTopic = ordered.filter((q) => q.topic.id === topic.id);
  await categoryButton(page).click();
  await page.getByRole("dialog").getByRole("button", { name: new RegExp(topic.name) }).click();
  const cards = track(page).locator("li[data-index]");
  await expect(cards).toHaveCount(inTopic.length);
  for (const [i, q] of inTopic.entries()) await expect(cards.nth(i)).toContainText(q.title);
});

test("전체보기 '전체'는 같은 순서의 한 목록, 질문마다 붙던 '왜 이 순서?'는 없음(12/4)", async ({ page }) => {
  await gotoHome(page);
  await listToggle(page).click();
  const list = page.getByRole("region", { name: /전체 \d+/ });
  const rows = list.locator("ol > li");
  await expect(rows).toHaveCount(ordered.length);
  await expect(rows.first()).toContainText(ordered[0].title);
  await expect(rows.last()).toContainText(ordered[ordered.length - 1].title);
  await expect(list).toContainText("무작위 순");
  await expect(list.getByRole("button", { name: "왜 이 순서?" })).toHaveCount(0);
  await expectNoAxeViolations(page);
});

test("질문 열람 수: 질문 페이지를 열면 /api/count {name: q:<id>} 하나, 같은 탭에서 다시 열면 보내지 않음", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST" && new URL(r.url()).pathname === "/api/count") sent.push(r.postData() ?? "");
  });
  const q = ordered[0];
  await page.goto(`/q/${q.id}/`);
  await waitHydrated(page);
  await expect.poll(() => sent).toEqual([JSON.stringify({ name: `q:${q.id}` })]);
  await page.reload();
  await waitHydrated(page);
  await page.waitForTimeout(300);
  expect(sent).toHaveLength(1);
});
