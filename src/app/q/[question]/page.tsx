import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CardSurface } from "@/components/card/CardSurface";
import { ExplainProvider } from "@/components/explain/ExplainContext";
import { TrackQuestionView } from "@/components/TrackView";
import { SortNote } from "@/components/explain/SortNote";
import { findQuestion, getContent, philosopherById, publishedCards } from "@/lib/content/data";

type Props = { params: Promise<{ question: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getContent().topics.flatMap((t) => t.questions.map((q) => ({ question: q.id })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { question } = await params;
  const found = findQuestion(getContent(), question);
  return found ? { title: found.question.title, description: found.question.divide } : {};
}

export default async function QuestionPage({ params }: Props) {
  const { question: questionId } = await params;
  const content = getContent();
  const found = findQuestion(content, questionId);
  if (!found) notFound();
  const { topic, question } = found;
  const people = philosopherById(content);
  const cards = publishedCards(content).filter((c) => c.question === question.id);

  return (
    <ExplainProvider>
      <TrackQuestionView question={question.id} />
      <p className="text-sm text-muted">
        <Link href={`/topics/${topic.id}/`} className="hover:text-ink">
          {topic.name}
        </Link>{" "}
        ›
      </p>

      {/* 같은 대주제의 쟁점 탭 */}
      <nav aria-label={`${topic.name}의 질문`} className="-mx-4 mt-3 overflow-x-auto px-4">
        <ul className="flex gap-2">
          {topic.questions.map((q, i) => (
            <li key={q.id}>
              <Link
                href={`/q/${q.id}/`}
                aria-current={q.id === question.id ? "page" : undefined}
                className="block whitespace-nowrap rounded-full border border-line px-3 py-1 text-sm text-muted aria-[current=page]:border-accent aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent"
              >
                질문 {i + 1}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <h1 className="mt-6 text-2xl font-semibold leading-snug [text-wrap:balance]">{question.title}</h1>

      {/* 관점 축 문장: 왜 이 철학자들이 맞서는지. 설명 가능성 원칙상 접지 않고 항상 보인다. */}
      <section aria-label="어디서 갈리나" className="mt-5 rounded-xl bg-accent-soft p-4">
        <p className="text-xs font-semibold text-accent">어디서 갈리나</p>
        <p className="mt-1 leading-relaxed">{question.divide}</p>
      </section>

      <div className="mt-8">
        <SortNote />
      </div>

      <div className={`mt-4 grid gap-8 ${question.axes.length > 2 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
        {question.axes.map((axis) => {
          const axisCards = axis.philosophers.map((pid) => ({
            philosopher: people.get(pid)!,
            card: cards.find((c) => c.axis === axis.id && c.philosopher === pid),
          }));
          return (
            <section key={axis.id} aria-labelledby={`axis-${axis.id}`} className="min-w-0">
              <h2 id={`axis-${axis.id}`} className="border-b border-line pb-2 font-semibold">
                {axis.name}
              </h2>
              <ul className="mt-4 space-y-4">
                {axisCards.map(({ philosopher, card }) => (
                  <li key={philosopher.id}>
                    {card ? (
                      <CardSurface card={card} philosopher={philosopher} axis={axis} />
                    ) : (
                      <div className="rounded-xl border border-dashed border-line p-5 text-sm text-muted">
                        {philosopher.name} 카드 준비 중
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </ExplainProvider>
  );
}
