import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar/Avatar";
import { ProfileBars } from "@/components/ProfileBars";
import { ResultView } from "@/components/test/ResultView";
import { josa } from "@/lib/ko/josa";
import { getContent, publishedCards } from "@/lib/content/data";
// 명단에서 빠진 철학자(2026-12-02, 61 → 32명). 이미 공유된 결과 링크가 404가 되지 않게 예전 주소로 남긴다.
import removed from "../../../../content/_excluded/philosophers.json";

const removedIds = (removed as { id: string }[]).map((x) => x.id);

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
  // 명단에서 빠진 철학자 주소도 같은 방식으로 남긴다.
  return [...c.philosophers.map((p) => ({ person: p.id })), ...[...c.schools.map((s) => s.id), ...removedIds].map((person) => ({ person }))];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { person } = await params;
  const c = getContent();
  const p = c.philosophers.find((x) => x.id === person);
  if (p) {
    const title = `나와 가장 닮은 철학자: ${p.name}`;
    const description = `${p.intro}. 나는 어떤 철학자와 닮았을까?`;
    return { title, description, openGraph: { title, description, images: [`/og/${p.id}.jpg`] } };
  }
  return c.schools.some((s) => s.id === person) || removedIds.includes(person)
    ? { title: "성향 테스트 결과", robots: { index: false } }
    : {};
}

export default async function ResultPage({ params }: Props) {
  const { person } = await params;
  const content = getContent();
  const p = content.philosophers.find((x) => x.id === person);
  const legacyId = p ? null : (content.schools.find((s) => s.id === person)?.id ?? removedIds.find((x) => x === person));
  if (!p && !legacyId) notFound();
  const published = new Set(publishedCards(content).map((c) => c.id));
  const cards = content.cards.map((c) => ({
    id: c.id,
    philosopher: c.philosopher,
    question: c.question,
    hook: published.has(c.id) ? c.hook : null,
  }));

  // 답이 없는 링크(공유 미리보기, 자바스크립트 꺼짐)에서 보이는 화면.
  const school = p ? content.schools.find((x) => x.id === p.school) : null;
  const intro = p ? (
    <div className="space-y-8">
      <section className="flex items-center gap-4">
        <Avatar id={p.id} name={p.name} size={96} />
        <div>
          <p className="text-sm text-muted">성향 테스트 결과 · 가장 닮은 철학자</p>
          <h1 className="mt-1 text-3xl font-semibold">{p.name}</h1>
          <p className="mt-1 text-sm text-muted">
            {p.years}
            {school && ` · ${school.name} 계열`}
          </p>
        </div>
      </section>
      <p className="leading-relaxed">{p.intro}</p>
      <section>
        <h2 className="text-xs font-semibold text-muted">{josa(p.name, "이")} 남긴 생각</h2>
        <ul className="mt-1.5 space-y-1">
          {p.ideas.map((idea) => (
            <li key={idea} className="flex gap-2 leading-relaxed">
              <span aria-hidden className="text-accent">
                “
              </span>
              {idea}
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-xl border border-line bg-surface p-5">
        <h2 className="text-sm font-semibold">생각의 성향</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">{p.profileNote}</p>
        <div className="mt-4">
          <ProfileBars schools={content.schools} profile={p.profile} label={p.name} />
        </div>
      </section>
      <section className="rounded-xl bg-accent-soft p-5">
        <p className="text-sm leading-relaxed">
          이 링크에는 테스트 답이 담겨 있지 않아 철학자 소개만 보여요. 테스트를 하면 나와 얼마나, 왜 닮았는지와 나의
          생각 스타일을 볼 수 있어요.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Link href="/test/" className="inline-block rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-surface">
            나도 테스트 하기
          </Link>
          <Link href={`/philosophers/${p.id}/`} className="text-sm text-muted underline underline-offset-4 hover:text-ink">
            {p.name} 더 알아보기
          </Link>
        </div>
      </section>
    </div>
  ) : (
    <section>
      <p className="text-sm text-muted">성향 테스트 결과</p>
      <h1 className="mt-1 text-2xl font-semibold leading-snug">철학자 명단이 바뀌었어요</h1>
      <p className="mt-3 leading-relaxed text-muted">
        예전 결과 링크예요. 링크에 답이 담겨 있으면 지금 명단에서 닮은 철학자를 다시 찾아 옮겨 가요. 옮겨 가지 않으면
        테스트를 다시 해 주세요.
      </p>
      <Link href="/test/" className="mt-6 inline-block rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-surface">
        테스트 하기
      </Link>
    </section>
  );

  return (
    <Suspense fallback={intro}>
      <ResultView
        personId={p?.id ?? legacyId!}
        test={content.test}
        schools={content.schools}
        philosophers={content.philosophers}
        cards={cards}
        fallback={intro}
      />
    </Suspense>
  );
}
