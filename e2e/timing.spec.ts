import type { Page } from "@playwright/test";
import { answersBy, quiz, rank, resultUrl } from "./content";
import { expect, fillNickname, mainTabs, mobileOnly, test, waitHydrated } from "./fixtures";

/**
 * 시간 기록 이벤트(12/9, docs/analytics.md): page_time · question_time · test_complete.duration_ms.
 * 빌드에 GA가 없으므로 window.gtag를 가짜로 심어 보낸 이벤트를 모은다(문서 이동해도 이어서 모이게 exposeFunction).
 */
type Sent = { name: string; params: Record<string, unknown> };

async function captureGtag(page: Page) {
  const sent: Sent[] = [];
  await page.exposeFunction("__pwGtag", (name: string, params: Record<string, unknown>) => {
    sent.push({ name, params });
  });
  await page.addInitScript(() => {
    const w = window as unknown as { gtag: unknown; __pwGtag: (n: string, p: unknown) => void };
    w.gtag = (cmd: string, name: string, params: unknown) => {
      if (cmd === "event") void w.__pwGtag(name, params);
    };
  });
  return sent;
}

/** 탭 닫기·문서 이동 때의 pagehide. 실제 문서 이동 중 보낸 호출은 Playwright가 받기 전에 문서가 사라질 수 있어 이벤트만 직접 낸다. */
const pagehide = (page: Page) => page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: false })));

const of = (sent: Sent[], name: string) => sent.filter((e) => e.name === name).map((e) => e.params);

test.describe("시간 기록 이벤트", mobileOnly, () => {
  test("테스트: 문항마다 question_time(id·순번·시간·바꾼 횟수), 끝나면 test_complete에 duration_ms, 답·닉네임은 안 담김", async ({ page }) => {
    test.slow();
    const sent = await captureGtag(page);
    await page.goto("/test/");
    await waitHydrated(page);
    await (await fillNickname(page, "시간")).click();

    for (const [i, q] of quiz.questions.entries()) {
      const radios = page.locator(`input[type=radio][name="${q.id}"]`);
      if (i === 0) {
        await radios.nth(0).check();
        await radios.nth(1).check(); // 한 번 바꿈
      } else {
        await radios.nth(1).check();
      }
      const last = i === quiz.questions.length - 1;
      await page.getByRole("button", { name: last ? "결과 보기" : "다음" }).click();
    }
    await expect(page).toHaveURL(/\/result\/[\w-]+\/#r=/);

    await expect.poll(() => of(sent, "question_time").length).toBe(quiz.questions.length);
    const qs = of(sent, "question_time");
    expect(qs[0]).toMatchObject({ test: "full", test_question: quiz.questions[0].id, position: 1, changes: 1, revisit: false });
    expect(qs[1]).toMatchObject({ test_question: quiz.questions[1].id, position: 2, changes: 0 });
    for (const q of qs) {
      expect(typeof q.answer_ms).toBe("number");
      expect(q.answer_ms as number).toBeGreaterThanOrEqual(0);
      // 정해진 값만(고른 선지 id 같은 답 내용이 끼지 않게)
      const allowed = ["answer_ms", "changes", "position", "revisit", "test", "test_question", "transport_type"];
      expect(Object.keys(q).filter((k) => !allowed.includes(k))).toEqual([]);
    }
    await expect.poll(() => of(sent, "test_complete").length).toBe(1);
    const done = of(sent, "test_complete")[0];
    expect(done.duration_ms as number).toBeGreaterThan(0);
    expect(done.duration_ms as number).toBeLessThanOrEqual(30 * 60 * 1000);
    // 답 내용·닉네임은 어떤 이벤트에도 없다
    expect(JSON.stringify(sent)).not.toContain("시간");
    expect(JSON.stringify(sent)).not.toContain("#r=");
  });

  test("'이전'으로 돌아간 문항은 revisit", async ({ page }) => {
    const sent = await captureGtag(page);
    await page.goto("/test/");
    await waitHydrated(page);
    await (await fillNickname(page, "되돌")).click();
    const [q0, q1] = quiz.questions;
    await page.locator(`input[type=radio][name="${q0.id}"]`).nth(0).check();
    await page.getByRole("button", { name: "다음" }).click();
    await page.locator(`input[type=radio][name="${q1.id}"]`).nth(0).check();
    await page.getByRole("button", { name: "이전" }).click();
    await page.locator(`input[type=radio][name="${q0.id}"]`).nth(2).check();
    await page.getByRole("button", { name: "다음" }).click();
    await expect.poll(() => of(sent, "question_time").length).toBe(2);
    expect(of(sent, "question_time")[1]).toMatchObject({ test_question: q0.id, position: 1, changes: 1, revisit: true });
  });

  test("결과 화면: 떠날 때 page_time(result, 활성 시간, 스크롤 구간) 한 번", async ({ page }) => {
    const sent = await captureGtag(page);
    const answers = answersBy((i, n) => (i * 3 + 1) % n);
    const person = rank(answers)[0].id;
    await page.goto(resultUrl(person, answers));
    await expect(page.locator("#top-person")).toBeVisible();
    await waitHydrated(page);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(100); // 스크롤 측정은 다음 프레임
    // 탭 이동(같은 문서 안 이동)으로 결과 화면을 떠난다
    await mainTabs(page).getByRole("link", { name: "철학자" }).click();
    await expect(page).toHaveURL(/\/philosophers\/$/);
    await expect.poll(() => of(sent, "page_time").filter((p) => p.page === "result").length).toBe(1);
    const r = of(sent, "page_time").find((p) => p.page === "result")!;
    expect(r.scroll_pct).toBe(100);
    expect(r.active_ms as number).toBeGreaterThan(0);

    // 철학자 목록은 문서를 떠날 때(pagehide) 보낸다
    await pagehide(page);
    await expect.poll(() => of(sent, "page_time").map((p) => p.page)).toContain("philosophers");
    expect(of(sent, "page_time").find((p) => p.page === "philosophers")!.scroll_pct).toBeUndefined();
  });

  test("랜덤 결과 화면은 page_time을 남기지 않는다", async ({ page }) => {
    const sent = await captureGtag(page);
    await page.goto("/test/");
    await waitHydrated(page);
    const btn = page.getByRole("button", { name: /랜덤 결과/ });
    await waitHydrated(page, btn);
    await btn.click();
    await expect(page.getByText("랜덤 결과(기록 안 됨)")).toBeVisible();
    await waitHydrated(page);
    await mainTabs(page).getByRole("link", { name: "철학자" }).click();
    await expect(page).toHaveURL(/\/philosophers\/$/);
    await pagehide(page);
    await expect.poll(() => of(sent, "page_time").map((p) => p.page)).toContain("philosophers");
    expect(of(sent, "page_time").filter((p) => p.page === "result")).toEqual([]);
  });
});
