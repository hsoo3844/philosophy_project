import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import { questionLd, philosopherLd, ldString } from "./jsonld";
import { philosopherDescription, questionDescription, topicDescription } from "./meta";
import { sitemapEntries } from "./sitemap";

const c = loadContent();
const questions = c.topics.flatMap((t) => t.questions.map((q) => ({ topic: t, q })));

describe("설명 문장", () => {
  it("질문·대주제·철학자 페이지 설명이 서로 겹치지 않는다", () => {
    const all = [
      ...questions.map(({ q }) => questionDescription(c, q, false)),
      ...c.topics.map((t) => topicDescription(c, t, false)),
      ...c.philosophers.map((p) => philosopherDescription(c, p, false)),
    ];
    expect(new Set(all).size).toBe(all.length);
  });

  it("질문 설명은 '어디서 갈리나' 문장으로 시작한다", () => {
    for (const { q } of questions) expect(questionDescription(c, q, false).startsWith(q.divide)).toBe(true);
  });
});

describe("JSON-LD", () => {
  it("질문 페이지: 공개 카드마다 Quotation 하나, 인용문은 카드 발췌 그대로", () => {
    const { topic, q } = questions[0];
    const ld = questionLd(c, topic, q, "설명", false) as { "@graph": { hasPart: { text: string }[] }[] };
    const cards = c.cards.filter((x) => x.question === q.id && x.status === "approved");
    const parts = ld["@graph"][0].hasPart;
    expect(parts).toHaveLength(cards.length);
    expect(parts.map((p) => p.text).sort()).toEqual(cards.map((x) => x.excerpt.ko).sort());
  });

  it("철학자 페이지: Person이 있고 이름이 같다", () => {
    const p = c.philosophers[0];
    const ld = philosopherLd(c, p, "설명", false) as { "@graph": { "@type": string; name: string }[] };
    expect(ld["@graph"].find((x) => x["@type"] === "Person")?.name).toBe(p.name);
  });

  it("script 태그를 끊는 < 를 이스케이프한다", () => {
    expect(ldString({ text: "</script>" })).not.toContain("<");
  });
});

describe("사이트맵", () => {
  const entries = sitemapEntries(c);
  const paths = entries.map((e) => e.path);

  it("결과·어드민·의견·개인정보는 넣지 않는다", () => {
    expect(paths.some((p) => /^\/(result|admin|feedback|privacy)\//.test(p))).toBe(false);
  });

  it("승인 카드가 있는 질문은 모두 넣고, lastmod는 그 카드의 가장 늦은 승인일", () => {
    for (const { q } of questions) {
      const dates = c.cards.filter((x) => x.question === q.id && x.status === "approved").map((x) => x.reviewedAt!);
      const entry = entries.find((e) => e.path === `/q/${q.id}/`);
      if (dates.length === 0) expect(entry).toBeUndefined();
      else expect(entry?.lastModified).toBe(dates.sort().at(-1));
    }
  });

  it("정정 기록: 공개 대상 정정의 가장 늦은 날이 lastmod", () => {
    const shown = c.cards.find((x) => x.status === "approved")!.question;
    const withC = sitemapEntries(c, false, [
      { date: "2026-12-01", target: { type: "question", id: shown }, kinds: ["source"], summary: "s", reason: "report" },
    ]);
    expect(withC.find((e) => e.path === "/corrections/")?.lastModified).toBe("2026-12-01");
    expect(entries.find((e) => e.path === "/corrections/")).toEqual({ path: "/corrections/", lastModified: undefined });
  });

  it("주소가 겹치지 않는다", () => {
    expect(new Set(paths).size).toBe(paths.length);
  });
});
