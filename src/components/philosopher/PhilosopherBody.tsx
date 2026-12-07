import Link from "next/link";
import { ClaimList } from "@/components/ClaimList";
import { Avatar } from "@/components/avatar/Avatar";
import { CrisisStory, PracticeList } from "@/components/growth/Growth";
import { IdeaList } from "@/components/IdeaList";
import { ProfileBars } from "@/components/ProfileBars";
import type { PhilosopherPayload } from "@/lib/content/philosopher-payload";
import type { School } from "@/lib/content/schema";
import { josa } from "@/lib/ko/josa";

const COPYRIGHT: Record<string, string> = {
  expired: "저작권이 끝난 원전이라 원어에서 직접 옮겨 인용합니다.",
  protected: "저작권이 있는 저작물이라 한 문장 이내로만 인용하고 출처를 밝힙니다.",
  check: "국내 저작권 보호 기간을 확인하고 있어, 확인 전까지는 한 문장 이내로만 인용합니다.",
};

/**
 * 철학자 페이지 본문(머리·소개·흔들림·주장·실천·핵심 개념·생애·성향·답한 질문).
 * 철학자 페이지(/philosophers/<id>/)와 결과 화면의 철학자 팝업(12/7 사용자 결정)이 같이 쓴다.
 * inModal: 팝업 안에서는 이름이 h2(팝업 제목), 절 제목은 h3. 페이지에서는 h1·h2.
 * 팝업 안의 질문 링크는 일반 페이지 이동(팝업 안에서 또 팝업을 열지 않는다).
 */
export function PhilosopherBody({ data, schools, inModal = false }: { data: PhilosopherPayload; schools: School[]; inModal?: boolean }) {
  const { philosopher: p, school, thinker, crisis, practices, appearances } = data;
  const Name = inModal ? "h2" : "h1";
  const H = inModal ? "h3" : "h2";
  return (
    <>
      {/* 머리(2026-12-03 시각 보강): 결 색 옅은 바탕 + 초상 결 색 고리. 결 이름 글자를 함께 둔다(색만으로 전달 금지) */}
      <header
        data-school={p.school}
        className={`${inModal ? "" : "mt-4 "}flex items-center gap-4 rounded-3xl border border-sc-line/50 bg-sc-soft p-5 sm:gap-6 sm:p-6`}
      >
        <Avatar id={p.id} name={p.name} size={96} />
        <div className="min-w-0">
          <Name id={inModal ? `p-${p.id}-title` : undefined} className="text-3xl font-bold tracking-tight sm:text-4xl">
            {p.name}
          </Name>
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
          <H id="crisis-title" className="text-lg font-bold">
            이 사람도 흔들렸다
          </H>
          <div className="mt-3">
            <CrisisStory crisis={crisis} />
          </div>
        </section>
      )}
      <section aria-labelledby="claims-title" className="mt-8">
        <H id="claims-title" className="text-lg font-bold">
          {p.name}의 주장
          {thinker?.status === "draft" && (
            <span className="ml-2 rounded bg-draft-soft px-1.5 py-0.5 text-xs font-normal text-draft">검수 전</span>
          )}
        </H>
        <div className="mt-3">
          {thinker ? <ClaimList ideas={p.ideas} thinker={thinker} /> : <IdeaList ideas={p.ideas} className="space-y-2" />}
        </div>
      </section>
      <p className="mt-2 text-xs text-muted">{COPYRIGHT[p.copyright]}</p>

      {/* 오늘 해 볼 것(사용자 승인 2026-12-03): 주장을 읽은 다음 바로 실천으로 */}
      {practices.length > 0 && (
        <section aria-labelledby="practice-title" className="mt-10">
          <H id="practice-title" className="text-lg font-bold">
            오늘 해 볼 것
          </H>
          <div className="mt-3">
            <PracticeList items={practices} name={p.name} prefix={p.id} />
          </div>
        </section>
      )}

      {thinker && (
        <>
          <section aria-labelledby="concepts-title" className="mt-10">
            <H id="concepts-title" className="text-lg font-bold">
              핵심 개념
            </H>
            {/* 개념마다 상자를 따로 두지 않고 한 목록에 구분선(12/7 다듬기: 같은 상자 반복 줄이기) */}
            <dl className="mt-3 divide-y divide-line border-y border-line">
              {thinker.concepts.map((c) => (
                <div key={c.term} className="py-3">
                  <dt className="font-semibold">{c.term}</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-muted">{c.meaning}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section aria-labelledby="life-title" className="mt-10">
            <H id="life-title" className="text-lg font-bold">
              생애 한눈에
            </H>
            <ol className="mt-3 space-y-3 border-l-2 border-line pl-4">
              {thinker.life.map((l) => (
                <li key={l.when + l.what} className="relative text-sm leading-relaxed">
                  <span aria-hidden className="absolute -left-[1.4rem] top-1.5 size-2.5 rounded-full border-2 border-muted bg-bg" />
                  <span className="font-semibold tabular-nums">{l.when}</span>
                  <span className="text-muted"> · {l.what}</span>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}

      <section aria-labelledby="profile-title" className="mt-10">
        <H id="profile-title" className="text-lg font-bold">
          생각의 성향
        </H>
        {/* 생각의 결은 머리 칩에 한 번만(12/4 사용자 결정). 여기서는 막대를 읽는 설명으로: 결 요약·뿌리 */}
        {school && (
          <p className="mt-1 text-sm leading-relaxed text-muted">
            생각의 결: &lsquo;{school.name}&rsquo; · {school.summary}. 뿌리는 {school.roots}. 생각하는 방식이 닮았다는 뜻이지, 그 학파에 속한다는
            뜻은 아니에요.
          </p>
        )}
        <p className="mt-1 text-sm leading-relaxed text-muted">{p.profileNote}</p>
        <div className="mt-4">
          <ProfileBars schools={schools} profile={p.bars} label={p.name} />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          막대는 {josa(p.name, "이")} 성향 테스트 {data.questions}문항을 성향대로 답했을 때 평균적으로 나올 비율이에요(대표 성향은 더 뾰족해요).
          결과 화면의 내 막대와 같은 자로 잰 값이고, 한 사람의 사상을 숫자로 줄인 것이라 거칠 수밖에 없습니다.
        </p>
      </section>

      <H className="mt-10 text-lg font-bold">이 철학자가 답한 질문</H>
      {appearances.length === 0 && <p className="mt-3 text-sm text-muted">이 철학자의 카드는 아직 준비 중입니다.</p>}
      <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-surface empty:hidden">
        {appearances.map((a) => (
          <li key={a.question}>
            <Link href={a.card ? `/q/${a.question}/#${a.card.id}` : `/q/${a.question}/`} className="block px-5 py-4 hover:bg-accent-soft">
              <span className="text-xs text-muted">{a.topic}</span>
              <span className="mt-1 block leading-snug">{a.title}</span>
              <span className="mt-1 block text-sm text-muted">
                &lsquo;{a.axis}&rsquo; 쪽
                {a.card ? ` · ${a.card.hook}` : " · 카드 준비 중"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
