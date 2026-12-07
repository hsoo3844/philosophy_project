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
      // E2E_TEXT_SCALE=115 처럼 글자를 키워, 글자가 더 넓은 리눅스 CI 글꼴을 이 컴퓨터에서 흉내 낸다
      const scale = Number(process.env.E2E_TEXT_SCALE ?? 100);
      if (scale !== 100) await page.addInitScript((p) => document.addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = `${p}%`)), scale);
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
            // 사용자가 하듯 화면 가운데로 스크롤한 뒤, ① 버튼 하단이 띠 위 ② 버튼 상단이 고정 머리글 아래 ③ 가운데를 누르면 이 버튼이 받는지를 직접 본다
            // (Playwright trial click은 스크롤을 다시 맞추다 머리글 쪽으로 밀려 180초를 기다린 적이 있다, 12/7 CI)
            const problem = await button.evaluate((el) => {
              el.scrollIntoView({ block: "center" });
              const r = el.getBoundingClientRect();
              const bar = document.querySelector('aside[aria-label="지인 검증 참여 중"]')!.getBoundingClientRect();
              const header = document.querySelector("header");
              const fixed = header && ["fixed", "sticky"].includes(getComputedStyle(header).position);
              const headerBottom = fixed ? header.getBoundingClientRect().bottom : 0;
              const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
              const issues: string[] = [];
              if (r.bottom > bar.top) issues.push(`하단 ${Math.round(r.bottom)} > 띠 상단 ${Math.round(bar.top)}`);
              if (r.top < headerBottom) issues.push(`상단 ${Math.round(r.top)} < 머리글 하단 ${Math.round(headerBottom)}`);
              if (!(el === hit || el.contains(hit))) issues.push(`가운데를 받는 요소 ${hit?.tagName}${hit?.getAttribute("aria-label") ?? ""}`);
              return issues.join(", ");
            });
            if (problem) hidden.push(`${id} ${name} 스크롤해도 가려짐: ${problem}`);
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
