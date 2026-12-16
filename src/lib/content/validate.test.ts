import { describe, expect, it } from "vitest";
import { loadContent, visibleCards } from "./load";
import { cardSchema } from "./schema";
import { charCount, isDirectQuote, MAX_CARDS_PER_PHILOSOPHER, validateContent } from "./validate";

const content = loadContent();
// 카드가 늘어도 같은 카드로 시험하도록 id로 고른다(아래 '없는 관점 축' 검사가 에픽테토스 카드를 전제한다).
const sample = content.cards.find((c) => c.id === "anxiety-control-marcus-aurelius")!;

describe("content/", () => {
  it("현재 콘텐츠는 오류가 없다", () => {
    expect(validateContent(content).errors).toEqual([]);
  });

  it("approved가 아닌 카드는 사이트에 나오지 않는다", () => {
    expect(visibleCards(content).every((c) => c.status === "approved")).toBe(true);
    expect(visibleCards({ ...content, cards: [{ ...sample, status: "draft" }] })).toEqual([]);
  });
});

describe("카드 검사", () => {
  it("approved인데 검수일이 없으면 스키마에서 거부", () => {
    expect(cardSchema.safeParse({ ...sample, status: "approved", reviewedAt: null }).success).toBe(false);
    expect(cardSchema.safeParse({ ...sample, status: "approved", reviewedAt: "2026-12-10" }).success).toBe(true);
  });

  it("글자 수 초과, 없는 관점 축, 잘못된 id를 잡는다", () => {
    const bad = { ...sample, id: "wrong-id", axis: "amor-fati", hook: "가".repeat(26) };
    const { errors } = validateContent({ ...content, cards: [bad] });
    expect(errors.some((e) => e.includes("hook 26자"))).toBe(true);
    expect(errors.some((e) => e.includes("관점 축 amor-fati에 없는 철학자 marcus-aurelius"))).toBe(true);
    expect(errors.some((e) => e.includes("id는"))).toBe(true);
  });

  it("한 철학자의 카드가 상한을 넘으면 오류", () => {
    const max = MAX_CARDS_PER_PHILOSOPHER;
    const over = Array.from({ length: max + 1 }, (_, i) => ({ ...sample, id: `${sample.id}-${i}` }));
    const { errors } = validateContent({ ...content, cards: over });
    expect(errors.some((e) => e.includes(`카드 ${max + 1}장 (최대 ${max}장)`))).toBe(true);
  });

  it("한글 글자 수를 1자씩 센다", () => {
    // 띄어쓰기 포함: 내·␣·것·이·␣·아·닌·␣·일
    expect(charCount("내 것이 아닌 일")).toBe(9);
  });
});

describe("철학자 성향 검사", () => {
  it("성향 합이 10이 아니거나, school이 가장 높은 계열이 아니면 오류", () => {
    const p = content.philosophers.find((x) => x.id === "marcus-aurelius")!;
    const bad: (typeof p)[] = [
      { ...p, profile: { stoic: 9 } },
      { ...p, profile: { stoic: 4, taoist: 6 } },
    ];
    for (const b of bad) {
      const { errors } = validateContent({ ...content, philosophers: content.philosophers.map((x) => (x.id === p.id ? b : x)) });
      expect(errors.some((e) => e.startsWith("철학자 marcus-aurelius: 성향") || e.includes("가장 높은 계열이 아님"))).toBe(true);
    }
  });
});

describe("테스트 균형 검사", () => {
  it("한 계열만 고를 기회가 많으면 오류", () => {
    // 모든 문항의 첫 선택지를 stoic(통제와 받아들임) +2로 바꾼다 → 그 결의 최대 점수가 평균보다 크게 높아진다.
    const skewed = {
      ...content,
      test: {
        questions: content.test.questions.map((q) => ({
          ...q,
          options: q.options.map((o, i) => (i === 0 ? { ...o, scores: { stoic: 2 as const } } : o)),
        })),
      },
    };
    const { errors } = validateContent(skewed);
    expect(errors.some((e) => e.startsWith("테스트 균형: 통제와 받아들임"))).toBe(true);
  });
});

describe("직접 인용 판정(외부 감사 2026-12-03)", () => {
  it("원문 번역을 줄이기만 했으면 직접 인용, 말을 바꿨으면 아님", () => {
    expect(isDirectQuote("캐묻지 않는 삶은 살 가치가 없다", "캐묻지 않는 삶은 사람에게 살 가치가 없다.")).toBe(true);
    expect(isDirectQuote("큰 그릇은 늦게 이루어진다", "큰 네모는 모서리가 없고, 큰 그릇은 늦게 이루어지며")).toBe(true);
    expect(isDirectQuote("사랑은 받기보다 하는 데 있다", "우정은 사랑받는 것보다 사랑하는 데 있는 것 같다.")).toBe(false);
  });
});
