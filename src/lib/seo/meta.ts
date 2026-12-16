import type { Metadata } from "next";
import { publishedCards, visibleTopics } from "@/lib/content/data";
import type { Content, Philosopher, Question, Topic } from "@/lib/content/schema";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

/** 사이트 기본 링크 미리보기(npm run og가 그린 public/og/default.jpg). */
export const DEFAULT_OG = { image: "/og/default.jpg", imageAlt: `${SITE_NAME} · ${SITE_TAGLINE}` };

/**
 * 페이지별 metadata(제목·설명·링크 미리보기·정식 주소)를 한 모양으로 만든다.
 *
 * Next.js는 하위 페이지가 openGraph를 주면 레이아웃의 openGraph를 통째로 바꾼다(필드별로 합치지 않는다).
 * 그래서 siteName·locale·type을 여기서 매번 다시 넣는다.
 */
export function pageMeta({
  title,
  description,
  path,
  image,
  imageAlt,
}: {
  title: string;
  description: string;
  /** 사이트 안 경로. 끝은 / (trailingSlash). */
  path: string;
  /** public/ 아래 1200×630 이미지 경로. */
  image: string;
  imageAlt: string;
}): Metadata {
  const images = [{ url: image, width: 1200, height: 630, alt: imageAlt }];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", locale: "ko_KR", siteName: SITE_NAME, url: path, title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

/** 질문 페이지의 공개 카드에 나오는 철학자 id(화면의 갈래 순서대로, 중복 없이). */
export function questionPeopleIds(content: Content, question: Question, drafts?: boolean) {
  const published = new Set(
    publishedCards(content, drafts)
      .filter((c) => c.question === question.id)
      .map((c) => c.philosopher),
  );
  return [...new Set(question.axes.flatMap((a) => a.philosophers))].filter((id) => published.has(id));
}

/** 질문 페이지 설명: 어디서 갈리나 문장 + 나오는 철학자. */
export function questionDescription(content: Content, question: Question, drafts?: boolean) {
  const names = new Map(content.philosophers.map((p) => [p.id, p.name]));
  const people = questionPeopleIds(content, question, drafts).map((id) => names.get(id) ?? id);
  return people.length
    ? `${question.divide} ${people.join("·")}의 관점을 원문 출처와 함께 나란히 비교합니다.`
    : question.divide;
}

/** 대주제 페이지 설명: 질문 수와 앞의 질문 두 개. */
export function topicDescription(content: Content, topic: Topic, drafts?: boolean) {
  const questions = visibleTopics(content, drafts).find((t) => t.id === topic.id)?.questions ?? [];
  if (questions.length === 0) return `${topic.name}에 대한 질문을 준비하고 있습니다.`;
  const sample = questions
    .slice(0, 2)
    .map((q) => `‘${q.title}’`)
    .join(", ");
  const more = questions.length > 2 ? " 등" : "";
  return `${topic.name}에 대한 질문 ${questions.length}개: ${sample}${more}. 철학자들의 답이 어디서 갈리는지 나란히 비교합니다.`;
}

/** 이 철학자의 공개 카드가 있는 질문 수. */
export function philosopherQuestionCount(content: Content, p: Philosopher, drafts?: boolean) {
  return new Set(
    publishedCards(content, drafts)
      .filter((c) => c.philosopher === p.id)
      .map((c) => c.question),
  ).size;
}

/** 철학자 페이지 설명. 결과 페이지('나와 가장 닮은 철학자')와 겹치지 않게 연대·생각의 결·답한 질문 수를 넣는다. */
export function philosopherDescription(content: Content, p: Philosopher, drafts?: boolean) {
  const school = content.schools.find((s) => s.id === p.school);
  const n = philosopherQuestionCount(content, p, drafts);
  const head = `${p.name}(${p.years}${school ? `, 생각의 결 ${school.persona}` : ""}): ${p.intro}.`;
  const tail =
    n > 0 ? ` 일상 질문 ${n}개에 대한 관점과 남긴 생각 3가지를 출처와 함께 봅니다.` : " 남긴 생각 3가지를 출처와 함께 봅니다.";
  return head + tail;
}
