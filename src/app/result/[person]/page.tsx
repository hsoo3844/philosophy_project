import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ResultView } from "@/components/test/ResultView";
import { getContent, publishedCards } from "@/lib/content/data";

type Props = { params: Promise<{ person: string }> };

export const dynamicParams = false;

/**
 * 결과는 '사람'(사용자 결정 2026-12-02). 가장 닮은 철학자마다 정적 페이지 1개.
 * 링크 미리보기는 사람 단위로 같고, 자세한 결과는 `#a=`(해시)로 다시 계산한다.
 */
export function generateStaticParams() {
  const c = getContent();
  // 예전(학파 결과 시절) 주소 /result/stoic/ 등도 만든다: 옛 링크의 답으로 다시 계산해 닮은 사람 주소로 옮기고,
  // 배포 때마다 덮어써져 엣지에 남은 옛 화면이 보이지 않게 한다.
  return [...c.philosophers.map((p) => ({ person: p.id })), ...c.schools.map((s) => ({ person: s.id }))];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { person } = await params;
  const c = getContent();
  const p = c.philosophers.find((x) => x.id === person);
  if (p) return { title: `나와 가장 닮은 철학자: ${p.name}`, description: `${p.intro}. 나는 어떤 철학자와 닮았을까?` };
  return c.schools.some((s) => s.id === person) ? { title: "성향 테스트 결과", robots: { index: false } } : {};
}

export default async function ResultPage({ params }: Props) {
  const { person } = await params;
  const content = getContent();
  const p = content.philosophers.find((x) => x.id === person);
  const legacySchool = p ? null : content.schools.find((s) => s.id === person);
  if (!p && !legacySchool) notFound();
  const published = new Set(publishedCards(content).map((c) => c.id));
  const cards = content.cards.map((c) => ({
    id: c.id,
    philosopher: c.philosopher,
    question: c.question,
    hook: published.has(c.id) ? c.hook : null,
  }));

  // 답이 없는 링크(공유 미리보기, 자바스크립트 꺼짐)에서 보이는 화면.
  const intro = p ? (
    <section>
      <p className="text-sm text-muted">성향 테스트 결과 · 가장 닮은 철학자</p>
      <h1 className="mt-1 text-3xl font-semibold">{p.name}</h1>
      <p className="mt-1 text-sm text-muted">{p.years}</p>
      <p className="mt-3 leading-relaxed">{p.intro}</p>
      <Link href="/test/" className="mt-6 inline-block rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-surface">
        나도 테스트 하기
      </Link>
    </section>
  ) : (
    <section>
      <p className="text-sm text-muted">성향 테스트 결과</p>
      <h1 className="mt-1 text-2xl font-semibold leading-snug">결과가 이제 &lsquo;닮은 철학자&rsquo;로 바뀌었어요</h1>
      <p className="mt-3 leading-relaxed text-muted">
        예전 결과 링크예요. 링크에 답이 담겨 있으면 잠시 뒤 닮은 철학자 결과로 옮겨 가요. 옮겨 가지 않으면 테스트를 다시
        해 주세요.
      </p>
      <Link href="/test/" className="mt-6 inline-block rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-surface">
        테스트 하기
      </Link>
    </section>
  );

  return (
    <Suspense fallback={intro}>
      <ResultView
        personId={p?.id ?? legacySchool!.id}
        test={content.test}
        schools={content.schools}
        philosophers={content.philosophers}
        cards={cards}
        fallback={intro}
      />
    </Suspense>
  );
}
