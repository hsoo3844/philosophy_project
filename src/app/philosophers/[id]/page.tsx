import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar/Avatar";
import { ProfileBars } from "@/components/ProfileBars";
import { getContent, publishedCards } from "@/lib/content/data";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getContent().philosophers.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = getContent().philosophers.find((x) => x.id === id);
  return p ? { title: p.name, description: p.intro, openGraph: { title: p.name, description: p.intro, images: [`/og/${p.id}.jpg`] } } : {};
}

const COPYRIGHT: Record<string, string> = {
  expired: "저작권이 끝난 원전이라 원어에서 직접 옮겨 인용합니다.",
  protected: "저작권이 있는 저작물이라 한 문장 이내로만 인용하고 출처를 밝힙니다.",
  check: "국내 저작권 보호 기간을 확인하고 있어, 확인 전까지는 한 문장 이내로만 인용합니다.",
};

/** 철학자 한 명이 나오는 쟁점 모음. 어느 관점 쪽에 섰는지 함께 보여준다. */
export default async function PhilosopherPage({ params }: Props) {
  const { id } = await params;
  const content = getContent();
  const p = content.philosophers.find((x) => x.id === id);
  if (!p) notFound();
  const school = content.schools.find((s) => s.id === p.school);
  const cards = publishedCards(content);

  const appearances = content.topics.flatMap((topic) =>
    topic.questions.flatMap((q) =>
      q.axes
        .filter((a) => a.philosophers.includes(p.id))
        .map((axis) => ({ topic, q, axis, card: cards.find((c) => c.question === q.id && c.philosopher === p.id) })),
    ),
  );

  return (
    <div>
      <p className="text-sm text-muted">
        <Link href="/" className="hover:text-ink">
          홈
        </Link>{" "}
        ›{" "}
        <Link href="/philosophers/" className="hover:text-ink">
          철학자
        </Link>
      </p>
      <div className="mt-4">
        <Avatar id={p.id} name={p.name} size={112} />
      </div>
      <h1 className="mt-3 text-3xl font-semibold">{p.name}</h1>
      <p className="mt-1 text-sm text-muted">{p.years}</p>
      <p className="mt-4 leading-relaxed">{p.intro}</p>
      <ul className="mt-4 space-y-1.5">
        {p.ideas.map((idea) => (
          <li key={idea} className="flex gap-2 leading-relaxed">
            <span aria-hidden className="text-accent">
              “
            </span>
            {idea}
          </li>
        ))}
      </ul>
      {school && (
        <p className="mt-3 text-sm">
          사상 계열: <span className="font-semibold">{school.name}</span>{" "}
          <span className="text-muted">· {school.summary}</span>
        </p>
      )}
      <p className="mt-2 text-xs text-muted">{COPYRIGHT[p.copyright]}</p>

      <section aria-labelledby="profile-title" className="mt-10">
        <h2 id="profile-title" className="font-semibold">
          생각의 성향
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">{p.profileNote}</p>
        <div className="mt-4">
          <ProfileBars schools={content.schools} profile={p.profile} label={p.name} />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          계열 7개에 10점을 나눠 본 것으로, 성향 테스트에서 내 답과 견줄 때 씁니다. 한 사람의 사상을 숫자로 줄인
          것이라 거칠 수밖에 없습니다.
        </p>
      </section>

      <h2 className="mt-10 font-semibold">이 철학자가 답한 질문</h2>
      {appearances.length === 0 && (
        <p className="mt-3 text-sm text-muted">이 철학자의 카드는 아직 준비 중입니다.</p>
      )}
      <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-surface empty:hidden">
        {appearances.map(({ topic, q, axis, card }) => (
          <li key={q.id}>
            <Link
              href={card ? `/q/${q.id}/#${card.id}` : `/q/${q.id}/`}
              className="block px-5 py-4 hover:bg-accent-soft"
            >
              <span className="text-xs text-muted">{topic.name}</span>
              <span className="mt-1 block leading-snug">{q.title}</span>
              <span className="mt-1 block text-sm text-muted">
                &lsquo;{axis.name}&rsquo; 쪽{card ? ` · ${card.hook}` : " · 카드 준비 중"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
