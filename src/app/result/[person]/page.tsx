import { IdeaList } from "@/components/IdeaList";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar/Avatar";
import { ProfileBars } from "@/components/ProfileBars";
import { ResultView } from "@/components/test/ResultView";
import { josa } from "@/lib/ko/josa";
import { cheerLine, getContent, publishedCards, resultCandidates, resultGrowth, visibleTopics } from "@/lib/content/data";
import { pageMeta } from "@/lib/seo/meta";
// 명단에서 빠진 철학자(2026-12-02, 61 → 32명). 이미 공유된 결과 링크가 404가 되지 않게 예전 주소로 남긴다.
import removed from "../../../../content/_excluded/philosophers.json";
// 숨긴 철학자(2026-12-09 프로토타입 10명, people/active.ts)도 같은 방식으로 예전 주소를 남긴다.
import listed from "../../../../content/philosophers.json";
import { isActivePerson } from "@/lib/people/active";

const removedIds = [
  ...(removed as { id: string }[]).map((x) => x.id),
  ...(listed as { id: string }[]).map((x) => x.id).filter((id) => !isActivePerson(id)),
];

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
  // 결과 후보가 아닌 사람(공개 카드가 없어 결과에 나오지 않음)은 결과처럼 보이지 않게(감사 3차).
  if (p && !resultCandidates(c).some((x) => x.id === p.id)) {
    return { ...pageMeta({ title: p.name, description: `${p.intro}.`, path: `/result/${p.id}/`, image: `/og/${p.id}.jpg`, imageAlt: `${p.name} 초상과 남긴 생각` }), robots: { index: false } };
  }
  if (p) {
    const title = `나와 가장 닮은 철학자: ${p.name}`;
    const description = `${p.intro}. 나는 어떤 철학자와 닮았을까?`;
    return pageMeta({ title, description, path: `/result/${p.id}/`, image: `/og/${p.id}.jpg`, imageAlt: `${p.name} 초상과 남긴 생각` });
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
  // 공개 카드만 넘긴다(배포 빌드에 초안 카드 id·초안뿐인 질문 id가 실리지 않게). 없는 카드는 받는 쪽에서 '카드 보기' 링크를 생략한다.
  const cards = publishedCards(content).map((c) => ({
    id: c.id,
    philosopher: c.philosopher,
    question: c.question,
    hook: c.hook,
  }));

  // 답이 없는 링크(공유 미리보기, 자바스크립트 꺼짐)에서 보이는 화면.
  const school = p ? content.schools.find((x) => x.id === p.school) : null;
  // 공개 카드가 아직 없어 결과 후보가 아닌 사람: 머리 문구를 결과처럼 쓰지 않고 철학자 페이지로 안내한다(감사 3차).
  const candidate = p ? resultCandidates(content).some((x) => x.id === p.id) : false;
  // noAnswer: 브라우저에서 주소에 답이 없다고 확인된 뒤의 화면. 결과처럼 보이지 않게 머리 문구를 바꾸고 테스트로 안내한다
  // (2026-12-04: 해시가 빠진 결과 주소에서 남의 소개를 내 결과로 오해함). 정적 HTML(미리보기·JS 꺼짐)은 기존 문구.
  const introView = (noAnswer: boolean) => p ? (
    <div className="space-y-8">
      <section className="flex items-center gap-4">
        <Avatar id={p.id} name={p.name} size={96} />
        <div>
          <p className="text-sm text-muted">
            {!candidate
              ? "철학자 소개 · 아직 테스트 결과에는 나오지 않아요"
              : noAnswer
                ? "철학자 소개"
                : "성향 테스트 결과 · 가장 닮은 철학자"}
          </p>
          <h1 className="mt-1 text-3xl font-semibold">{p.name}</h1>
          <p className="mt-1 text-sm text-muted">
            {p.years}
            {school && ` · 생각의 결: ${school.name}`}
          </p>
        </div>
      </section>
      {noAnswer && candidate && (
        <section aria-labelledby="no-answer-title" className="rounded-xl border border-line bg-surface p-5">
          <h2 id="no-answer-title" className="text-lg font-semibold">
            이 링크에는 답이 없어요
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            그래서 나와 얼마나 닮았는지는 계산할 수 없어 {p.name} 소개만 보여요. 테스트를 하면 나와 닮은 철학자와 그 이유를 볼 수
            있어요.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <Link href="/test/" className="btn-primary">
              테스트 하기
            </Link>
            <Link href={`/philosophers/${p.id}/`} className="btn-quiet">
              <span className="btn-quiet-face">
                {p.name} 더 알아보기
                <span aria-hidden className="btn-quiet-mark">
                  ›
                </span>
              </span>
            </Link>
          </div>
        </section>
      )}
      <p className="leading-relaxed">{p.intro}</p>
      <section>
        <h2 className="text-xs font-semibold text-muted">{josa(p.name, "이")} 남긴 생각</h2>
        <IdeaList ideas={p.ideas} className="mt-1.5 space-y-1" />
      </section>
      <section className="rounded-xl border border-line bg-surface p-5">
        <h2 className="text-sm font-semibold">생각의 성향</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">{p.profileNote}</p>
        <div className="mt-4">
          <ProfileBars schools={content.schools} profile={p.bars} label={p.name} />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          막대는 {josa(p.name, "이")} 성향 테스트 {content.test.questions.length}문항을 성향대로 답했을 때 평균적으로 나올 비율이에요(대표 성향은 더
          뾰족해요).
        </p>
      </section>
      {!(noAnswer && candidate) && (
      <section className="rounded-xl border border-line bg-surface p-5">
        <p className="text-sm leading-relaxed">
          {candidate
            ? "이 링크에는 테스트 답이 담겨 있지 않아 철학자 소개만 보여요. 테스트를 하면 나와 얼마나, 왜 닮았는지와 나의 생각 스타일을 볼 수 있어요."
            : `${josa(p.name, "은")} 공개된 카드가 아직 없어 성향 테스트 결과로는 나오지 않아요. 철학자 페이지에서 남긴 생각을 볼 수 있어요.`}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Link href="/test/" className="btn-primary">
            나도 테스트 하기
          </Link>
          <Link href={`/philosophers/${p.id}/`} className="btn-quiet">
            <span className="btn-quiet-face">
              {p.name} 더 알아보기
              <span aria-hidden className="btn-quiet-mark">
                ›
              </span>
            </span>
          </Link>
        </div>
      </section>
      )}
    </div>
  ) : (
    <section>
      <p className="text-sm text-muted">성향 테스트 결과</p>
      <h1 className="mt-1 text-2xl font-semibold leading-snug">철학자 명단이 바뀌었어요</h1>
      <p className="mt-3 leading-relaxed text-muted">
        예전 결과 링크예요. 링크에 답이 담겨 있으면 지금 명단에서 닮은 철학자를 다시 찾아 옮겨 가요. 옮겨 가지 않으면
        테스트를 다시 해 주세요.
      </p>
      <Link href="/test/" className="btn-primary mt-6">
        테스트 하기
      </Link>
    </section>
  );

  const intro = introView(false);
  const candidates = resultCandidates(content);
  return (
    <Suspense fallback={intro}>
      <ResultView
        personId={p?.id ?? legacyId!}
        test={content.test}
        schools={content.schools}
        philosophers={candidates}
        cards={cards}
        growth={resultGrowth(content, candidates.map((x) => x.id))}
        questionTitles={Object.fromEntries(visibleTopics(content).flatMap((t) => t.questions.map((q) => [q.id, q.title])))}
        cheer={p ? cheerLine(content, p.id) : null}
        fallback={intro}
        noAnswer={introView(true)}
      />
    </Suspense>
  );
}
