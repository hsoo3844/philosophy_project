import { answersBy, candidates, nameOf, rank, resultUrl } from "./content";
import { expect, markOwnResult, test, waitHydrated, mobileOnly } from "./fixtures";

/**
 * 공유받은 결과 링크(계획서 C4, 2026-12-04): 친구 결과로 들어온 사람이 '남의 결과'임을 알고 바로 내 테스트로 가게.
 * - 이 탭에서 테스트를 끝낸 내 결과가 아니면: 공유 줄 아래에 '나도 테스트 해 보기 →'(/test/)를 더하고,
 *   닉네임이 없으면 '나' 대신 '이 사람'으로.
 * - [이미지 저장][결과 공유]는 늘 보인다(내 결과를 새 탭·다른 기기에서 다시 열 때도, 12/4 사용자 지적).
 */
const answers = answersBy((i, n) => (i * 5 + 1) % n);
const top = rank(answers)[0].id;

test.describe("공유받은 결과 → 나도 해 보기", mobileOnly, () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("닉네임 없는 남의 결과: '이 사람과', 공유 버튼 그대로 + '나도 테스트 해 보기' → /test/", async ({ page }) => {
    await page.goto(resultUrl(top, answers));
    await waitHydrated(page);
    const card = page.locator("section", { has: page.locator("#top-person") });
    await expect(page.locator("#top-person")).toContainText(nameOf(top));
    await expect(card.getByText("이 사람과 가장 닮은 철학자")).toBeVisible();
    await expect(card.getByText("이 사람의 생각 스타일")).toBeVisible();
    for (const name of ["이미지 저장", "결과 공유"]) {
      const b = (await card.getByRole("button", { name }).boundingBox())!;
      expect(b.y + b.height, name).toBeLessThanOrEqual(812);
    }
    const go = card.getByRole("link", { name: "나도 테스트 해 보기 →" });
    await expect(go).toBeVisible();
    expect((await go.boundingBox())!.height).toBeGreaterThanOrEqual(24);
    await go.click();
    await expect(page).toHaveURL(/\/test\/$/);
  });

  test("닉네임 있는 남의 결과: '{닉네임}님과 가장 닮은 철학자' + 공유 버튼 + 나도 해 보기, 기록·비교 없음", async ({ page }) => {
    await page.goto(resultUrl(top, answers, "친구"));
    await waitHydrated(page);
    await expect(page.getByText("친구님과 가장 닮은 철학자")).toBeVisible();
    await expect(page.getByRole("button", { name: "결과 공유" })).toBeVisible();
    await expect(page.getByRole("link", { name: "나도 테스트 해 보기 →" })).toBeVisible();
    // 공유받은 결과는 기기에 기록하지 않고 지난 결과 비교도 없음(C2, result-history.spec.ts)
    await expect(page.getByLabel("지난 결과와 비교")).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem("result-history:v1"))).toBeNull();
  });

  test("내 결과(이 탭에서 테스트를 끝냄): '나와', [이미지 저장][결과 공유], 해 보기 없음", async ({ page }) => {
    await markOwnResult(page);
    await page.goto(resultUrl(top, answers));
    await waitHydrated(page);
    await expect(page.getByText("나와 가장 닮은 철학자")).toBeVisible();
    await expect(page.getByRole("button", { name: "결과 공유" })).toBeVisible();
    await expect(page.getByRole("link", { name: "나도 테스트 해 보기 →" })).toHaveCount(0);
  });

  // 남의 결과: 결과 후보 모두 공유 줄은 첫 화면(375×812) 안, '나도 테스트 해 보기'는 공유 줄 바로 아래(결론 카드 끝).
  // 해 보기 링크까지 첫 화면에 넣으려 했으나 CI(리눅스 글꼴)에서 5명이 820~844px라(로컬 macOS는 778px까지),
  // 메인 지시(12/4)대로 첫 화면 단언은 공유 줄까지, 링크는 바로 아래 위치만 확인한다.
  test("결과 후보 모두: 남의 결과의 공유 줄은 첫 화면 안, '나도 테스트 해 보기'는 그 바로 아래", async ({ page }) => {
    test.setTimeout(120_000);
    const found = new Map<string, ReturnType<typeof answersBy>>();
    let seed = 5;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (let k = 0; k < 20000 && found.size < candidates.length; k++) {
      const a = answersBy((_, n) => Math.floor(rnd() * n));
      const id = rank(a)[0].id;
      if (!found.has(id)) found.set(id, a);
    }
    const over: string[] = [];
    for (const [id, a] of found) {
      await page.goto(resultUrl(id, a, "열두글자닉네임"));
      await waitHydrated(page);
      const s = (await page.getByRole("button", { name: "결과 공유" }).boundingBox())!;
      if (s.y + s.height > 812) over.push(`${id} ${Math.round(s.y + s.height)}px`);
      const t = (await page.getByRole("link", { name: "나도 테스트 해 보기 →" }).boundingBox())!;
      if (t.y < s.y + s.height || t.y > s.y + s.height + 40) over.push(`${id} 해 보기 위끝 ${Math.round(t.y)}px(공유 줄 아래 끝 ${Math.round(s.y + s.height)}px)`);
    }
    expect(over).toEqual([]);
    expect(found.size).toBeGreaterThanOrEqual(candidates.length - 2);
  });
});
