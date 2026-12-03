import { describe, expect, it } from "vitest";
import { cheerLine, findQuestion, publishedCards, resultCandidates, showDrafts, visibleTopics } from "./data";
import { loadContent } from "./load";

const content = loadContent();
const draft = { ...content.cards[0], status: "draft" as const };
const approved = { ...content.cards[0], id: "x", status: "approved" as const, reviewedAt: "2026-12-10" };

describe("publishedCards", () => {
  it("배포 빌드는 approved만", () => {
    expect(publishedCards({ ...content, cards: [draft, approved] }, false).map((c) => c.id)).toEqual(["x"]);
  });
  it("개발·미리보기에서는 초안도 보인다", () => {
    expect(publishedCards({ ...content, cards: [draft, approved] }, true)).toHaveLength(2);
  });
});

describe("showDrafts", () => {
  it("개발 서버 또는 SHOW_DRAFTS=1일 때만", () => {
    expect(showDrafts({ NODE_ENV: "production" } as NodeJS.ProcessEnv)).toBe(false);
    expect(showDrafts({ NODE_ENV: "development" } as NodeJS.ProcessEnv)).toBe(true);
    expect(showDrafts({ NODE_ENV: "production", SHOW_DRAFTS: "1" } as NodeJS.ProcessEnv)).toBe(true);
  });
});

describe("visibleTopics", () => {
  it("공개 카드가 없는 질문은 배포 목록에서 빠지고, 초안 미리보기에서는 보인다", () => {
    // 첫 질문의 카드를 모두 초안으로 바꾼 콘텐츠
    const q = content.topics[0].questions[0];
    const c = { ...content, cards: content.cards.map((k) => (k.question === q.id ? { ...k, status: "draft" as const } : k)) };
    const ids = (drafts: boolean) => visibleTopics(c, drafts).flatMap((t) => t.questions.map((x) => x.id));
    expect(ids(false)).not.toContain(q.id);
    expect(ids(true)).toContain(q.id);
    expect(visibleTopics(c, false).every((t) => t.questions.length > 0)).toBe(true);
  });
});

describe("findQuestion", () => {
  it("쟁점이 속한 대주제를 함께 찾는다", () => {
    expect(findQuestion(content, "anxiety-control")?.topic.id).toBe("anxiety");
    expect(findQuestion(content, "nope")).toBeUndefined();
  });
});

describe("resultCandidates", () => {
  const c = loadContent();
  it("배포 빌드: 공개 카드가 한 장 이상인 철학자만", () => {
    const approved = new Set(c.cards.filter((x) => x.status === "approved").map((x) => x.philosopher));
    const ids = resultCandidates(c, false).map((p) => p.id);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(approved.has(id)).toBe(true);
    for (const p of c.philosophers) if (approved.has(p.id)) expect(ids).toContain(p.id);
  });

  it("카드가 승인되면 후보로 돌아오고, 초안 미리보기에서는 초안 카드도 센다", () => {
    const fake = {
      ...c,
      philosophers: [c.philosophers[0], c.philosophers[1]],
      cards: [
        { ...c.cards[0], philosopher: c.philosophers[0].id, status: "approved" as const },
        { ...c.cards[1], philosopher: c.philosophers[1].id, status: "draft" as const },
      ],
    };
    expect(resultCandidates(fake, false).map((p) => p.id)).toEqual([c.philosophers[0].id]);
    expect(resultCandidates(fake, true).map((p) => p.id)).toEqual([c.philosophers[0].id, c.philosophers[1].id]);
    fake.cards[1] = { ...fake.cards[1], status: "approved" as const };
    expect(resultCandidates(fake, false)).toHaveLength(2);
  });
});

describe("cheerLine(철학자별 응원 한 문장)", () => {
  const base = { thinker: content.philosophers[0].id, text: "시험 문장이라고 그는 봤어요.", basis: { work: "책", locus: "1장" }, quoteType: "paraphrase" as const };
  it("배포 빌드는 approved만, 없으면 null(결 공통 문장으로)", () => {
    const draftC = { ...content, cheers: [{ ...base, status: "draft" as const, reviewedAt: null }] };
    const okC = { ...content, cheers: [{ ...base, status: "approved" as const, reviewedAt: "2026-12-03" }] };
    expect(cheerLine(draftC, base.thinker, false)).toBeNull();
    expect(cheerLine(draftC, base.thinker, true)?.text).toBe(base.text);
    expect(cheerLine(okC, base.thinker, false)?.text).toBe(base.text);
    expect(cheerLine({ ...content, cheers: undefined }, base.thinker, true)).toBeNull();
  });
  it("모든 철학자에게 응원 문장이 하나씩 있다", () => {
    const ids = (content.cheers ?? []).map((x) => x.thinker).sort();
    expect(ids).toEqual(content.philosophers.map((p) => p.id).sort());
  });
});
