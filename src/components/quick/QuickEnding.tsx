"use client";

import Link from "next/link";
import { Avatar } from "@/components/avatar/Avatar";
import { closeness } from "@/lib/scoring/people";
import type { QuickResult } from "@/lib/quick/flow";
import { withName } from "@/lib/quick/name";
import { lookFromNames } from "@/lib/quick/portrait";
import { LifePortrait } from "./LifePortrait";
import { QuickSchoolBars } from "./QuickSchoolBars";

export type PersonInfo = {
  id: string;
  name: string;
  years: string;
  intro: string;
  profile: Record<string, number>;
  /** 공개 카드 1~2장(질문 팝업으로 열림). */
  cards: { id: string; hook: string; href: string; question: string }[];
};

type Props = {
  result: QuickResult;
  schools: { id: string; name: string }[];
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
 * 1단계 결말 화면: 맨 위 '살아온 삶' 그림(LifePortrait) → 결말 이름·이야기 → 닿는 비율(무작위 기준) → '왜 이 결말?'(접힘) → 닮은 철학자와 그 카드 1~2장 → 2단계 테스트.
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
  const name = (id: string) => schools.find((s) => s.id === id)?.name ?? id;
  const rare = tier === "hidden" || odds < 0.01;
  // 맨 위 '살아온 삶' 그림: 지닌 것 이름으로 여든 살 모습을 다시 만든다(같은 답 → 같은 그림)
  const look = lookFromNames(belongings.map((b) => b.name));
  return (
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
          className="block text-base font-semibold text-muted"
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
        {" · "}이 결말에 닿는 비율 약 {oddsText(odds)}
      </p>

      <details className="mt-3">
        <summary className="btn-quiet">
          <span className="btn-quiet-face">
            왜 이 결말?
            <span className="btn-quiet-mark" aria-hidden>
              ▼
            </span>
          </span>
        </summary>
        <div className="mt-2 rounded-lg border-l-2 border-accent bg-accent-soft px-3 py-2 text-sm leading-relaxed">
          {tier === "hidden" ? (
            <p>
              드문 조건에 닿았어요: {result.hidden?.note}. 카드 15장을 무작위로
              넘기는 3만 2,768가지 길 가운데 약 {oddsText(odds)}만 이 결말에
              닿아요.
            </p>
          ) : (
            <p>
              넘긴 카드마다 정해 둔 생각의 결 점수를 더해, 무작위로 넘겼을
              때보다 가장 많이 높아진 결은 &lsquo;{name(result.schools[0])}
              &rsquo;
              {result.schools[1] && (
                <>, 그다음은 &lsquo;{name(result.schools[1])}&rsquo;</>
              )}
              이에요.{" "}
              {tier === "mix" &&
                "다만 차이가 크지 않아 여러 결이 섞인 삶으로 보았어요."}
              {tier === "deep" &&
                "이 결 쪽을 모든 카드에서 골라 한쪽으로 짙은 삶으로 보았어요."}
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
              <h3 className="mt-3 font-semibold">이 사람이 지닌 것</h3>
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
            닮은 철학자는 자세한 테스트와 같은 방식(내 결 점수의 모양과 철학자
            성향 견주기)으로 골랐어요.
          </p>
        </div>
      </details>

      {/* 생각의 결 막대: '왜 이 결말?'의 1위·2위 결을 일곱 결 전체 모양으로 보이고, 같은 모양을 견준 닮은 철학자로 이어짐 */}
      <QuickSchoolBars result={result} schools={schools} who={nickname} />

      <div className="mt-6 rounded-2xl border border-line bg-surface p-4 shadow-sm">
        <h3 className="text-xs text-muted">이 삶과 닮은 철학자</h3>
        <div className="mt-2 flex items-center gap-3">
          <Avatar id={person.id} name={person.name} size={56} />
          <div className="min-w-0">
            <p className="text-xl font-bold">{person.name}</p>
            <p className="text-sm text-muted">
              {closeness(top.similarity)} · {top.similarity}점
            </p>
          </div>
          <Link
            href={`/philosophers/${person.id}/`}
            className="btn-quiet ml-auto shrink-0"
          >
            <span className="btn-quiet-face">
              더 알아보기
              <span className="btn-quiet-mark" aria-hidden>
                ›
              </span>
            </span>
          </Link>
        </div>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
          {person.years} · {person.intro}
        </p>
        {person.cards.length > 0 && (
          <>
            <h4 id="quick-cards" className="mt-4 text-xs text-muted">
              {person.name}의 카드
            </h4>
            <ul
              aria-labelledby="quick-cards"
              className="mt-1 grid gap-2 sm:grid-cols-2"
            >
              {person.cards.map((c) => (
                <li key={c.id}>
                  <Link
                    href={c.href}
                    className="block h-full rounded-xl border border-line bg-bg p-3 hover:border-accent"
                  >
                    <span className="block font-semibold leading-snug">
                      {c.hook}
                    </span>
                    <span className="mt-1 block text-xs text-muted">
                      {c.question}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link href="/test/#full" className="btn-primary">
          자세한 테스트로 더 알아보기
        </Link>
        <button type="button" className="btn-secondary" onClick={onRestart}>
          처음부터 다시 걷기
        </button>
      </div>
    </section>
  );
}
