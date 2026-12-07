"use client";

import Link from "next/link";
import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { WhyButton } from "@/components/explain/WhyButton";
import type { AskItem } from "@/lib/content/data";
import type { Basis, Crisis, Practice, ToOpposite } from "@/lib/content/schema";
import { josa } from "@/lib/ko/josa";

/*
 * 성장 콘텐츠 화면(사용자 승인 2026-12-03). 서비스 최종 목적 — 혼란스러운 청년이 내 상태와 와닿는 철학자를 깨닫고,
 * 삶을 이끌어 갈 기반과 힘을 얻는 것 — 에 맞춰 '오늘 해 볼 것'·'지금 묻는 질문'·'건네는 한마디'·'이 사람도 흔들렸다'를 보여 준다.
 * 근거(왜·출처·인용 수준·원문·놓친 것)는 "왜?" 하나에 접고(ExplainProvider: 한 번에 하나), 인용 수준 라벨은 항상 보인다.
 * 넘겨받는 항목은 이미 승인된 것만(src/lib/content/data.ts의 published*).
 */

const QUOTE: Record<Practice["quoteType"], { label: string; meaning: string }> = {
  direct: { label: "직접 인용", meaning: "철학자의 문장을 그대로 옮겼어요" },
  paraphrase: { label: "의역", meaning: "철학자의 말을 뜻이 바뀌지 않게 풀어 썼어요" },
  interpretation: { label: "해석", meaning: "철학자의 생각을 지금 상황에 옮겨 우리가 정리했어요" },
};

/** 인용 수준 라벨 글자(결과 카드처럼 칩 없이 한 줄로 쓸 때). */
export const QUOTE_LABEL = Object.fromEntries(Object.entries(QUOTE).map(([k, v]) => [k, v.label])) as Record<Practice["quoteType"], string>;

function QuoteBadge({ type }: { type: Practice["quoteType"] }) {
  return (
    <span className="whitespace-nowrap rounded-full border border-line px-2 py-0.5 text-xs text-muted">
      {QUOTE[type].label}
    </span>
  );
}

const basisText = (b: Basis) => `${b.work}, ${b.locus}`;

/** '{이름}이라면 오늘 이렇게' / 철학자 페이지 '오늘 해 볼 것'. */
export function PracticeList({ items, name, prefix }: { items: Practice[]; name: string; prefix: string }) {
  return (
    <ol className="space-y-3">
      {items.map((it) => {
        const panel = `${prefix}-practice-${it.id}`;
        return (
          <li key={it.id} className="rounded-xl border border-line bg-surface p-4">
            {/* 인용 수준 칩은 원문 발췌 옆에만(외부 감사 4차 #2): 행동 지시문 옆에 붙으면 지시문이 철학자의 말처럼 읽힌다.
                제목 아래에는 근거의 출처만. */}
            <h3 className="font-semibold leading-snug">{it.title}</h3>
            <p className="mt-1.5 leading-relaxed">{it.how}</p>
            <p className="mt-1.5 text-xs text-muted">근거: 『{it.source.work}』</p>
            <div className="mt-2">
              <WhyButton panelId={panel} kind="practice">
                왜 {josa(name, "이")} 이걸 권했나?
              </WhyButton>
              <ExplainPanel id={panel}>
                <p>{it.why}</p>
                {it.ko && (
                  <figure className="mt-2">
                    <div className="flex items-start justify-between gap-3">
                      <blockquote>&ldquo;{it.ko}&rdquo;</blockquote>
                      <QuoteBadge type={it.quoteType} />
                    </div>
                    {it.original && <p className="mt-1 text-xs text-muted">{it.original}</p>}
                    <figcaption className="mt-1 text-xs text-muted">
                      {QUOTE[it.quoteType].label}: {QUOTE[it.quoteType].meaning}
                    </figcaption>
                  </figure>
                )}
                <p className="mt-2 text-xs text-muted">출처: {basisText(it.source)}</p>
                <p className="mt-2 text-xs font-semibold text-muted">이 실천이 놓친 것</p>
                <p className="mt-0.5">{it.limits}</p>
              </ExplainPanel>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** '{이름}이 지금 당신에게 묻는 질문'. 답을 적거나 저장하지 않는다. */
export function AskList({ items, name }: { items: AskItem[]; name: string }) {
  return (
    <>
      <p className="mt-1 text-sm text-muted">답을 적거나 저장하지 않아요. 잠깐 떠올려 보기만 해도 돼요.</p>
      <ol className="mt-3 space-y-3">
        {items.map((q) => {
          const panel = `ask-${q.id}`;
          return (
            <li key={q.id} className="rounded-xl border border-line bg-surface p-4">
              <p className="font-semibold leading-snug">&ldquo;{q.question}&rdquo;</p>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4">
                <WhyButton panelId={panel} kind="ask">
                  왜 이 질문?
                </WhyButton>
                {q.cardHref && (
                  <Link href={q.cardHref} className="btn-quiet">
                    <span className="btn-quiet-face">
                      이 질문의 카드
                      <span aria-hidden className="btn-quiet-mark">
                        ›
                      </span>
                    </span>
                  </Link>
                )}
              </div>
              <ExplainPanel id={panel}>
                {josa(name, "이")} 직접 한 질문이 아니라, {basisText(q.basis)}의 생각을 지금 당신의 상황에 옮겨 만든
                질문이에요.
              </ExplainPanel>
            </li>
          );
        })}
      </ol>
    </>
  );
}

/** 결과 '가장 먼 1명' 블록 안: '{먼 사람}이 당신에게 건네는 한마디'. */
export function OppositeWord({ word, name }: { word: ToOpposite; name: string }) {
  return (
    <div className="mt-4 border-t border-line pt-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold text-muted">{josa(name, "이")} 당신에게 건네는 한마디</p>
        <QuoteBadge type={word.quoteType} />
      </div>
      <p className="mt-1 leading-relaxed">&ldquo;{word.text}&rdquo;</p>
      <div className="mt-1">
        <WhyButton panelId="opposite-word" kind="opposite_word">
          왜 이 말?
        </WhyButton>
        <ExplainPanel id="opposite-word">
          <p>{word.why}</p>
          <p className="mt-2 text-xs text-muted">
            근거: {basisText(word.basis)} · {QUOTE[word.quoteType].label}: {QUOTE[word.quoteType].meaning}
          </p>
        </ExplainPanel>
      </div>
    </div>
  );
}

/** 철학자 페이지 '이 사람도 흔들렸다'. */
export function CrisisStory({ crisis }: { crisis: Crisis }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="text-xs text-muted">{crisis.age}</p>
      <h3 className="mt-0.5 font-semibold leading-snug">{crisis.title}</h3>
      <p className="mt-2 leading-relaxed">{crisis.story}</p>
      <p className="mt-3 text-xs font-semibold text-muted">그때 붙잡은 생각</p>
      <p className="mt-0.5 leading-relaxed">{crisis.heldOnto}</p>
      <p className="mt-3 text-xs text-muted">출처: {crisis.sources.map(basisText).join(" · ")}</p>
      {crisis.uncertain && (
        <div className="mt-1">
          <WhyButton panelId="crisis-uncertain" kind="crisis">
            확실하지 않은 점
          </WhyButton>
          <ExplainPanel id="crisis-uncertain">{crisis.uncertain}</ExplainPanel>
        </div>
      )}
    </div>
  );
}
