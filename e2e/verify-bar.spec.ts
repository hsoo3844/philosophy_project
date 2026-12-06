import { answersBy, candidates, quiz, rank, resultUrl, schools } from "./content";
import { scoreTest } from "../src/lib/scoring/score";
import { thinkingStyle } from "../src/lib/scoring/style";
import { findTension } from "../src/lib/scoring/tension";
import { expect, mobileOnly, test, waitHydrated, markOwnResult } from "./fixtures";

/**
 * 지인 검증 참여 띠(아래 고정)가 결과 화면의 [이미지 저장][결과 공유]를 가리지 않는다.
 * 결과 후보 24명 모두(흔들리는 지점 있음·없음 두 벌).
 * - 375×812·390×844: 스크롤 없이 첫 화면에서 두 버튼이 띠 위에 보이고 가운데를 누르면 그 버튼이 받는다.
 * - 360×740(첫 화면 한 장 규칙 밖의 작은 화면): 첫 화면에선 띠에 걸릴 수 있어서, 스크롤하면 눌리는지(trial click)만 본다.
 */
const SIZES = [
  { width: 375, height: 812, firstScreen: true },
  { width: 390, height: 844, firstScreen: true },
  { width: 360, height: 740, firstScreen: false },
];

function answersPerCandidate(withTension: boolean) {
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
  return found;
}

test.describe("참여 띠가 켜진 결과 화면", mobileOnly, () => {
  test.beforeEach(({ page }) => markOwnResult(page));
  for (const size of SIZES) for (const withTension of [false, true]) {
    test(`${size.width}×${size.height}: 두 버튼이 띠에 안 가려짐(흔들리는 지점 ${withTension ? "있음" : "없음"})`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize(size);
      await page.addInitScript(() => sessionStorage.setItem("verify:v1", "start"));
      const found = answersPerCandidate(withTension);
      expect(found.size).toBeGreaterThanOrEqual(candidates.length - 2);
      const hidden: string[] = [];
      for (const [id, answers] of found) {
        await page.goto(resultUrl(id, answers, "열두글자닉네임"));
        await waitHydrated(page);
        const bar = page.getByRole("complementary", { name: "지인 검증 참여 중" });
        await expect(bar).toBeVisible();
        const barTop = (await bar.boundingBox())!.y;
        for (const name of ["이미지 저장", "결과 공유"]) {
          const button = page.getByRole("button", { name });
          if (!size.firstScreen) {
            await button.click({ trial: true });
            continue;
          }
          const b = (await button.boundingBox())!;
          // 첫 화면에서 보이는 그대로(스크롤 없이) 띠 위에 있고, 그 가운데를 누르면 이 버튼이 받는다
          const top = await button.evaluate((el) => {
            const r = el.getBoundingClientRect();
            const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            return el === hit || el.contains(hit);
          });
          if (b.y + b.height > barTop || !top) hidden.push(`${id} ${name} 아래끝 ${Math.round(b.y + b.height)} > 띠 ${Math.round(barTop)}`);
        }
      }
      expect(hidden).toEqual([]);
    });
  }
});
