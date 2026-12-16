import { scoreTest } from "../src/lib/scoring/score";
import { thinkingStyle } from "../src/lib/scoring/style";
import { findTension, tensionSentence } from "../src/lib/scoring/tension";
import { schoolVerdict } from "../src/lib/verdict/verdict";
import { josaOnly } from "../src/lib/ko/josa";
import { quiz, rank, resultUrl, schools } from "./content";
import { expect, markOwnResult, test, waitHydrated, mobileOnly } from "./fixtures";

/**
 * 흔들리는 지점(계획서 C1, 사용자 결정 2026-12-04): 내 답에서 서로 다른 쪽으로 당기는 결이 함께 두드러지면
 * 결론 카드의 '이럴 땐 조심' 줄 자리에 한 줄, 근거(부딪힌 내 답 2개)와 조심할 점은 '왜 이 결과?' 안.
 */
const best = (school: string) => (q: (typeof quiz.questions)[number]) =>
  [...q.options].sort((a, b) => (b.scores[school] ?? 0) - (a.scores[school] ?? 0))[0].id;
const mixed = Object.fromEntries(quiz.questions.map((q, i) => [q.id, best(i % 2 ? "epicurean" : "stoic")(q)]));
const single = Object.fromEntries(quiz.questions.map((q) => [q.id, best("stoic")(q)]));
const name = (id: string) => schools.find((s) => s.id === id)!.persona;

test.beforeEach(({ page }) => markOwnResult(page));

test("부딪히는 결이 있으면: 특징 줄 '흔들리는 지점: …', '왜 이 결과?' 안에 부딪힌 내 답 2개와 조심할 점", mobileOnly, async ({ page }) => {
  const r = scoreTest(quiz, schools, mixed);
  const style = thinkingStyle(r, quiz, schools);
  const t = findTension(r, style, schools)!;
  expect([...t.pair].sort()).toEqual(["epicurean", "stoic"]);
  await page.goto(resultUrl(rank(mixed)[0].id, mixed));
  await waitHydrated(page);
  const features = page.getByRole("list", { name: "내 생각의 특징" });
  await expect(features).toContainText(`흔들리는 지점: ${tensionSentence(t)}`);
  await expect(features).not.toContainText("조심할 점");
  // 흔들리는 지점이 겉과 속 줄 자리를 대신한다(12/16 단정형)
  await expect(features).not.toContainText(schoolVerdict(style.main)!.twoSides);

  const panel = page.getByRole("region", { name: "이유", exact: true });
  await expect(panel).toBeHidden();
  await page.getByRole("button", { name: "이유", exact: true }).click();
  await expect(panel.getByRole("heading", { name: "흔들리는 지점" })).toBeVisible();
  await expect(panel).toContainText(`‘${name(t.pair[0])}’${josaOnly(name(t.pair[0]), "과")} ‘${name(t.pair[1])}’${josaOnly(name(t.pair[1]), "이")} 둘 다 평균보다 높습니다`);
  for (const c of t.because) await expect(panel).toContainText(`‘${c.optionText}’`);
  const main = schools.find((s) => s.id === style.main)!;
  await expect(panel).toContainText(`조심할 점: ${main.watchOut}`);
});

test("한 결 쪽으로만 답하면 흔들리는 지점 없음: 특징 줄 마지막은 겉과 속, 조심할 점은 '이유' 안", mobileOnly, async ({ page }) => {
  await page.goto(resultUrl(rank(single)[0].id, single));
  await waitHydrated(page);
  const features = page.getByRole("list", { name: "내 생각의 특징" });
  await expect(features).not.toContainText("흔들리는 지점");
  await expect(features).not.toContainText("조심할 점");
  const main = schools.find((s) => s.id === thinkingStyle(scoreTest(quiz, schools, single), quiz, schools).main)!;
  await expect(features.getByRole("listitem").last()).toHaveText(schoolVerdict(main.id)!.twoSides);
  await page.getByRole("button", { name: "이유", exact: true }).click();
  await expect(page.getByRole("region", { name: "이유", exact: true })).toContainText(`조심할 점: ${main.watchOut}`);
  await expect(page.getByRole("heading", { name: "흔들리는 지점" })).toHaveCount(0);
});
