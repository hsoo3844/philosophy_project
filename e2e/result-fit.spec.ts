import { cheerLine } from "../src/lib/content/data";
import { selfAnswers, tiedWithTop } from "../src/lib/scoring/people";
import { scoreTest } from "../src/lib/scoring/score";
import { thinkingStyle } from "../src/lib/scoring/style";
import { findTension, tensionSentence } from "../src/lib/scoring/tension";
import { watchShort } from "../src/lib/scoring/watch";
import { answersBy, candidates, content, philosophers, quiz, rank, resultUrl, schools } from "./content";
import type { Page } from "@playwright/test";
import { expect, expectShareRightBelowCard, mainTabs, markOwnResult, test, waitHydrated, mobileOnly } from "./fixtures";

/**
 * 회귀 방지(2026-12-04 테스트 팀 측정: '왜 이 결과?'가 결과에 따라 첫 화면 밖으로 나감 — 아우렐리우스 901px).
 * 결론 카드는 휴대폰 한 화면 설계: 375×812에서 '왜 이 결과?' 버튼의 아래 끝이 아래 고정 탭 바 위끝보다 8px 이상 위
 * (결과 화면에서도 탭 바는 늘 보임, 사용자 12/7 결정 C. 리눅스 CI 글꼴은 E2E_TEXT_SCALE=115로 흉내).
 * 공유 줄([이미지 저장][결과 공유])은 사용자 12/7 요청으로 결론 카드 바깥 바로 아래로 옮겨 첫 화면 단언에서 뺐다(카드 바로 아래·44px만 확인).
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
    const result = scoreTest(quiz, schools, answers);
    const style = thinkingStyle(result, quiz, schools);
    const main = schools.find((s) => s.id === style.main)!;
    const extra = style.extra ? schools.find((s) => s.id === style.extra)! : null;
    const cheer = cheerLine(content, top.id, false)?.text ?? main.strength;
    // 흔들리는 지점(C1)이 있으면 '이럴 땐 조심' 줄 자리에 그 문장
    const tension = findTension(result, style, schools);
    const last = tension ? tensionSentence(tension) : watchShort(main.watchOut);
    const text = [top.name.repeat(3), top.intro, main.persona, main.name, cheer, ...main.thinking, last, extra?.thinking[0] ?? ""];
    const score = text.join("").length + (tiedWithTop(ranking).length ? 40 : 0) + (extra ? 30 : 0);
    if (score > best.score) best = { score, answers, top: top.id };
  }
  return best;
}

test.describe("결론 카드는 휴대폰 한 화면", mobileOnly, () => {
  test.use({ viewport: { width: 375, height: 812 } });
  // 첫 화면 = 아래 고정 탭 바(SiteTabs) 위끝에서 여유 8px 위까지. 결과 화면에서도 탭 바는 늘 보인다(사용자 12/7 결정 C)
  const MARGIN = 8;
  const visibleBottom = async (page: Page) => {
    await expect(mainTabs(page)).toBeVisible();
    return (await mainTabs(page).evaluate((el) => el.getBoundingClientRect().top)) - MARGIN;
  };
  // 내 결과(이 탭에서 테스트를 끝냄) 기준. 공유받은 결과는 result-received.spec.ts
  test.beforeEach(async ({ page }) => {
    await markOwnResult(page);
    // E2E_TEXT_SCALE=115 처럼 글자를 키워, 글자가 더 넓은 리눅스 CI 글꼴을 이 컴퓨터에서 흉내 낸다(12/7 CI 777px vs 755px)
    const scale = Number(process.env.E2E_TEXT_SCALE ?? 100);
    if (scale !== 100) await page.addInitScript((p) => document.addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = `${p}%`)), scale);
  });

  test("글이 가장 긴 결과에서도 375×812 첫 화면 안에 '왜 이 결과?', 공유 줄은 카드 바로 아래", async ({ page }) => {
    const { answers, top } = longest();
    await page.goto(resultUrl(top, answers, "열두글자닉네임"));
    await waitHydrated(page);
    const why = page.getByRole("button", { name: "이유", exact: true });
    const box = (await why.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(await visibleBottom(page));
    await expectShareRightBelowCard(page);
    // 표시만 줄였고 내용은 남아 있다: 특징 줄 개수 그대로
    await expect(page.getByRole("list", { name: "내 생각의 특징" }).getByRole("listitem")).toHaveCount(
      3 + (thinkingStyle(scoreTest(quiz, schools, answers), quiz, schools).extra ? 1 : 0) + 1,
    );
  });

  // 24명 모두(결과 후보마다 그 사람이 1위가 되는 답을 찾아) '왜 이 결과?'까지 첫 화면 안.
  // 흔들리는 지점(C1)이 있는 답·없는 답 두 벌로(특징 줄 마지막 문장이 달라진다).
  for (const withTension of [false, true]) test(`결과 후보 모두 375×812 첫 화면 안에 '왜 이 결과?'까지(흔들리는 지점 ${withTension ? "있음" : "없음"})`, async ({ page }) => {
    test.setTimeout(120_000);
    const found = new Map<string, ReturnType<typeof answersBy>>();
    let seed = withTension ? 11 : 5;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (let k = 0; k < 40000 && found.size < candidates.length; k++) {
      const answers = answersBy((_, n) => Math.floor(rnd() * n));
      const id = rank(answers)[0].id;
      const r = scoreTest(quiz, schools, answers);
      if (!!findTension(r, thinkingStyle(r, quiz, schools), schools) !== withTension) continue;
      if (!found.has(id)) found.set(id, answers);
    }
    const over: string[] = [];
    for (const [id, answers] of found) {
      await page.goto(resultUrl(id, answers, "열두글자닉네임"));
      await waitHydrated(page);
      const b = (await page.getByRole("button", { name: "이유", exact: true }).boundingBox())!;
      const limit = await visibleBottom(page);
      if (b.y + b.height > limit) over.push(`${id} ${Math.round(b.y + b.height)}px > ${Math.round(limit)}px`);
    }
    expect(over).toEqual([]);
    expect(found.size).toBeGreaterThanOrEqual(candidates.length - 2);
  });

  // 그 사람처럼 답한 답(self-match, npm run self-match와 같은 selfAnswers)으로도 24명 모두
  test("그 사람처럼 답한 결과도 375×812 첫 화면 안에 '왜 이 결과?'까지", async ({ page }) => {
    test.setTimeout(120_000);
    const over: string[] = [];
    for (const p of candidates) {
      const answers = selfAnswers(p, quiz);
      const id = rank(answers)[0].id;
      await page.goto(resultUrl(id, answers, "열두글자닉네임"));
      await waitHydrated(page);
      const b = (await page.getByRole("button", { name: "이유", exact: true }).boundingBox())!;
      const limit = await visibleBottom(page);
      if (b.y + b.height > limit) over.push(`${id} ${Math.round(b.y + b.height)}px > ${Math.round(limit)}px`);
    }
    expect(over).toEqual([]);
  });
});
