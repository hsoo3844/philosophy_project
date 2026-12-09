import { describe, expect, it } from "vitest";
import { sitemapEntries } from "@/lib/seo/sitemap";
import { loadContent } from "./load";
import { mythHref } from "./myth-labels";
import { mythSchema, type Myth } from "./myths";
import { loadMyths, mythLinks, publishedMyths, validateMyths } from "./myths-data";

const c = loadContent();
const real = loadMyths();

const base: Myth = {
  id: "t-myth",
  philosopher: "nietzsche", // 프로토타입 명단(people/active.ts)에 있는 사람이어야 공개 항목이 된다
  claim: "시험 문장",
  verdict: "distorted",
  summary: "요약",
  quote: { text: "τι", lang: "grc", ko: "무엇", where: "어딘가" },
  meaning: "뜻",
  sources: [{ label: "자료", url: "https://example.com/" }],
  cards: [],
  checkedAt: "2026-12-07",
  status: "draft",
  reviewedAt: null,
};

describe("'그 말, 진짜?' 콘텐츠(content/myths.json)", () => {
  it("실제 파일이 스키마와 검사를 통과한다", () => {
    expect(real.length).toBeGreaterThan(0);
    expect(validateMyths(c, real)).toEqual([]);
  });

  it("approved는 검수일이 있어야 하고, '다른 사람 말'만 speaker를 적는다", () => {
    expect(mythSchema.safeParse({ ...base, status: "approved" }).success).toBe(false);
    expect(mythSchema.safeParse({ ...base, status: "approved", reviewedAt: "2026-12-07" }).success).toBe(true);
    expect(mythSchema.safeParse({ ...base, verdict: "other" }).success).toBe(false);
    expect(mythSchema.safeParse({ ...base, verdict: "other", speaker: "누군가" }).success).toBe(true);
    expect(mythSchema.safeParse({ ...base, speaker: "누군가" }).success).toBe(false);
  });

  it("없는 철학자·카드, 다른 사람의 카드, 긴 글, id 중복을 잡는다", () => {
    const errors = validateMyths(c, [
      { ...base, philosopher: "nobody" },
      { ...base, id: "b", cards: ["no-such-card", "life-death-plato"] },
      { ...base, id: "c", claim: "가".repeat(81) },
      { ...base, id: "c" },
    ]);
    expect(errors.join("\n")).toMatch(/명단에 없는 철학자 nobody/);
    expect(errors.join("\n")).toMatch(/없는 카드 no-such-card/);
    expect(errors.join("\n")).toMatch(/life-death-plato는 nietzsche의 카드가 아님/);
    expect(errors.join("\n")).toMatch(/claim 81자/);
    expect(errors.join("\n")).toMatch(/c: id 중복/);
  });

  it("배포 기준은 approved만, 미리보기는 전부", () => {
    const list = [base, { ...base, id: "ok", status: "approved" as const, reviewedAt: "2026-12-07" }];
    expect(publishedMyths(list, false).map((m) => m.id)).toEqual(["ok"]);
    expect(publishedMyths(list, true)).toHaveLength(2);
  });

  it("함께 보기: 공개 카드는 질문 페이지의 그 카드로, 마지막은 철학자 페이지", () => {
    const card = c.cards.find((k) => k.philosopher === "nietzsche" && k.status === "approved")!;
    const links = mythLinks(c, { ...base, cards: [card.id] }, false);
    expect(links[0]).toMatchObject({ href: `/q/${card.question}/#${card.id}`, label: card.hook });
    expect(links.at(-1)?.href).toBe("/philosophers/nietzsche/");
  });

  it("사이트맵: 공개 항목이 없으면 /myths/도 없고, 있으면 목록·항목이 검수일과 함께", () => {
    expect(sitemapEntries(c, false, [], [base]).some((e) => e.path.startsWith("/myths/"))).toBe(false);
    const ok = { ...base, id: "ok", status: "approved" as const, reviewedAt: "2026-12-08" };
    const entries = sitemapEntries(c, false, [], [base, ok]);
    expect(entries.filter((e) => e.path.startsWith("/myths/"))).toEqual([
      { path: "/myths/", lastModified: "2026-12-08" },
      { path: mythHref("ok"), lastModified: "2026-12-08" },
    ]);
  });
});
