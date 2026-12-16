import { schoolVerdict } from "../src/lib/verdict/verdict";
import type { Page } from "@playwright/test";
import { scoreTest } from "../src/lib/scoring/score";
import { thinkingStyle } from "../src/lib/scoring/style";
import { answersBy, content, nameOf, quiz, rank, resultUrl, schools } from "./content";
import { expect, expectShareRightBelowCard, fillNickname, markOwnResult, test, waitHydrated, mobileOnly } from "./fixtures";

/**
 * 회귀 방지:
 * - 결과 화면 위계(#81 → 12/3 4묶음): 결론 = 가장 닮은 철학자(h1) + 생각 스타일 바로, 펼침은 '왜 이 결과?' 하나, 비율 줄 전체 버튼
 * - 색 규칙(#85): 파랑은 링크·버튼·근거에만, 비활성 주요 버튼 대비
 * - 숨은 질문(#84): 공개 카드 없는 질문은 배포 빌드에 없음
 * - 의견 보내기 '새 질문 제안'(#83)
 */
const GRADE = /(아주 가까움|가까움|조금 가까움|조금 먼 편|먼 편) · \d+점/;
const answers = answersBy((i, n) => (i * 3 + 2) % n);
const top = rank(answers)[0].id;
const style = thinkingStyle(scoreTest(quiz, schools, answers), quiz, schools);
const schoolName = (id: string) => schools.find((s) => s.id === id)!.persona;

async function openResult(page: Page) {
  await markOwnResult(page);
  await page.goto(resultUrl(top, answers, "회귀"));
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await waitHydrated(page);
}

test.describe("결과 화면 위계(#81)", () => {
  test("h1 = 가장 닮은 철학자 이름 · 등급 · 점수, 다시 열어도 같은 결과", async ({ page, browser }) => {
    await openResult(page);
    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toHaveCount(1);
    await expect(h1).toContainText(nameOf(top));
    await expect(h1).toHaveText(GRADE);
    await expect(page.getByText("회귀님과 가장 닮은 철학자")).toBeVisible();

    const ctx = await browser.newContext();
    const p2 = await ctx.newPage();
    await p2.goto(page.url());
    await expect(p2.getByRole("heading", { level: 1 })).toHaveText(await h1.innerText());
    await ctx.close();
  });

  // 12/3 4묶음 재구성(사용자 요청): 생각 스타일은 제목·토글 없이 결론 카드 안에 바로, 근거는 '왜 이 결과?' 하나에 접음
  test("생각 스타일은 결론 카드 안에 바로 보이고(별명·한 줄·특징 줄), '이 스타일 자세히'는 없음", async ({ page }) => {
    await openResult(page);
    const card = page.locator("section").filter({ has: page.locator("#top-person") }).first();
    const main = schools.find((s) => s.id === style.main)!;
    // 12/16 단정형: '회귀님은 ○○형이다' + 한 문장 정의(옛 결 요약 줄 자리) + 장면 3줄 + 마지막 줄 + 자주 듣는 말
    const v = schoolVerdict(main.id)!;
    await expect(card).toContainText(`회귀님은 ${main.persona}이다`);
    await expect(card).toContainText(v.verdict);
    await expect(card).toContainText(v.heard[0]);
    await expect(card).not.toContainText(main.summary);
    for (const t of main.thinking) await expect(card).not.toContainText(t);
    // 12/16 사용자 결정: 결 라벨은 별명 한 벌. 이름(통제와 받아들임 등)은 결론 카드·막대에 나오지 않는다
    for (const s of schools) await expect(card).not.toContainText(`‘${s.name}’`);
    const lines = card.getByRole("list", { name: "내 생각의 특징" }).getByRole("listitem");
    await expect(lines).toHaveCount(4);
    for (const [i, t] of v.scenes.entries()) await expect(lines.nth(i)).toHaveText(t);
    await expect(lines.first()).toBeVisible();
    await expect(page.getByRole("button", { name: /이 스타일 자세히|왜 이 스타일/ })).toHaveCount(0);
    await expect(page.locator("#style-detail")).toHaveCount(0);
  });

  test("펼침은 '왜 이 결과?' 하나: 스타일 근거(%p)·고른 방법이 그 안에(가장 먼 사람 설명은 타일 아래, 12/16 B8), 막대는 밖 별도 섹션에 처음부터(12/7)", async ({ page }) => {
    await openResult(page);
    // 막대 섹션(줄마다 근거 펼침)은 사용자 12/7 결정으로 펼침 밖에 늘 보인다. 그 밖의 펼침은 '왜 이 결과?' 하나
    await expect(page.locator("main button[aria-expanded]:visible:not(#result-bars *)")).toHaveCount(1);
    const bars = page.locator("#result-bars");
    await expect(bars.getByRole("heading", { name: "생각의 결 비율" })).toBeVisible();
    await expect(bars.getByRole("list", { name: new RegExp(`${nameOf(top)}의 생각의 결 비율`) })).toBeVisible();
    const why = page.getByRole("button", { name: "이유", exact: true });
    // 결론 카드 길이는 결과 사람(별명·특징 줄)마다 달라 휴대폰 첫 화면 끝에 걸치기도 한다(12/4: 735~901px).
    // 특정 결과의 위치에 기대지 않도록, 스크롤해서 보이는지만 확인한다.
    await why.scrollIntoViewIfNeeded();
    await expect(why).toBeInViewport();
    const panel = page.locator("#why-result");
    await expect(panel).toBeHidden();
    await why.click();
    await expect(why).toHaveAttribute("aria-expanded", "true");
    await expect(panel).toBeVisible();
    await expect(panel).toContainText("%p");
    await expect(panel).toContainText("계산");
    await expect(panel).not.toContainText("비율과 방향이 가장 다른 사람");
    await expect(panel.getByRole("list", { name: /생각의 결 비율/ })).toHaveCount(0);
    // 다른 묶음(이 사람이 당신에게·비교)은 펼침 없는 링크 카드
    await expect(page.getByRole("button", { name: /^펼치기|더 보기/ })).toHaveCount(0);
  });

  test("다음 행동: 홈 이동 주요 버튼 하나(/#me=철학자) + 결론 아래 작은 링크, 공유는 보조", async ({ page }) => {
    await openResult(page);
    const cta = page.getByRole("region", { name: "질문 둘러보기" });
    const button = cta.getByRole("link", { name: "질문 카드 →" });
    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute("href", `/#me=${top}`);
    await expect(cta).toContainText(nameOf(top));
    // 홈 이동은 맨 아래 '다음 행동' 묶음의 주요 버튼 하나(12/3 4묶음), 공유도 같은 묶음, '홈으로' 같은 중복 없음
    const homeLinks = page.locator(`main a[href="/#me=${top}"]`);
    await expect(homeLinks).toHaveCount(1);
    // 결과 공유·이미지 저장은 결론 카드 바깥 바로 아래(12/7 사용자 요청), 아래 묶음은 '테스트 다시 하기'만(12/4 '테스트 공유' 삭제)
    await expectShareRightBelowCard(page);
    await expect(cta.getByRole("link", { name: "테스트 다시 하기" })).toBeVisible();
    await expect(page.getByRole("button", { name: "결과 공유" })).toHaveCount(1);
    await expect(page.getByRole("button", { name: "테스트 공유" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "이미지 저장" })).toHaveCount(1);
    await expect(page.getByRole("link", { name: "홈으로" })).toHaveCount(0);
    // 주요 버튼(채움)은 이것 하나: 공유 버튼은 채움이 아님
    await expect(page.locator("main .btn-primary")).toHaveCount(1);
    for (const name of ["결과 공유", "이미지 저장"]) {
      const bg = await page.getByRole("button", { name }).evaluate((el) => getComputedStyle(el).backgroundColor);
      const accent = await page.evaluate(() => {
        const probe = document.createElement("span");
        probe.style.backgroundColor = "var(--accent)";
        document.body.append(probe);
        const c = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return c;
      });
      expect(bg).not.toBe(accent);
    }
    await button.click();
    await expect(page).toHaveURL(new RegExp(`/#me=${top}$`));
  });

  test("4묶음: 결론 카드 → 이 사람이 당신에게 → 다른 철학자와 비교 → 다음 행동, 아래 묶음은 2열 링크 카드", async ({ page }) => {
    await openResult(page);
    const h2 = await page.locator("main h2:visible").allInnerTexts();
    expect(h2.slice(-2)).toEqual(["다른 철학자", "질문 둘러보기"]);
    // 12/7 사용자 결정: 막대 섹션 '생각의 결 비율'이 결론 카드 아래 따로 늘 보인다(제목 하나 더)
    expect(h2).toContain("생각의 결 비율");
    expect(h2.length).toBeLessThanOrEqual(4);
    // 비교 묶음: 그다음 2명 + 가장 먼 1명, 모두 철학자 페이지로 가는 링크(펼침 아님)
    const compare = page.getByRole("region", { name: "다른 철학자", exact: true });
    const tiles = compare.getByRole("link");
    await expect(tiles).toHaveCount(3);
    for (const t of await tiles.all()) {
      await expect(t).toHaveAttribute("href", /^\/philosophers\/[\w-]+\/$/);
      expect((await t.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    // 묶음 제목은 h3 하나씩(12/7: 카드마다 붙던 같은 라벨을 올림), 카드 안에는 라벨 없음
    await expect(compare.getByRole("heading", { level: 3 })).toHaveText(["다음으로 닮은 사람", "가장 먼 사람"]);
    await expect(compare.getByRole("list", { name: "다음으로 닮은 사람" }).getByRole("link")).toHaveCount(2);
    await expect(compare.getByRole("list", { name: "가장 먼 사람" }).getByRole("link")).toHaveCount(1);
    for (const t of await tiles.all()) await expect(t).not.toContainText(/다음으로 닮은 사람|가장 먼 사람/);
    await expect(compare).toContainText(GRADE);
    // 가장 먼 사람 설명(문장 그대로)은 그 타일 바로 아래, 같은 왼쪽 끝(12/16 사용자 결정, depth 점검 B8)
    const farBox = (await compare.getByRole("list", { name: "가장 먼 사람" }).getByRole("link").boundingBox())!;
    const note = compare.locator("#far-note");
    await expect(note).toContainText(/명 중 내 비율과 방향이 가장 다른 사람입니다/);
    const noteBox = (await note.boundingBox())!;
    expect(noteBox.y - (farBox.y + farBox.height)).toBeGreaterThanOrEqual(0);
    expect(noteBox.y - (farBox.y + farBox.height)).toBeLessThan(24);
    expect(Math.abs(noteBox.x - farBox.x)).toBeLessThan(2);
    // 모바일에서도 2열: 첫 두 카드가 같은 줄
    const [a, b] = await Promise.all([tiles.nth(0).boundingBox(), tiles.nth(1).boundingBox()]);
    expect(Math.abs(a!.y - b!.y)).toBeLessThan(2);
    expect(b!.x).toBeGreaterThan(a!.x + a!.width - 1);
    // 결과 화면에서 '남긴 생각'은 뺌(철학자 페이지에 있음)
    await expect(page.getByText(/남긴 생각/)).toHaveCount(0);
  });

  test("'계열별 비율' 목록은 없고, '나 vs 닮은 철학자' 막대가 근거를 품음: 1위 = 결론 계열, 나 = 파란 막대·그 사람 = 결 색 빗금, 줄을 열면 점수 준 내 답, Esc로 그 줄로", async ({ page }) => {
    await openResult(page);
    await expect(page.getByRole("heading", { name: /^계열별 비율/ })).toHaveCount(0);
    await page.getByRole("button", { name: "이유", exact: true }).click();
    const list = page.getByRole("list", { name: new RegExp(`${nameOf(top)}의 생각의 결 비율`) });
    // 줄 = 목록의 직속 항목(펼친 근거 안의 목록은 빼고)
    const rows = list.locator(":scope > li");
    await expect(rows).toHaveCount(schools.length);
    const first = rows.first().getByRole("button");
    await expect(first).toContainText(schoolName(style.main));
    await expect(first).toContainText(/[+−±]\d+%p/);
    await expect(first).toHaveAccessibleName(new RegExp(`${schoolName(style.main)}.*점수를 준 내 답`));
    // 줄마다 내 막대(파랑) 하나 + 그 사람 막대(그 사람 결 색) 하나
    await expect(list.locator(".bg-accent")).toHaveCount(schools.length);
    await expect(list.locator("[data-their-bar]")).toHaveCount(schools.length);
    await expect(rows.first().locator("[data-school] [data-their-bar]")).toHaveCount(1);
    expect((await first.boundingBox())!.height).toBeGreaterThanOrEqual(44);

    await first.click();
    await expect(first).toHaveAttribute("aria-expanded", "true");
    const panel = page.locator(`[id="${await first.getAttribute("aria-controls")}"]`);
    await expect(panel).toBeVisible();
    await expect(panel).toContainText(/점수를 준 내 답|점수를 준 답 없음/);
    // 한 번에 하나: 다른 줄을 열면 앞 줄은 닫힘
    const second = rows.nth(1).getByRole("button");
    await second.click();
    await expect(first).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("Escape");
    await expect(second).toHaveAttribute("aria-expanded", "false");
    await expect(second).toBeFocused();    // 줄 근거를 여닫아도 '왜 이 결과?' 묶음은 열린 채
    await expect(page.locator("#why-result")).toBeVisible();
  });
});

/** 계산된 글자색이 accent 토큰 색인지. */
async function isAccent(page: Page, sel: string) {
  return page.evaluate((sel) => {
    const probe = document.createElement("span");
    probe.style.color = "var(--accent)";
    document.body.append(probe);
    const accent = getComputedStyle(probe).color;
    probe.remove();
    const els = [...document.querySelectorAll<HTMLElement>(sel)];
    if (els.length === 0) throw new Error(`요소 없음: ${sel}`);
    return els.map((el) => getComputedStyle(el).color === accent);
  }, sel);
}

for (const scheme of ["light", "dark"] as const) {
  test.describe(`색 규칙(#85) · ${scheme === "light" ? "밝게" : "어둡게"}`, () => {
    test.use({ colorScheme: scheme });

    test("생각의 결 라벨은 파랑이 아님(링크·버튼이 아니라서), 카드 해시태그는 표면에 없음(12/4)", mobileOnly, async ({ page }) => {
      const card = content.cards.find((c) => c.status === "approved")!;
      await page.goto(`/q/${card.question}/`);
      await expect(page.locator("article").first()).toBeVisible();
      await expect(page.locator('ul[aria-label="키워드"]')).toHaveCount(0);

      // 홈 생각 스타일 팝업: '생각의 결 · ○○' 분류 라벨은 없고(사용자 12/9), 본문 글자는 파랑이 아님
      await page.goto("/");
      await waitHydrated(page);
      await page.getByRole("list", { name: /생각 스타일, 좌우로 넘기기/ }).getByRole("button").first().click();
      await expect(page.getByRole("dialog").getByRole("heading", { level: 3 }).first()).toBeVisible();
      await expect(page.getByRole("dialog").getByText(/생각의 결 · /)).toHaveCount(0);
      expect(await isAccent(page, "dialog[open] p")).not.toContain(true);
    });

    test("비활성 '다음' 버튼 글자 대비 4.5 이상", mobileOnly, async ({ page }) => {
      await page.goto("/test/#full");
      await waitHydrated(page);
      await (await fillNickname(page, "대비")).click();
      const next = page.getByRole("button", { name: "다음" });
      await expect(next).toBeDisabled();
      const ratio = await next.evaluate((el) => {
        const rgb = (c: string) => c.match(/[\d.]+/g)!.slice(0, 4).map(Number);
        const lum = ([r, g, b]: number[]) => {
          const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
          return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
        };
        // 배경이 투명하면 부모로 올라간다
        let node: Element | null = el;
        let bg = getComputedStyle(el).backgroundColor;
        while (node && (bg === "rgba(0, 0, 0, 0)" || bg === "transparent")) {
          node = node.parentElement;
          bg = node ? getComputedStyle(node).backgroundColor : "rgb(255, 255, 255)";
        }
        const s = getComputedStyle(el);
        const opacity = Number(s.opacity);
        const fg = rgb(s.color);
        const b = rgb(bg);
        // opacity가 있으면 글자색을 배경과 섞어 계산
        const mixed = fg.slice(0, 3).map((v, i) => v * opacity + b[i] * (1 - opacity));
        const [l1, l2] = [lum(mixed), lum(b)].sort((x, y) => y - x);
        return (l1 + 0.05) / (l2 + 0.05);
      });
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    });
  });
}

test.describe("숨은 질문(#84)", () => {
  const hidden = content.topics
    .flatMap((t) => t.questions)
    .filter((q) => !content.cards.some((c) => c.question === q.id && c.status === "approved"));

  // 콘텐츠에서 공개 카드가 없는 질문을 찾아 검사한다(하드코딩하지 않음). 모두 공개면 건너뛴다.
  // 숨김 규칙 자체는 단위 테스트(src/lib/content/data.test.ts)가 픽스처로, 빌드 결과는 check:built가 지킨다.
  const q = hidden[0];
  const person = q?.axes.flatMap((a) => a.philosophers)[0];
  test("공개 카드가 없는 질문은 배포 빌드에서 404, 철학자 페이지에도 안 나옴", async ({ page, errors }) => {
    test.skip(!q, "공개 카드가 없는 질문이 지금 없음(모두 승인됨)");
    const res = await page.goto(`/q/${q!.id}/`);
    expect(res?.status()).toBe(404);
    errors.splice(0, errors.length, ...errors.filter((e) => !/Failed to load resource.*404/.test(e)));

    await page.goto(`/philosophers/${person}/`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("main")).not.toContainText(q!.title);
    await expect(page.locator(`a[href^="/q/${q!.id}/"]`)).toHaveCount(0);
  });
});

test.describe("의견 보내기 · 새 질문 제안(#83)", () => {
  test("고르면 안내 문구가 바뀌고, 보낼 때 그 영역이 담김", async ({ page }) => {
    let sent: { body?: string; page?: string } | null = null;
    await page.route("**/api/feedback", async (route) => {
      sent = route.request().postDataJSON();
      await route.fulfill({ status: 201, json: { ok: true } });
    });
    await page.goto("/feedback/");
    await waitHydrated(page);
    const body = page.getByLabel("의견", { exact: true });
    const before = await body.getAttribute("placeholder");
    await page.getByRole("combobox", { name: /^화면/ }).selectOption({ label: "새 질문 제안" });
    await expect(body).not.toHaveAttribute("placeholder", before!);
    await expect(body).toHaveAccessibleDescription(/^(?!불편한 점, 틀린 내용)/);
    await body.fill("이별한 사람에게 다시 연락해도 될까?");
    await page.getByRole("button", { name: "보내기" }).click();
    await expect(page.getByRole("heading", { name: "보냈습니다" })).toBeVisible();
    expect(sent).toMatchObject({ page: "area:idea", body: "이별한 사람에게 다시 연락해도 될까?" });
  });
});

test.describe("결과 이미지 저장(스토리 9:16, 결론 카드 구성)", () => {
  test("데스크톱: 누르면 기기에서 만든 PNG를 내려받고, 오류 안내가 없음(서버로 보내지 않음)", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "휴대폰은 공유 창을 띄움");
    const requests: { method: string; url: string; body: string }[] = [];
    await openResult(page);
    page.on("request", (r) => requests.push({ method: r.method(), url: decodeURIComponent(r.url()), body: r.postData() ?? "" }));
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "이미지 저장" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe(`galimgil-${nameOf(top)}.png`);
    await expect(page.getByRole("button", { name: "저장됨" })).toBeVisible();
    await expect(page.getByText("이미지를 만들지 못했어요")).toHaveCount(0);
    // 닉네임이 담긴 이미지가 바깥으로 나가지 않는다: 보내는 요청(POST 등)도, 닉네임이 담긴 요청도 없음.
    // 예외는 하루 합계 카운터(결정 9-c) 하나: 이름만 담은 {"name":"image_save"}
    const count = requests.filter((r) => r.method === "POST" && new URL(r.url).pathname === "/api/count");
    expect(count.map((r) => r.body)).toEqual(['{"name":"image_save"}']);
    expect(requests.filter((r) => !count.includes(r) && (!["GET", "HEAD"].includes(r.method) || r.url.includes("회귀") || r.body.includes("회귀")))).toEqual([]);
  });
});

test.describe("응원 한 문장(content/cheer.json)", () => {
  test("승인된 그 철학자 문장이 있으면 그것 + 인용 수준, 없으면 생각의 결 공통 문장. 근거는 '왜 이 결과?' 안에 한 줄", async ({ page }) => {
    await openResult(page);
    const card = page.locator("section").filter({ has: page.locator("#top-person") }).first();
    const cheer = (content.cheers ?? []).find((c) => c.thinker === top && c.status === "approved");
    const main = schools.find((s) => s.id === style.main)!;
    await page.getByRole("button", { name: "이유", exact: true }).click();
    if (cheer) {
      await expect(card).toContainText(cheer.text.replace(/\*\*/g, ""));
      await expect(page.locator("#why-result")).toContainText(cheer.basis.work);
    } else {
      await expect(card).toContainText(main.strength.replace(/\*\*/g, ""));
      await expect(page.locator("#why-result")).toContainText("결의 공통 설명");
      // 초안 문장은 배포 화면에 나오지 않음
      const draft = (content.cheers ?? []).find((c) => c.thinker === top);
      if (draft) await expect(page.getByText(draft.text)).toHaveCount(0);
    }
  });
});
