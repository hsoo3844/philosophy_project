import { ClaimList } from "@/components/ClaimList";
import { ExplainProvider } from "@/components/explain/ExplainContext";
import { IdeaList } from "@/components/IdeaList";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar/Avatar";
import { JsonLd } from "@/components/JsonLd";
import { ProfileBars } from "@/components/ProfileBars";
import { SchoolChip } from "@/components/SchoolChip";
import { CrisisStory, PracticeList } from "@/components/growth/Growth";
import { philosopherLd } from "@/lib/seo/jsonld";
import { pageMeta, philosopherDescription } from "@/lib/seo/meta";
import {
  getContent,
  publishedCards,
  publishedCrisis,
  publishedPractices,
  publishedThinker,
  visibleTopics,
} from "@/lib/content/data";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getContent().philosophers.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const content = getContent();
  const p = content.philosophers.find((x) => x.id === id);
  return p
    ? pageMeta({
        title: p.name,
        description: philosopherDescription(content, p),
        path: `/philosophers/${p.id}/`,
        image: `/og/${p.id}.jpg`,
        imageAlt: `${p.name} 초상과 남긴 생각`,
      })
    : {};
}

const COPYRIGHT: Record<string, string> = {
  expired: "저작권이 끝난 원전이라 원어에서 직접 옮겨 인용합니다.",
  protected:
    "저작권이 있는 저작물이라 한 문장 이내로만 인용하고 출처를 밝힙니다.",
  check:
    "국내 저작권 보호 기간을 확인하고 있어, 확인 전까지는 한 문장 이내로만 인용합니다.",
};

/** 철학자 한 명이 나오는 쟁점 모음. 어느 관점 쪽에 섰는지 함께 보여준다. */
export default async function PhilosopherPage({ params }: Props) {
  const { id } = await params;
  const content = getContent();
  const p = content.philosophers.find((x) => x.id === id);
  if (!p) notFound();
  const school = content.schools.find((s) => s.id === p.school);
  const cards = publishedCards(content);
  const thinker = publishedThinker(content, p.id);
  const crisis = publishedCrisis(content, p.id);
  const practices = publishedPractices(content, p.id);

  // 공개 카드가 없는 질문(배포 빌드)은 철학자 페이지에도 나오지 않는다.
  const appearances = visibleTopics(content).flatMap((topic) =>
    topic.questions.flatMap((q) =>
      q.axes
        .filter((a) => a.philosophers.includes(p.id))
        .map((axis) => ({
          topic,
          q,
          axis,
          card: cards.find(
            (c) => c.question === q.id && c.philosopher === p.id,
          ),
        })),
    ),
  );

  return (
    <ExplainProvider>
      <JsonLd data={philosopherLd(content, p, philosopherDescription(content, p))} />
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
        {/* 머리(2026-12-03 시각 보강): 결 색 옅은 바탕 + 초상 결 색 고리. 결 이름 글자를 함께 둔다(색만으로 전달 금지) */}
        <header
          data-school={p.school}
          className="mt-4 flex items-center gap-4 rounded-3xl border border-sc-line/50 bg-sc-soft p-5 sm:gap-6 sm:p-6"
        >
          <Avatar id={p.id} name={p.name} size={96} />
          <div className="min-w-0">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{p.name}</h1>
            <p className="mt-1 text-sm text-muted">{p.years}</p>
            {school && (
              <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-sc">
                <span aria-hidden className="size-2 rounded-full bg-sc" />
                생각의 결 · {school.name}
              </p>
            )}
          </div>
        </header>
        <p className="mt-4 leading-relaxed">{p.intro}</p>
        {/* '이 사람도 흔들렸다'(사용자 승인 2026-12-03): 소개 바로 다음, 주장보다 앞.
            혼란스러운 사람이 먼저 '이 사람도 나처럼 흔들렸구나'를 보고 나서 생각(주장)을 읽는 순서가 자연스럽다. */}
        {crisis && (
          <section aria-labelledby="crisis-title" className="mt-8">
            <h2 id="crisis-title" className="text-lg font-bold">
              이 사람도 흔들렸다
            </h2>
            <div className="mt-3">
              <CrisisStory crisis={crisis} />
            </div>
          </section>
        )}
        <section aria-labelledby="claims-title" className="mt-8">
          <h2 id="claims-title" className="text-lg font-bold">
            {p.name}의 주장
            {thinker?.status === "draft" && (
              <span className="ml-2 rounded bg-draft-soft px-1.5 py-0.5 text-xs font-normal text-draft">
                검수 전
              </span>
            )}
          </h2>
          <div className="mt-3">
            {thinker ? (
              <ClaimList ideas={p.ideas} thinker={thinker} />
            ) : (
              <IdeaList ideas={p.ideas} className="space-y-2" />
            )}
          </div>
        </section>
        {school && (
          <p className="mt-3 text-sm">
            생각의 결: <SchoolChip id={school.id}>{school.name}</SchoolChip>{" "}
            <span className="text-muted">· {school.summary}</span>
            <span className="mt-0.5 block text-xs text-muted">
              뿌리는 {school.roots}. 생각하는 방식이 닮았다는 뜻이지, 그 학파에 속한다는 뜻은 아니에요.
            </span>
          </p>
        )}
        <p className="mt-2 text-xs text-muted">{COPYRIGHT[p.copyright]}</p>

        {/* 오늘 해 볼 것(사용자 승인 2026-12-03): 주장을 읽은 다음 바로 실천으로 */}
        {practices.length > 0 && (
          <section aria-labelledby="practice-title" className="mt-10">
            <h2 id="practice-title" className="text-lg font-bold">
              오늘 해 볼 것
            </h2>
            <div className="mt-3">
              <PracticeList items={practices} name={p.name} prefix={p.id} />
            </div>
          </section>
        )}

        {thinker && (
          <>
            <section aria-labelledby="concepts-title" className="mt-10">
              <h2 id="concepts-title" className="text-lg font-bold">
                핵심 개념
              </h2>
              <dl className="mt-3 space-y-3">
                {thinker.concepts.map((c) => (
                  <div
                    key={c.term}
                    className="rounded-xl border border-line bg-surface px-4 py-3"
                  >
                    <dt className="font-semibold">{c.term}</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-muted">
                      {c.meaning}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
            <section aria-labelledby="life-title" className="mt-10">
              <h2 id="life-title" className="text-lg font-bold">
                생애 한눈에
              </h2>
              <ol className="mt-3 space-y-3 border-l-2 border-line pl-4">
                {thinker.life.map((l) => (
                  <li
                    key={l.when + l.what}
                    className="relative text-sm leading-relaxed"
                  >
                    <span
                      aria-hidden
                      className="absolute -left-[1.4rem] top-1.5 size-2.5 rounded-full border-2 border-muted bg-bg"
                    />
                    <span className="font-semibold tabular-nums">{l.when}</span>
                    <span className="text-muted"> · {l.what}</span>
                  </li>
                ))}
              </ol>
            </section>
          </>
        )}

        <section aria-labelledby="profile-title" className="mt-10">
          <h2 id="profile-title" className="text-lg font-bold">
            생각의 성향
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            {p.profileNote}
          </p>
          <div className="mt-4">
            <ProfileBars
              schools={content.schools}
              profile={p.profile}
              label={p.name}
            />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            생각의 결 {content.schools.length}가지에 100점을 나눠 본 것으로, 성향 테스트에서 내 답과 견줄 때
            씁니다. 한 사람의 사상을 숫자로 줄인 것이라 거칠 수밖에 없습니다.
          </p>
        </section>

        <h2 className="mt-10 text-lg font-bold">이 철학자가 답한 질문</h2>
        {appearances.length === 0 && (
          <p className="mt-3 text-sm text-muted">
            이 철학자의 카드는 아직 준비 중입니다.
          </p>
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
                  &lsquo;{axis.name}&rsquo; 쪽
                  {card ? ` · ${card.hook}` : " · 카드 준비 중"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </ExplainProvider>
  );
}
