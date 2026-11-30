"use client";

import Link from "next/link";
import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { WhyButton } from "@/components/explain/WhyButton";
import type { School, Test } from "@/lib/content/schema";
import type { ScoreResult } from "@/lib/scoring/score";

type Props = { result: ScoreResult; schools: School[]; test: Test };

/** 계열별 비율 막대. 막대마다 "왜?"를 열면 그 점수를 준 내 답이 그대로 나온다. */
export function ResultBars({ result, schools, test }: Props) {
  const byId = new Map(schools.map((s) => [s.id, s]));
  const sum = Object.values(result.totals).reduce((a, b) => a + b, 0);
  const relatedOf = (questionId: string) => test.questions.find((q) => q.id === questionId)?.relatedQuestion;

  return (
    <section aria-labelledby="bars-title">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="bars-title" className="font-semibold">
          계열별 비율
        </h2>
        <WhyButton panelId="result-order" kind="result_order">
          왜 이 순서?
        </WhyButton>
      </div>
      <ExplainPanel id="result-order">
        고른 답마다 2점이 가까운 계열에 들어갑니다(한 계열에 2점, 또는 두 계열에 1점씩). 비율은 전체 {sum}점 중 각 계열이
        받은 점수이고, 점수가 높은 순으로 놓았습니다. 동점이면 정해진 계열 순서(A→G)를 따르므로 같은 답이면 항상 같은
        결과가 나옵니다.
      </ExplainPanel>

      <ol className="mt-4 space-y-4">
        {result.ranking.map((id, i) => {
          const school = byId.get(id)!;
          const pct = result.percents[id];
          const list = result.contributions[id];
          const panelId = `bar-${id}`;
          return (
            <li key={id}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className={i === 0 ? "font-semibold" : undefined}>
                  {school.name} <span className="text-xs text-muted">· {school.summary}</span>
                </span>
                <span className="shrink-0 tabular-nums">{pct}%</span>
              </div>
              <div className="mt-1.5 h-2 rounded-full bg-line" aria-hidden>
                <div
                  className={`h-2 rounded-full ${i === 0 ? "bg-accent" : "bg-muted"}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="mt-1">
                <WhyButton panelId={panelId} kind="result_bar">
                  왜 {pct}%?
                </WhyButton>
                <ExplainPanel id={panelId}>
                  {list.length === 0 ? (
                    <p>고른 답 가운데 {school.name} 계열에 점수를 준 답이 없습니다.</p>
                  ) : (
                    <>
                      <p>
                        전체 {sum}점 중 {result.totals[id]}점. 이 점수를 준 내 답:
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
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
