import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExplainProvider } from "@/components/explain/ExplainContext";
import { TrackQuestionView } from "@/components/TrackView";
import { QuestionDetail } from "@/components/question/QuestionDetail";
import { JsonLd } from "@/components/JsonLd";
import { findQuestion, getContent, philosopherById, publishedCards, visibleQuestionIds, visibleTopics } from "@/lib/content/data";
import { questionLd } from "@/lib/seo/jsonld";
import { DEFAULT_OG, pageMeta, questionDescription } from "@/lib/seo/meta";

type Props = { params: Promise<{ question: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  // 공개 카드가 없는 질문은 배포 빌드에서 페이지를 만들지 않는다(초안 미리보기에서는 만든다).
  return visibleTopics(getContent()).flatMap((t) => t.questions.map((q) => ({ question: q.id })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { question } = await params;
  const content = getContent();
  const found = findQuestion(content, question);
  if (!found) return {};
  const q = found.question;
  // 링크 미리보기 이미지: public/og/q/<id>.jpg (npm run og). 배포 기준 공개 질문만 그리므로, 초안뿐인 질문(초안 미리보기)은 기본 이미지.
  const og = visibleQuestionIds(content, false).has(q.id) ? { image: `/og/q/${q.id}.jpg` } : { image: DEFAULT_OG.image };
  return pageMeta({
    title: q.title,
    description: questionDescription(content, q),
    path: `/q/${q.id}/`,
    ...og,
    imageAlt: `${q.title} — ${q.axes.map((a) => a.name).join(" / ")}`,
  });
}

export default async function QuestionPage({ params }: Props) {
  const { question: questionId } = await params;
  const content = getContent();
  const found = findQuestion(content, questionId);
  if (!found) notFound();
  const { topic, question } = found;
  const people = philosopherById(content);
  const cards = publishedCards(content).filter((c) => c.question === question.id);
  // 탭에는 목록에 보이는 질문(공개 카드가 있는 질문)만, 지금 질문은 늘 남긴다
  const visibleIds = new Set(visibleTopics(content).flatMap((t) => t.questions.map((q) => q.id)));

  return (
    <ExplainProvider>
      <TrackQuestionView question={question.id} />
      <JsonLd data={questionLd(content, topic, question, questionDescription(content, question))} />
      <p className="text-sm text-muted">
        <Link href={`/topics/${topic.id}/`} className="hover:text-ink">
          {topic.name}
        </Link>{" "}
        ›
      </p>

      {/* 같은 대주제의 쟁점 탭 */}
      <nav aria-label={`${topic.name}의 질문`} className="-mx-4 mt-3 overflow-x-auto px-4">
        <ul className="flex gap-2">
          {topic.questions
            .filter((q) => q.id === question.id || visibleIds.has(q.id))
            .map((q, i) => (
            <li key={q.id}>
              <Link
                href={`/q/${q.id}/`}
                aria-current={q.id === question.id ? "page" : undefined}
                className="block whitespace-nowrap rounded-full border border-line px-4 py-2 text-sm text-muted aria-[current=page]:border-accent aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent"
              >
                질문 {i + 1}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-6">
        <QuestionDetail question={question} cards={cards} people={people} />
      </div>
    </ExplainProvider>
  );
}
