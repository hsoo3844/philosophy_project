import { describe, expect, it } from "vitest";
import { publishedAskYou, publishedCrisis, publishedPractices, publishedToOpposite, resultGrowth } from "./data";
import { loadContent } from "./load";
import { askSchema, crisisSchema, practicesSchema, type Content } from "./schema";
import { validateContent } from "./validate";

const base = loadContent();
const card = base.cards.find((c) => c.status === "approved")!;
const who = card.philosopher;
const basis = { work: "책", locus: "1장" };
const practice = (id: string, status: "draft" | "approved") => ({
  id,
  title: `실천 ${id}`,
  how: `오늘 할 것 ${id}`,
  why: "이유",
  source: basis,
  quoteType: "interpretation" as const,
  limits: "놓친 것",
  status,
  ...(status === "approved" ? { reviewedAt: "2026-12-03" } : {}),
});

function withGrowth(): Content {
  return {
    ...base,
    practices: [{ thinker: who, items: [practice("a", "approved"), practice("b", "draft")] }],
    asks: [
      {
        thinker: who,
        askYou: [
          { id: "q1", question: "카드 있는 질문", cardId: card.id, basis, status: "approved", reviewedAt: "2026-12-03" },
          { id: "q2", question: "초안 질문", basis, status: "draft" },
        ],
        toOpposite: { text: "한마디", why: "이유", basis, quoteType: "paraphrase", status: "draft" },
      },
    ],
    crises: [{ thinker: who, age: "29세", title: "흔들림", story: "이야기", heldOnto: "생각", sources: [basis], status: "approved", reviewedAt: "2026-12-03" }],
  };
}

describe("성장 콘텐츠: 배포 빌드는 approved만", () => {
  const c = withGrowth();
  it("실천·질문은 approved 항목만, 초안 미리보기에서는 전부", () => {
    expect(publishedPractices(c, who, false).map((x) => x.id)).toEqual(["a"]);
    expect(publishedPractices(c, who, true).map((x) => x.id)).toEqual(["a", "b"]);
    expect(publishedAskYou(c, who, false).map((x) => x.id)).toEqual(["q1"]);
    expect(publishedAskYou(c, who, true)).toHaveLength(2);
  });

  it("건네는 한마디·흔들림은 그 항목이 approved일 때만", () => {
    expect(publishedToOpposite(c, who, false)).toBeNull();
    expect(publishedToOpposite(c, who, true)?.text).toBe("한마디");
    expect(publishedCrisis(c, who, false)?.title).toBe("흔들림");
  });

  it("질문의 카드는 공개 카드일 때만 링크", () => {
    expect(publishedAskYou(c, who, false)[0].cardHref).toBe(`/q/${card.question}/#${card.id}`);
    const draftCard = { ...c, cards: c.cards.map((x) => (x.id === card.id ? { ...x, status: "draft" as const } : x)) };
    expect(publishedAskYou(draftCard, who, false)[0].cardHref).toBeNull();
  });

  it("없는 철학자는 빈 값, resultGrowth는 비어 있는 사람을 뺀다", () => {
    const other = base.philosophers.find((p) => p.id !== who)!.id;
    expect(publishedPractices(c, other, false)).toEqual([]);
    expect(publishedCrisis(c, other, false)).toBeNull();
    expect(Object.keys(resultGrowth(c, [who, other], false))).toEqual([who]);
  });
});

describe("성장 콘텐츠: 스키마·검사", () => {
  it("approved에는 reviewedAt이 있어야 한다", () => {
    const bad = { thinker: who, items: [{ ...practice("a", "approved"), reviewedAt: undefined }] };
    expect(practicesSchema.safeParse(bad).success).toBe(false);
    expect(askSchema.safeParse({ thinker: who, askYou: [{ id: "q", question: "?", basis, status: "approved" }] }).success).toBe(false);
    expect(crisisSchema.safeParse({ ...withGrowth().crises[0], reviewedAt: null }).success).toBe(false);
  });

  it("글자 수·없는 카드·명단에 없는 철학자·파일 중복을 잡는다", () => {
    const c = withGrowth();
    const bad: Content = {
      ...c,
      practices: [
        { thinker: who, items: [{ ...practice("a", "draft"), title: "가".repeat(21), how: "나".repeat(141) }] },
        { thinker: who, items: [practice("z", "draft")] },
      ],
      asks: [{ thinker: "nobody", askYou: [{ id: "q", question: "다".repeat(61), cardId: "no-such-card", basis, status: "draft" }] }],
      crises: [{ ...c.crises[0], story: "라".repeat(321) }],
    };
    const { errors } = validateContent(bad);
    const has = (re: RegExp) => expect(errors.some((e) => re.test(e)), `${re}\n${errors.join("\n")}`).toBe(true);
    has(/practices\/.+\/a: title 21자 \(최대 20자\)/);
    has(/practices\/.+\/a: how 141자/);
    has(/practices: 철학자 .+의 파일이 둘 이상/);
    has(/ask\/nobody: 명단에 없는 철학자/);
    has(/ask\/nobody\/q: question 61자/);
    has(/ask\/nobody\/q: 없는 카드 no-such-card/);
    has(/crisis\/.+: story 321자/);
  });

  it("지금 콘텐츠는 오류 없음", () => {
    expect(validateContent(base).errors).toEqual([]);
  });
});
