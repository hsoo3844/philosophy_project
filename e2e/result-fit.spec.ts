import { cheerLine } from "../src/lib/content/data";
import { tiedWithTop } from "../src/lib/scoring/people";
import { scoreTest } from "../src/lib/scoring/score";
import { thinkingStyle } from "../src/lib/scoring/style";
import { answersBy, content, philosophers, quiz, rank, resultUrl, schools } from "./content";
import { expect, test, waitHydrated } from "./fixtures";

/**
 * 회귀 방지(2026-12-04 테스트 팀 측정: '왜 이 결과?'가 결과에 따라 첫 화면 밖으로 나감 — 아우렐리우스 901px).
 * 결론 카드는 휴대폰 한 화면 설계: 375×812에서 '왜 이 결과?' 버튼 아래 끝이 화면 안.
 * 답을 바꿔 가며 결론 카드 글이 가장 길어지는 결과(이름·별명·응원 문장·특징 줄·동점 안내)를 찾아 그 링크로 잰다.
 */
function longest() {
  let seed = 17;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  let best = { score: -1, answers: answersBy(() => 0), top: "" };
  for (let k = 0; k < 4000; k++) {
    const answers = answersBy((_, n) => Math.floor(rnd() * n));
    const ranking = rank(answers);
    const top = philosophers.find((p) => p.id === ranking[0].id)!;
    const style = thinkingStyle(scoreTest(quiz, schools, answers), quiz, schools);
    const main = schools.find((s) => s.id === style.main)!;
    const extra = style.extra ? schools.find((s) => s.id === style.extra)! : null;
    const cheer = cheerLine(content, top.id, false)?.text ?? main.strength;
    const text = [top.name.repeat(3), top.intro, main.persona, main.name, cheer, ...main.thinking, main.watchOut, extra?.thinking[0] ?? ""];
    const score = text.join("").length + (tiedWithTop(ranking).length ? 40 : 0) + (extra ? 30 : 0);
    if (score > best.score) best = { score, answers, top: top.id };
  }
  return best;
}

test.describe("결론 카드는 휴대폰 한 화면", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("글이 가장 긴 결과에서도 375×812 첫 화면 안에 '왜 이 결과?'까지", async ({ page }) => {
    const { answers, top } = longest();
    await page.goto(resultUrl(top, answers, "열두글자닉네임"));
    await waitHydrated(page);
    const why = page.getByRole("button", { name: "왜 이 결과?" });
    const box = (await why.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(812);
    // 표시만 줄였고 내용은 남아 있다: 특징 줄 개수 그대로
    await expect(page.getByRole("list", { name: "내 생각의 특징" }).getByRole("listitem")).toHaveCount(
      3 + (thinkingStyle(scoreTest(quiz, schools, answers), quiz, schools).extra ? 1 : 0) + 1,
    );
  });
});
