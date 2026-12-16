"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Avatar } from "@/components/avatar/Avatar";
import { closeness } from "@/lib/scoring/people";
import type { QuickResult } from "@/lib/quick/flow";
import { withName } from "@/lib/quick/name";
import { lookFromNames } from "@/lib/quick/portrait";
import { ExplainProvider } from "@/components/explain/ExplainContext";
import { ModalLink, ResultModals } from "@/components/test/ResultModals";
import { LifePortrait } from "./LifePortrait";
import { QuickShareButton } from "./QuickShareButton";
import { QuickSchoolBars } from "./QuickSchoolBars";
import { SUBHEAD } from "./subhead";

export type PersonInfo = {
  id: string;
  name: string;
  years: string;
  intro: string;
  profile: Record<string, number>;
  /** 공개 카드 1~2장(질문 팝업으로 열림). questionId = 질문 id, question = 질문 제목. */
  cards: { id: string; hook: string; questionId: string; question: string }[];
};

type Props = {
  result: QuickResult;
  schools: { id: string; persona: string }[];
  people: PersonInfo[];
  /** 무작위로 넘겼을 때 이 결말에 닿는 비율(0~1, 모든 길을 센 값). */
  odds: number;
  /** 시작 화면에서 적은 닉네임(없으면 '당신'). */
  nickname: string | null;
  /** 캐릭터가 지닌 것과 그것이 온 순간('왜 이 결말?' 안). */
  belongings?: { name: string; stageName: string; story: string }[];
  onRestart: () => void;
  /** 개발용 결말 바로가기에서 열었으면 목록으로 돌아가기. */
  onBackToList?: () => void;
};

const TIER: Record<QuickResult["tier"], string> = {
  mix: "섞인 삶",
  lean: "뚜렷한 삶",
  deep: "짙은 삶",
  hidden: "히든 결말",
};

/** 0.0037 → '0.4%', 0.0868 → '9%'(1% 미만은 소수 한 자리). */
export function oddsText(p: number) {
  if (p <= 0) return "0%";
  if (p < 0.001) return "0.1% 미만";
  return p < 0.01 ? `${(p * 100).toFixed(1)}%` : `${Math.round(p * 100)}%`;
}

/**
 * 1단계 결말 화면: 맨 위 '살아온 삶' 그림(LifePortrait) → 결말 이름·이야기 → 닿는 비율(무작위 기준) → '왜 이 결말?'(접힘) → 닮은 철학자와 그 카드 1~2장 → 2단계 테스트·다시 하기·공유.
 * 닮은 철학자 '더 알아보기'·카드는 자세한 테스트 결과 화면과 같은 팝업(ResultModals, 12/7 결정 ①, 점검 문서 A3). 새로 시작하는 버튼은 이동 그대로.
 * 기록·이벤트 없음(초안).
 */
export function QuickEndingView({
  result,
  schools,
  people,
  odds,
  nickname,
  belongings = [],
  onRestart,
  onBackToList,
}: Props) {
  const { ending, tier, top } = result;
  const person = people.find((p) => p.id === top.id)!;
  const name = (id: string) => schools.find((s) => s.id === id)?.persona ?? id;
  const rare = tier === "hidden" || odds < 0.01;
  // 맨 위 '살아온 삶' 그림: 지닌 것 이름으로 여든 살 모습을 다시 만든다(같은 답 → 같은 그림)
  const look = lookFromNames(belongings.map((b) => b.name));
  // 질문 팝업이 불러오는 동안 보일 제목
  const questionTitles = useMemo(
    () => Object.fromEntries(person.cards.map((c) => [c.questionId, c.question])),
    [person],
  );
  // 팝업 안 철학자·질문 본문의 '왜?' 설명이 쓰는 ExplainProvider(결과 화면과 같음). 요소는 늘지 않는다
  return (
    <ExplainProvider>
    <ResultModals schools={schools} questionTitles={questionTitles}>
    <section
      aria-labelledby="quick-ending-title"
      data-quick-ending
    >
      <LifePortrait result={result} look={look} nickname={nickname} />
      {onBackToList && (
        <button
          type="button"
          className="btn-quiet mt-2 mb-2"
          onClick={onBackToList}
        >
          <span className="btn-quiet-face">
            <span className="btn-quiet-mark" aria-hidden>
              ‹
            </span>
            결말 목록으로(개발용)
          </span>
        </button>
      )}
      {/* 결말 종류·드문 결말은 제목 위가 아니라 닿는 비율 줄로(사용자 12/11 "제목 주변 글자가 몰려 보기 힘듦": 희귀도는 비율과 같은 정보) */}
      <h2
        id="quick-ending-title"
        tabIndex={-1}
        className={`${onBackToList ? "mt-1" : "mt-4"} text-[1.75rem] font-bold leading-snug tracking-tight outline-none!`}
      >
        <span
          className={`block ${SUBHEAD}`}
          data-nickname
        >
          {nickname ?? "당신"}의 인생
        </span>
        {ending.title}
      </h2>
      <p className="mt-3 leading-relaxed [word-break:keep-all]">
        {withName(ending.story, nickname)}
      </p>
      <p className="mt-3 text-sm text-muted" data-ending-kind>
        {TIER[tier]}
        {rare && <span className="font-semibold text-ink"> · 드문 결말</span>}
        {" · "}닿는 비율 약 {oddsText(odds)}
      </p>

      <details className="group mt-3">
        <summary className="btn-quiet">
          <span className="btn-quiet-face">
            이유
            <span className="btn-quiet-mark inline-block group-open:rotate-180" aria-hidden>
              ▼
            </span>
          </span>
        </summary>
        <div className="mt-2 rounded-lg border-l-2 border-accent bg-accent-soft px-3 py-2 text-sm leading-relaxed">
          {tier === "hidden" ? (
            <p>
              드문 조건: {result.hidden?.note}. 카드 15장의 3만 2,768가지 길
              가운데 약 {oddsText(odds)}만 닿는 결말입니다.
            </p>
          ) : (
            <p>
              카드마다 생각의 결 점수를 더하면, 무작위로 넘겼을 때보다 가장
              높아진 결은 &lsquo;{name(result.schools[0])}
              &rsquo;
              {result.schools[1] && (
                <>, 그다음은 &lsquo;{name(result.schools[1])}&rsquo;</>
              )}
              입니다.{" "}
              {tier === "mix" &&
                "차이가 작아 섞인 삶으로 봅니다."}
              {tier === "deep" &&
                "모든 카드에서 이 결 쪽을 골라 짙은 삶으로 봅니다."}
            </p>
          )}
          {result.because.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-4">
              {result.because.map((c, i) => (
                <li key={`${c.questionId}-${i}`}>
                  {c.prompt} →{" "}
                  <span className="text-muted">{c.optionText}</span>
                </li>
              ))}
            </ul>
          )}
          {belongings.length > 0 && (
            <>
              <h3 className={`mt-3 ${SUBHEAD}`}>지닌 것</h3>
              <ul className="mt-1 space-y-1">
                {belongings.map((b) => (
                  <li key={b.name}>
                    {b.name}{" "}
                    <span className="text-muted">
                      · {b.stageName}: {withName(b.story, nickname)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="mt-2 text-muted">
            닮은 철학자는 자세한 테스트와 같은 방식으로 고릅니다.
          </p>
        </div>
      </details>

      {/* 생각의 결 막대: '왜 이 결말?'의 1위·2위 결을 일곱 결 전체 모양으로 보이고, 같은 모양을 견준 닮은 철학자로 이어짐 */}
      <QuickSchoolBars result={result} schools={schools} />

      <div className="mt-6 rounded-2xl border border-line bg-surface p-4 shadow-sm">
        <h3 className={SUBHEAD}>닮은 철학자</h3>
        <div className="mt-2 flex items-center gap-3">
          <Avatar id={person.id} name={person.name} size={56} />
          <div className="min-w-0">
            <p className="text-xl font-bold">{person.name}</p>
            <p className="text-sm text-muted">
              {closeness(top.similarity)} · {top.similarity}점
            </p>
          </div>
          <ModalLink
            to={{ kind: "philosopher", id: person.id, name: person.name }}
            className="btn-quiet ml-auto shrink-0"
          >
            <span className="btn-quiet-face">
              더 알아보기
              <span className="btn-quiet-mark" aria-hidden>
                ›
              </span>
            </span>
          </ModalLink>
        </div>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
          {person.years} · {person.intro}
        </p>
        {person.cards.length > 0 && (
          <>
            <h4 id="quick-cards" className={`mt-4 ${SUBHEAD}`}>
              {person.name}의 카드
            </h4>
            <ul
              aria-labelledby="quick-cards"
              className="mt-1 grid gap-2 sm:grid-cols-2"
            >
              {person.cards.map((c) => (
                <li key={c.id}>
                  <ModalLink
                    to={{ kind: "question", question: c.questionId, card: c.id }}
                    className="block h-full rounded-xl border border-line bg-bg p-3 hover:border-accent"
                  >
                    <span className="block font-semibold leading-snug">
                      {c.hook}
                    </span>
                    <span className="mt-1 block text-xs text-muted">
                      {c.question}
                    </span>
                  </ModalLink>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {/* 끝까지 읽은 뒤의 행동 한 줄: [자세한 테스트] 아래 모바일은 [다시 하기][공유] 반반, 640px 이상은 한 줄(공유는 12/14 사용자 요청) */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
        <Link href="/test/#full" className="btn-primary col-span-2">
          자세한 테스트
        </Link>
        <button type="button" className="btn-secondary" onClick={onRestart}>
          다시 하기
        </button>
        <QuickShareButton endingId={ending.id} title={ending.title} className="btn-secondary" />
      </div>
    </section>
    </ResultModals>
    </ExplainProvider>
  );
}
