import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ResultView } from "@/components/test/ResultView";
import { getContent, philosopherById, publishedCards } from "@/lib/content/data";

type Props = { params: Promise<{ school: string }> };

export const dynamicParams = false;

/** 1위 계열마다 정적 페이지 1개. 링크 미리보기(OG)는 계열 단위로 같고, 자세한 결과는 `#a=`(해시)로 다시 계산한다. */
export function generateStaticParams() {
  return getContent().schools.map((s) => ({ school: s.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { school } = await params;
  const s = getContent().schools.find((x) => x.id === school);
  return s
    ? { title: `내 생각은 ${s.name} 쪽`, description: `${s.summary}. 같은 질문에 철학자들은 어떻게 답했을까?` }
    : {};
}

export default async function ResultPage({ params }: Props) {
  const { school: schoolId } = await params;
  const content = getContent();
  const school = content.schools.find((s) => s.id === schoolId);
  if (!school) notFound();
  const people = philosopherById(content);
  const published = new Set(publishedCards(content).map((c) => c.id));
  const cards = content.cards.map((c) => ({
    id: c.id,
    philosopher: c.philosopher,
    question: c.question,
    hook: published.has(c.id) ? c.hook : null,
  }));

  // 답이 없는 링크(공유 미리보기, 자바스크립트 꺼짐)에서 보이는 계열 소개.
  const intro = (
    <section>
      <p className="text-sm text-muted">사유 성향 테스트 결과</p>
      <h1 className="mt-1 text-3xl font-semibold">{school.name}</h1>
      <p className="mt-2 leading-relaxed">{school.summary}</p>
      <p className="mt-4 text-sm text-muted">
        이 계열의 철학자: {school.philosophers.map((id) => people.get(id)?.name).join(", ")}
      </p>
      <Link href="/test/" className="mt-6 inline-block rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-surface">
        나도 테스트 하기
      </Link>
    </section>
  );

  return (
    <Suspense fallback={intro}>
      <ResultView
        schoolId={school.id}
        test={content.test}
        schools={content.schools}
        philosophers={content.philosophers}
        cards={cards}
        fallback={intro}
      />
    </Suspense>
  );
}
