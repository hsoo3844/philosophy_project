import removed from "../content/_excluded/philosophers.json";
import { encodeAnswers } from "../src/lib/scoring/answers";
import { answersBy, findNonCandidateTop, findTie, nameOf, quiz, rank, resultUrl } from "./content";
import { expect, test, waitHydrated, fillNickname, mobileOnly } from "./fixtures";

const GRADE = /(아주 가까움|가까움|조금 가까움|조금 먼 편|먼 편) · \d+점/;

test.describe("성향 테스트", () => {
  test("시작 화면: 얻는 것·문항 수·시간 안내, 첫 문항 '이전' → 시작 화면(닉네임·답 유지), 문항 화면 상단 제목·진행", async ({ page }) => {
    await page.goto("/test/#full");
    await waitHydrated(page);
    const n = quiz.questions.length;
    await expect(page.getByText(new RegExp(`^자세한 테스트 · ${n}문항 · 약 \\d+분`))).toBeVisible();
    await expect(page.getByRole("heading", { name: "나와 닮은 철학자 찾기" })).toBeVisible();
    await expect(page.getByText(/가장 닮은 철학자와 그 이유\(점수를 준 내 답\), 내 생각의 결, 그 사람이라면 오늘 해 볼 것/)).toBeVisible();
    await (await fillNickname(page, "이전")).click();

    await expect(page.locator("main").getByText("나와 닮은 철학자 찾기")).toBeVisible();
    await expect(page.getByText(`1 / ${n}`)).toBeVisible();
    const first = page.locator(`input[type=radio][name="${quiz.questions[0].id}"]`).nth(1);
    await first.check();
    await page.getByRole("button", { name: "이전" }).click();
    await expect(page.getByLabel("닉네임")).toHaveValue("이전");
    await page.getByRole("button", { name: "시작하기" }).click();
    await expect(page.locator(`input[type=radio][name="${quiz.questions[0].id}"]`).nth(1)).toBeChecked();
  });


  test(`닉네임 → ${quiz.questions.length}문항 → 결과(등급·점수, 설명), 하루 합계, 결과 링크 다시 열기, 해시 없이 오면 되살림`, async ({ page, browser }) => {
    test.slow(); // 문항을 끝까지 하나씩 누르는 긴 흐름(바쁜 컴퓨터에서 30초를 넘을 수 있다)
    const pick = (i: number, n: number) => (i * 3 + 1) % n;
    const expected = rank(answersBy(pick))[0].id;
    // 하루 합계 카운터(결정 9-c, 2026-12-04): 완주하면 이름 하나만 담은 POST /api/count(서버가 없어 fixtures가 204로 받는다)
    const sent: string[] = [];
    page.on("request", (r) => {
      if (r.method() === "POST" && new URL(r.url()).pathname === "/api/count") sent.push(r.postData() ?? "");
    });

    await page.goto("/test/#full");
    await waitHydrated(page);
    const start = page.getByRole("button", { name: "시작하기" });
    await expect(start).toBeDisabled();
    await fillNickname(page, "검사");
    await start.click();

    for (const [i, q] of quiz.questions.entries()) {
      const radios = page.locator(`input[type=radio][name="${q.id}"]`);
      await radios.nth(pick(i, q.options.length)).check();
      const last = i === quiz.questions.length - 1;
      await page.getByRole("button", { name: last ? "결과 보기" : "다음" }).click();
    }

    await expect(page).toHaveURL(new RegExp(`/result/${expected}/#r=`));
    // 한 번만, 닉네임·답·결과는 보내지 않음
    await expect.poll(() => sent).toEqual(['{"name":"test_complete"}']);
    const top = page.locator("#top-person");
    await expect(top).toContainText(nameOf(expected));
    await expect(top).toHaveText(GRADE);
    await expect(page.getByText("검사님의 생각 스타일")).toBeVisible();

    // 근거는 '왜 이 결과?' 하나에 접혀 있다(12/3 4묶음)
    const why = page.getByRole("button", { name: "왜 이 결과?" });
    await why.click();
    await expect(why).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#why-result")).toContainText("어떻게 골랐나요?");

    // 같은 링크를 다른 사람이 열어도 같은 결과
    const url = page.url();
    const topText = await top.innerText();
    const other = await browser.newContext();
    const p2 = await other.newPage();
    await p2.goto(url);
    await expect(p2.locator("#top-person")).toHaveText(topText);
    await expect(p2.getByText("검사님의 생각 스타일")).toBeVisible();
    await other.close();

    // 같은 탭에서 해시 없이 내 결과 주소로 오면 내 결과를 되살림(result-hash.spec.ts의 회귀 방지, 완주를 한 번만 하려고 여기서)
    await page.goto(`/result/${expected}/`);
    await expect(page).toHaveURL(url);
    await expect(top).toContainText(nameOf(expected));
    await expect(page.getByRole("button", { name: "결과 공유" })).toBeVisible();
    await expect(page.getByText("이 링크에는 답이 없어요")).toHaveCount(0);
    // 다른 철학자 주소는 되살리지 않고 '답이 없어요'
    const another = rank(answersBy(pick)).find((p) => p.id !== expected)!.id;
    await page.goto(`/result/${another}/`);
    await expect(page.getByRole("heading", { name: "이 링크에는 답이 없어요" })).toBeVisible();
    await expect(page).not.toHaveURL(/#r=/);
  });

  test("동률: 링크에 담긴 사람을 먼저, 동률 아닌 사람 주소는 1위로 옮김", mobileOnly, async ({ page }) => {
    const tie = findTie();
    test.skip(!tie, "지금 콘텐츠로는 동률이 나오는 답을 찾지 못함");
    const { answers, first, second, other } = tie!;
    await page.goto(resultUrl(second, answers));
    await expect(page.locator("#top-person")).toContainText(nameOf(second));
    await expect(page).toHaveURL(new RegExp(`/result/${second}/#`));
    // 결론 카드에는 한 줄, 고른 기준 설명은 '왜 이 결과?' 안(12/4 한 화면 맞추기)
    await expect(page.getByText(/점으로 같아요$/)).toContainText(nameOf(first));
    await page.getByRole("button", { name: "왜 이 결과?" }).click();
    await expect(page.locator("#why-result")).toContainText("이 결과 링크에 담긴 사람을 먼저");

    await page.goto(resultUrl(other, answers));
    await expect(page).toHaveURL(new RegExp(`/result/${first}/#`));
    await expect(page.locator("#top-person")).toContainText(nameOf(first));
  });

  test("예전 형식 링크(#a=…&n=…): 지금 문항을 모두 담았으면 닮은 사람 결과로, 문항 수가 다르면(옛 세트) 다시 계산할 수 없다는 안내", mobileOnly, async ({ page }) => {
    const answers = answersBy((i, n) => (i * 2) % n);
    const expected = rank(answers)[0].id;
    await page.goto(`/result/stoic/#a=${encodeAnswers(quiz, answers)}&n=${encodeURIComponent("민지")}`);
    await expect(page).toHaveURL(new RegExp(`/result/${expected}/#r=5`)); // 새 링크는 5판(12/4 29번째 문항 추가)
    await expect(page.getByText("민지님의 생각 스타일")).toBeVisible();

    await page.goto(`/result/stoic/#a=t1a.t2a.t3d&n=${encodeURIComponent("민지")}`);
    await expect(page.getByRole("heading", { level: 1, name: "이 결과 링크는 다시 계산할 수 없어요" })).toBeVisible();
  });

  test("29번째 문항을 더하기 전 4판·3판 링크(28문항) → 그때와 같은 철학자, 다른 주소로 열어도 4판 그대로 옮김", mobileOnly, async ({ page }) => {
    // main(28문항) 코드로 만든 실제 링크(src/lib/scoring/answers.test.ts의 fixtures와 같음): 프로이트 88점
    await page.goto("/result/sigmund-freud/#r=4oFOPNrt14crF8");
    await expect(page.locator("#top-person")).toContainText(nameOf("sigmund-freud"));
    await expect(page.locator("#top-person")).toContainText("88점");
    await page.goto("/result/stoic/#r=3F1KhX67G1s7os");
    await expect(page).toHaveURL(/\/result\/sigmund-freud\/#r=4oFOPNrt14crF8$/);
    await expect(page.locator("#top-person")).toContainText(nameOf("sigmund-freud"));
  });

  test("명단에서 빠진 철학자 링크 → 지금 명단의 닮은 사람으로, 답 없으면 안내", mobileOnly, async ({ page }) => {
    const gone = (removed as { id: string }[])[0].id;
    const answers = answersBy((i, n) => i % n);
    const expected = rank(answers)[0].id;
    await page.goto(resultUrl(gone, answers));
    await expect(page).toHaveURL(new RegExp(`/result/${expected}/#r=`));
    await expect(page.locator("#top-person")).toContainText(nameOf(expected));

    await page.goto(`/result/${gone}/`);
    await expect(page.getByRole("heading", { name: "철학자 명단이 바뀌었어요" })).toBeVisible();
  });

  test("공개 카드가 없는 철학자는 결과로 나오지 않는다: 그 사람 주소로 오면 후보 1위로 옮김", mobileOnly, async ({ page }) => {
    const hit = findNonCandidateTop();
    test.skip(!hit, "공개 카드가 없는 철학자가 1위가 되는 답을 찾지 못함(모두 후보)");
    await page.goto(resultUrl(hit!.gone, hit!.answers));
    await expect(page).toHaveURL(new RegExp(`/result/${hit!.expected}/#r=`));
    await expect(page.locator("#top-person")).toContainText(nameOf(hit!.expected));
  });

  test("답 코드가 있지만 풀 수 없는 링크(옛 문항 세트의 2판 등) → 다시 계산할 수 없다는 안내, 철학자를 결과처럼 보이지 않음", mobileOnly, async ({ page }) => {
    await page.goto("/result/schopenhauer/#r=2ZZWWRKIOfiDm5");
    await expect(page.getByRole("heading", { level: 1, name: "이 결과 링크는 다시 계산할 수 없어요" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: nameOf("schopenhauer") })).toHaveCount(0);
    await expect(page.getByText("답이 담겨 있지 않아")).toHaveCount(0);
    await page.getByRole("link", { name: "테스트 다시 하기" }).click();
    await expect(page).toHaveURL("/test/");
  });

  test("답이 없는 결과 링크 → '이 링크에는 답이 없어요' + 철학자 소개, 결과처럼 보이지 않음", mobileOnly, async ({ page }) => {
    await page.goto("/result/kant/");
    await expect(page.getByRole("heading", { name: "이 링크에는 답이 없어요" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: nameOf("kant") })).toBeVisible();
    await expect(page.getByText("성향 테스트 결과 · 가장 닮은 철학자")).toHaveCount(0);
    await page.getByRole("link", { name: "테스트 하기", exact: true }).click();
    await expect(page).toHaveURL("/test/");
  });
});
