import { describe, expect, it } from "vitest";
import { findQuestion, publishedCards, showDrafts, visibleTopics } from "./data";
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
