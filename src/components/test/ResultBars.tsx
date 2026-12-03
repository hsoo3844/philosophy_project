"use client";

import Link from "next/link";
import { useExplain, whyButtonId } from "@/components/explain/ExplainContext";
import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { WhyButton } from "@/components/explain/WhyButton";
import { track } from "@/lib/analytics/events";
import type { School, Test } from "@/lib/content/schema";
import type { ScoreResult } from "@/lib/scoring/score";
import type { ThinkingStyle } from "@/lib/scoring/style";

type Props = { result: ScoreResult; schools: School[]; test: Test; style: ThinkingStyle };

const gapText = (g: number) => (g > 0 ? `+${g}%p` : g < 0 ? `−${-g}%p` : "±0%p");

/**
 * 계열별 비율. 생각 스타일 결론과 같은 기준으로 놓는다(외부 디자인 리뷰 2026-12-03: 결론은 '불교 쪽이 두드러짐'인데
 * 목록 맨 위 파란 막대는 염세였다). 순서 = 평균적인 답보다 높은 정도(%p), 파란 막대 = 결론 계열 하나.
 * 줄 전체가 "왜?" 버튼(44px 이상)이고, 열면 그 점수를 준 내 답이 그대로 나온다. 계산(scoreTest)은 그대로, 표시만.
 */
export function ResultBars({ result, schools, test, style }: Props) {
  const { openId, toggle } = useExplain();
  const byId = new Map(schools.map((s) => [s.id, s]));
  const sum = Object.values(result.totals).reduce((a, b) => a + b, 0);
  const relatedOf = (questionId: string) => test.questions.find((q) => q.id === questionId)?.relatedQuestion;
  // thinkingStyle과 같은 정렬: 평균 대비 높은 순, 같으면 계열 순서(A→G)
  const order = [...schools]
    .sort((a, b) => style.gap[b.id] - style.gap[a.id] || schools.indexOf(a) - schools.indexOf(b))
    .map((s) => s.id);

  return (
    <section aria-labelledby="bars-title">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="bars-title" className="font-semibold">
          계열별 비율 <span className="text-sm font-normal text-muted">평균보다 두드러진 순</span>
        </h2>
        <WhyButton panelId="result-order" kind="result_order">
          왜 이 순서?
        </WhyButton>
      </div>
      <ExplainPanel id="result-order">
        고른 답마다 2점이 가까운 계열에 들어갑니다(한 계열에 2점, 또는 두 계열에 1점씩). 비율은 전체 {sum}점 중 각 계열이
        받은 점수예요. 다만 누구나 고르기 쉬운 답 때문에 원래 높게 나오는 계열이 있어서, 비율이 아니라 평균적인 답(막대의
        세로선)보다 얼마나 높은지(%p) 순서로 놓았어요. 맨 위 파란 막대가 생각 스타일의 바탕 계열이에요. 같으면 정해진 계열
        순서(A→G)를 따르므로 같은 답이면 항상 같은 결과가 나옵니다.
      </ExplainPanel>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted" aria-hidden>
        <span className="inline-block h-3 w-0.5 bg-ink" /> 평균적인 답 · 오른쪽 작은 숫자는 평균과의 차이
      </p>

      <ol className="mt-2 space-y-1">
        {order.map((id) => {
          const school = byId.get(id)!;
          const pct = result.percents[id];
          const gap = style.gap[id];
          const base = style.baseline[id];
          const isMain = id === style.main;
          const list = result.contributions[id];
          const panelId = `bar-${id}`;
          const open = openId === panelId;
          return (
            <li key={id}>
              <button
                type="button"
                id={whyButtonId(panelId)}
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => {
                  if (!open) track("explain_open", { kind: "result_bar" });
                  toggle(panelId);
                }}
                className="-mx-2 block min-h-11 w-[calc(100%+1rem)] rounded-lg px-2 py-2 text-left transition hover:bg-accent-soft aria-expanded:bg-accent-soft"
              >
                <span className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0">
                    <span className={isMain ? "font-semibold" : undefined}>{school.name}</span>{" "}
                    <span className="text-xs text-muted">· {school.summary}</span>
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {pct}% <span className="text-xs text-muted">{gapText(gap)}</span>{" "}
                    <span aria-hidden className="text-[0.7em] text-accent">
                      {open ? "▲" : "▼"}
                    </span>
                  </span>
                </span>
                <span className="relative mt-1.5 block h-2 rounded-full bg-line" aria-hidden>
                  <span
                    className={`block h-2 rounded-full ${isMain ? "bg-accent" : "bg-muted"}`}
                    style={{ width: `${pct}%` }}
                  />
                  <span className="absolute -top-0.5 block h-3 w-0.5 bg-ink" style={{ left: `${base}%` }} />
                </span>
                <span className="sr-only">
                  : 평균적인 답 {base}%. 왜 {pct}%인지 점수를 준 내 답 보기
                </span>
              </button>
              <ExplainPanel id={panelId}>
                {list.length === 0 ? (
                  <p>고른 답 가운데 {school.name} 계열에 점수를 준 답이 없습니다. 평균적인 답이라면 {base}%예요.</p>
                ) : (
                  <>
                    <p>
                      전체 {sum}점 중 {result.totals[id]}점({pct}%). 평균적인 답이라면 {base}%예요. 이 점수를 준 내 답:
                    </p>
                    <ul className="mt-2 space-y-2">
                      {list.map((c) => {
                        const related = relatedOf(c.questionId);
                        return (
                          <li key={c.questionId}>
                            <span className="text-muted">{c.prompt}</span>
                            <br />→ &lsquo;{c.optionText}&rsquo; <span className="tabular-nums">+{c.points}</span>
                            {related && (
                              <>
                                {" "}
                                <Link href={`/q/${related}/`} className="text-xs text-accent underline underline-offset-4">
                                  이 질문, 철학자들은?
                                </Link>
                              </>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )}
              </ExplainPanel>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
