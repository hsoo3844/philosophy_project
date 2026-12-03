"use client";

import { IdeaList } from "@/components/IdeaList";
import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/avatar/Avatar";
import { SchoolChip } from "@/components/SchoolChip";
import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { WhyButton } from "@/components/explain/WhyButton";
import { ProfileBars } from "@/components/ProfileBars";
import { josa, josaOnly } from "@/lib/ko/josa";
import type { Philosopher, School, Test } from "@/lib/content/schema";
import { tiedWithTop, contrastFor, echoesFor, expectedPercents, farthestPerson, sharedHigh, type PersonMatch, closeness } from "@/lib/scoring/people";
import type { Answers, ScoreResult } from "@/lib/scoring/score";
import type { ResultGrowth } from "@/lib/content/data";
import { AskList, OppositeWord, PracticeList } from "@/components/growth/Growth";
import { HomeCta } from "./HomeCta";
import { CompareBars } from "./CompareBars";
import type { ThinkingStyle } from "@/lib/scoring/style";

/** 결과 화면에 필요한 카드 정보(공개 카드만 넘어온다. 목록에 없는 카드는 링크하지 않는다). */
export type ResultCardRef = { id: string; philosopher: string; question: string; hook: string | null };

type Props = {
  result: ScoreResult;
  ranking: PersonMatch[];
  nickname: string | null;
  schools: School[];
  philosophers: Philosopher[];
  cards: ResultCardRef[];
  test: Test;
  answers: Answers;
  /** 결론 바로 아래에 둘 근거(생각 스타일 요약). */
  styleSlot?: React.ReactNode;
  /** 성장 콘텐츠(승인 항목만, 철학자 id → 항목). 없으면 그 블록을 그리지 않는다. */
  growth?: ResultGrowth;
  /** 생각 스타일(평균 대비 %p·결론 결). '나 vs 그 사람' 막대의 순서·파란 줄·근거에 쓴다. */
  style: ThinkingStyle;
};

/**
 * 결과 화면 본문. 맨 위 결론 = 가장 닮은 철학자(사용자 결정 12/2, h1).
 * 첫 화면(지인 테스트 피드백 12/3): 결론 → 생각 스타일 한 줄 → 오늘 이렇게 1개 → 홈 이동.
 * 그 아래 '얼마나 닮았나(근거 막대)·어떤 사람·묻는 질문·다음 2명·가장 먼 사람'은 섹션마다 접고, 제목과 한 줄 요약은 보인다.
 */
export function PeopleBlock({ result, ranking, nickname, schools, philosophers, cards, test, answers, styleSlot, growth = {}, style }: Props) {
  const byId = new Map(philosophers.map((p) => [p.id, p]));
  const schoolName = new Map(schools.map((s) => [s.id, s.name]));
  const me = nickname ? `${nickname}님` : "나";
  const top = byId.get(ranking[0].id)!;
  const shared = sharedHigh(result, top, test, schools).map((id) => `‘${schoolName.get(id)!}’`);
  const echoes = echoesFor(top.id, test, cards, answers);
  const echoIds = new Set(echoes.map((e) => e.cardId));
  // 검수 통과(hook 있음) 카드만. 내 답과 이어진 카드를 앞에.
  const personCards = cards
    .filter((c) => c.philosopher === top.id && c.hook)
    .sort((a, b) => Number(echoIds.has(b.id)) - Number(echoIds.has(a.id)));
  const next = ranking.slice(1, 3);
  const tied = tiedWithTop(ranking).map((m) => byId.get(m.id)!.name);
  const farMatch = farthestPerson(ranking, philosophers);
  const far = byId.get(farMatch.id)!;
  const contrast = contrastFor(far, test, answers);
  const mine = { label: me, percents: result.percents, baseline: expectedPercents(test, schools, result) };

  const practices = growth[top.id]?.practices ?? [];
  const ask = growth[top.id]?.ask ?? [];
  const word = growth[far.id]?.opposite ?? null;

  return (
    <div className="space-y-6">
      {/* ── 첫 화면: 결론만(지인 테스트 피드백 12/3 "결과 해석에 정보가 너무 많음") ──
          가장 닮은 철학자 → 생각 스타일 한 줄 → 오늘 이렇게 1개 → 홈 이동. 나머지는 아래 섹션마다 접어 두고 제목·한 줄 요약은 보인다. */}
      <section aria-labelledby="top-person">
        {/* data-school: 초상에 그 사람 결 색 고리(장식, 2026-12-03 시각 보강) */}
        <div className="flex items-center gap-4" data-school={top.school}>
          <Avatar id={top.id} name={top.name} size={88} />
          <div>
            <p className="text-sm text-muted">{josa(me, "과")} 가장 닮은 철학자</p>
            <h1 id="top-person" className="mt-1 text-3xl font-bold leading-tight tracking-tight">
              <Link href={`/philosophers/${top.id}/`} className="hover:text-accent">
                {top.name}
              </Link>{" "}
              <span className="text-lg font-normal tabular-nums text-accent">
                {closeness(ranking[0].similarity)} · {ranking[0].similarity}점
              </span>
            </h1>
            {tied.length > 0 && (
              <p className="mt-1 text-xs text-muted">
                {tied.length > 2 ? `${tied.slice(0, 2).join(", ")} 외 ${tied.length - 2}명` : tied.join(", ")}도 닮음{" "}
                {ranking[0].similarity}점으로 같아요. 같을 때는 이 결과 링크에 담긴 사람을 먼저 보여 줘요.
              </p>
            )}
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
              {top.years} · 생각의 결 <SchoolChip id={top.school}>{schoolName.get(top.school)}</SchoolChip>
            </p>
          </div>
        </div>
        {styleSlot && <div className="mt-5">{styleSlot}</div>}
      </section>

      {/* 성장 콘텐츠(사용자 승인 2026-12-03): 첫 화면에는 실천 1개만, 나머지는 '더 보기' */}
      {practices.length > 0 && (
        <section aria-labelledby="practice-title">
          <h2 id="practice-title" className="font-semibold">
            {josa(top.name, "이라면")} 오늘 이렇게
          </h2>
          <div className="mt-3">
            <PracticeList items={practices.slice(0, 1)} name={top.name} prefix="result" />
          </div>
          {practices.length > 1 && (
            <More id="practice-more" label={`실천 ${practices.length - 1}개 더 보기`}>
              <PracticeList items={practices.slice(1)} name={top.name} prefix="result" />
            </More>
          )}
        </section>
      )}

      <HomeCta personId={top.id} name={top.name} />

      {/* ── 근거·더 읽을 것: 지우지 않고 섹션마다 접는다(결론 → "왜?" → 근거) ── */}
      <Fold
        id="fold-compare"
        title={`${josa(me, "과")} 얼마나 닮았나`}
        summary={
          <>
            {closeness(ranking[0].similarity)} · {ranking[0].similarity}점
            {shared.length > 0 && ` · 둘 다 평균보다 ${shared.join(", ")} 쪽이 두드러져요`}
          </>
        }
      >
        <p className="text-sm leading-relaxed text-muted">{top.profileNote}</p>
        <div className="mt-4">
          {/* 아래 '계열별 비율' 목록을 없애고 여기에 합침(사용자 요청 12/3): 줄을 누르면 점수 준 내 답 */}
          <CompareBars result={result} schools={schools} test={test} style={style} me={me} person={top} />
        </div>
        <div className="mt-4">
          <WhyButton panelId="why-person" kind="match">
            어떻게 골랐나요?
          </WhyButton>
          <ExplainPanel id="why-person">
            <p>
              누구나 답하면 생각의 결 {schools.length}가지에 점수가 고루 퍼져요. 그래서 내 답의 모양을 그대로 쓰되, 평균적인 답(막대의 세로선)을
              일부 덜어 내 내가 어느 쪽으로 두드러지는지가 더 잘 보이게 했어요. 철학자 {philosophers.length}명의 성향도 같은
              방식으로 견줘, 모양이 가장 비슷한 사람으로 {josa(top.name, "을")} 골랐어요. 닮음 점수는 0~100점이에요. 100점은 &lsquo;모양이 똑같음&rsquo;, 50점은 &lsquo;닮지도 다르지도 않음&rsquo;, 0점은 &lsquo;정반대&rsquo;예요. 그래서 80점이면 &lsquo;아주 가까움&rsquo;이지 80%가 같다는 뜻은 아니에요.
            </p>
            {echoes.length > 0 && (
              <ul className="mt-2 space-y-1">
                {echoes.map((e) => {
                  const card = cards.find((c) => c.id === e.cardId);
                  return (
                    <li key={e.questionId}>
                      내가 고른 &lsquo;{e.optionText}&rsquo;{josaOnly(e.optionText, "은")} {top.name}의 생각과 이어져요.
                      {card?.hook && (
                        <>
                          {" "}
                          <Link href={`/q/${card.question}/#${card.id}`} className="text-accent underline underline-offset-4">
                            &lsquo;{card.hook}&rsquo; 카드 보기
                          </Link>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-2 text-xs text-muted">성향 점수는 사람의 사상을 거칠게 줄인 해석이에요.</p>
          </ExplainPanel>
        </div>
      </Fold>

      <Fold id="fold-person" title={`${josa(top.name, "은")} 어떤 사람?`} summary={top.intro}>
        <p className="text-xs font-semibold text-muted">{josa(top.name, "이")} 남긴 생각</p>
        <IdeaList ideas={top.ideas} className="mt-1.5 space-y-1" />
        {/* 이 사람의 생각 더 보기: 카드가 있으면 카드로, 없으면 철학자 페이지로. */}
        <p className="mt-5 text-xs font-semibold text-muted">{top.name}의 생각 더 보기</p>
        {personCards.length > 0 ? (
          <ul className="mt-1.5 space-y-1.5">
            {personCards.map((c) => (
              <li key={c.id}>
                <Link href={`/q/${c.question}/#${c.id}`} className="text-sm text-accent underline underline-offset-4">
                  &lsquo;{c.hook}&rsquo; 카드
                </Link>
                {echoIds.has(c.id) && <span className="ml-2 text-xs text-muted">내 답과 이어진 카드</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            {top.name}의 카드는 아직 준비 중이에요.{" "}
            <Link href={`/philosophers/${top.id}/`} className="text-accent underline underline-offset-4">
              철학자 페이지
            </Link>
            에서 성향과 남긴 생각을 볼 수 있어요.
          </p>
        )}
      </Fold>

      {ask.length > 0 && (
        <Fold
          id="fold-ask"
          title={`${josa(top.name, "이")} 지금 당신에게 묻는 질문`}
          summary={
            <>
              &ldquo;{ask[0].question}&rdquo;{ask.length > 1 && ` 외 ${ask.length - 1}개`}
            </>
          }
        >
          <AskList items={ask} name={top.name} />
        </Fold>
      )}

      <Fold
        id="fold-next"
        title="그다음으로 닮은 사람"
        summary={next.map((m) => `${byId.get(m.id)!.name}(${closeness(m.similarity)} · ${m.similarity}점)`).join(", ")}
      >
        <ul className="space-y-3">
          {next.map((m) => {
            const p = byId.get(m.id)!;
            return (
              <li key={m.id} className="rounded-xl border border-line p-4">
                <div className="flex items-center justify-between gap-3">
                  <Link href={`/philosophers/${p.id}/`} className="flex items-center gap-3 font-semibold hover:text-accent">
                    <Avatar id={p.id} name={p.name} size={44} />
                    {p.name}
                  </Link>
                  <span className="text-sm tabular-nums text-muted">
                    {closeness(m.similarity)} · {m.similarity}점
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted">{p.intro}</p>
                <div className="mt-2">
                  <WhyButton panelId={`why-${p.id}`} kind="match">
                    {josa(me, "과")} 비교해 보기
                  </WhyButton>
                  <ExplainPanel id={`why-${p.id}`}>
                    <ProfileBars schools={schools} profile={p.profile} label={p.name} compare={mine} />
                  </ExplainPanel>
                </div>
              </li>
            );
          })}
        </ul>
      </Fold>

      <Fold
        id="fold-far"
        title={`가장 먼 사람 · ${far.name}`}
        summary={
          <>
            {closeness(farMatch.similarity)} · {farMatch.similarity}점{word && ` · ${josa(far.name, "이")} 건네는 한마디가 있어요`}
          </>
        }
      >
        <Link href={`/philosophers/${far.id}/`} className="flex items-center gap-3 font-semibold hover:text-accent">
          <Avatar id={far.id} name={far.name} size={44} />
          {far.name}
        </Link>
        {contrast && (
          <p className="mt-2 text-sm leading-relaxed">
            &lsquo;{contrast.prompt}&rsquo;에서 {josa(me, "은")} &lsquo;{contrast.chosenText}&rsquo;
            {josaOnly(contrast.chosenText, "을")} 골랐지만, {far.name}에 가까운 답은 &lsquo;{contrast.altText}&rsquo;
            {josaOnly(contrast.altText, "이었")}어요.
          </p>
        )}
        <div className="mt-3">
          <WhyButton panelId="why-far" kind="opposite">
            왜 {far.name}?
          </WhyButton>
          <ExplainPanel id="why-far">
            <p>
              {philosophers.length}명 가운데 내 비율과 방향이 가장 다른 사람이에요.
              {farMatch.tied > 1 && ` 닮음 점수 ${farMatch.similarity}점인 사람이 ${farMatch.tied}명이라, 그중 명단 순서가 앞선 ${josa(far.name, "을")} 골랐어요.`}{" "}
              대비 문장은 내가 고르지 않은 답 가운데 {far.name}의 성향에 가장 잘 맞는 답이에요. 나와 가장 먼 생각을 한 번쯤
              들어보라는 뜻이지, 틀렸다는 뜻이 아니에요.
            </p>
            <div className="mt-3">
              <ProfileBars schools={schools} profile={far.profile} label={far.name} compare={mine} />
            </div>
          </ExplainPanel>
        </div>
        {word && <OppositeWord word={word} name={far.name} />}
      </Fold>
    </div>
  );
}

/**
 * 접힌 섹션(지인 테스트 피드백 12/3): 제목과 한 줄 요약은 늘 보이고, '펼치기'로 근거·더 읽을 것을 연다.
 * "왜?" 설명(한 번에 하나)과 달리 여러 섹션을 함께 펼쳐 둘 수 있다.
 */
function Fold({ id, title, summary, children }: { id: string; title: string; summary: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section aria-labelledby={`${id}-title`} className="rounded-2xl border border-line bg-surface p-4">
      <h2 id={`${id}-title`} className="font-semibold leading-snug">
        {title}
      </h2>
      <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">{summary}</p>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-body`}
        onClick={() => setOpen(!open)}
        className="mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent"
      >
        {open ? "접기" : "펼치기"}
        <span className="sr-only">: {title}</span>
        <span aria-hidden className="text-[0.7em]">
          {open ? "▲" : "▼"}
        </span>
      </button>
      <div id={`${id}-body`} hidden={!open} className="mt-2">
        {children}
      </div>
    </section>
  );
}

/** 섹션 안 '더 보기'(실천 2·3번째 등). */
function More({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent"
      >
        {open ? "접기" : label}
        <span aria-hidden className="text-[0.7em]">
          {open ? "▲" : "▼"}
        </span>
      </button>
      <div id={id} hidden={!open} className="mt-2">
        {children}
      </div>
    </>
  );
}
