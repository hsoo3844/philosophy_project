import { CardSurface, type PersonRef } from "@/components/card/CardSurface";
import { SortNote } from "@/components/explain/SortNote";
import { QuestionViewCount } from "./QuestionViewCount";
import type { CardCorrection } from "@/lib/content/corrections";
import type { ConceptView } from "@/lib/concepts/marks";
import type { Card, Question } from "@/lib/content/schema";

type Props = {
  question: Question;
  /** 이 질문의 공개 카드. */
  cards: Card[];
  people: Map<string, PersonRef>;
  /** 카드 id → 그 카드의 정정 기록(카드 상세의 '고친 기록'). */
  corrections?: Record<string, CardCorrection[]>;
  /** 카드 id → 그 카드 본문에서 누를 수 있는 개념 풀이(src/lib/concepts/concepts.ts). */
  concepts?: Record<string, ConceptView[]>;
  /** 쟁점 페이지는 h1, 홈 팝업은 h2. */
  as?: "h1" | "h2";
};

/**
 * 질문 하나의 본문: 질문 → 어디서 갈리나 → 갈래별 철학자 카드.
 * 쟁점 페이지(/q/[id]/)와 홈 팝업(LazyQuestionDetail, 열 때 질문별 JSON을 받아 브라우저에서 그림)이 같이 쓴다. 한 화면에 여러 개가 있어도 id가 겹치지 않게 질문 id를 붙인다.
 */
export function QuestionDetail({ question, cards, people, corrections, concepts, as: Heading = "h1" }: Props) {
  // 제목 순서를 건너뛰지 않게: 질문이 h1이면 관점은 h2, h2면 h3
  const AxisHeading = Heading === "h1" ? "h2" : "h3";
  return (
    <>
      {/* 질문 열람 수(홈 질문 순서에 씀): 쟁점 페이지와 홈 팝업 모두 이 본문을 그릴 때 한 번 */}
      <QuestionViewCount id={question.id} />
      <Heading id={`q-${question.id}-title`} className="text-2xl font-bold leading-snug tracking-tight [text-wrap:balance] sm:text-3xl">
        {question.title}
      </Heading>

      {/* 관점 축 문장: 왜 이 철학자들이 맞서는지. 설명 가능성 원칙상 접지 않고 항상 보인다. */}
      <section aria-label="어디서 갈리나" className="mt-5 rounded-xl bg-accent-soft p-4">
        <p className="text-xs font-semibold text-accent">어디서 갈리나</p>
        <p className="mt-1 leading-relaxed">{question.divide}</p>
      </section>

      <div className="mt-8">
        <SortNote id={`sort-why-${question.id}`} />
      </div>

      <div className={`mt-4 grid gap-8 ${question.axes.length > 2 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
        {question.axes.map((axis) => (
          <section key={axis.id} aria-labelledby={`axis-${question.id}-${axis.id}`} className="min-w-0">
            <AxisHeading id={`axis-${question.id}-${axis.id}`} className="border-b-2 border-ink/80 pb-2 text-lg font-bold">
              {axis.name}
            </AxisHeading>
            <ul className="mt-4 space-y-4">
              {axis.philosophers.map((pid) => {
                const philosopher = people.get(pid)!;
                const card = cards.find((c) => c.axis === axis.id && c.philosopher === pid);
                return (
                  <li key={pid}>
                    {card ? (
                      <CardSurface
                        card={card}
                        philosopher={philosopher}
                        axis={axis}
                        corrections={corrections?.[card.id]}
                        concepts={concepts?.[card.id]}
                      />
                    ) : (
                      <div className="rounded-xl border border-dashed border-line p-5 text-sm text-muted">
                        {philosopher.name} 카드 준비 중
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
