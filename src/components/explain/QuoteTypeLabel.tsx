import type { Card } from "@/lib/content/schema";

const LABELS: Record<Card["quoteType"], { text: string; meaning: string }> = {
  direct: { text: "직접 인용", meaning: "굵은 한 줄이 철학자의 문장을 그대로 옮긴 것입니다" },
  paraphrase: { text: "의역", meaning: "굵은 한 줄은 철학자의 말을 뜻이 바뀌지 않게 풀어 쓴 것입니다. 원문 발췌는 그대로 옮겼습니다" },
  interpretation: { text: "해석", meaning: "굵은 한 줄은 철학자의 생각을 우리가 정리한 문장입니다. 원문 발췌는 그대로 옮겼습니다" },
};

/** 인용 수준 라벨. 후킹 문장이 철학자의 말인지 우리 해석인지 카드 표면에서 항상 보여준다. */
export function QuoteTypeLabel({ type }: { type: Card["quoteType"] }) {
  const label = LABELS[type];
  return (
    <span className="rounded-full border border-line px-2 py-0.5 text-xs text-muted">
      {label.text}
      <span className="sr-only">: {label.meaning}</span>
    </span>
  );
}

export function quoteTypeMeaning(type: Card["quoteType"]) {
  return LABELS[type].meaning;
}
