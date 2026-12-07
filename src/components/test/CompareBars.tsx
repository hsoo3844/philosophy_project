"use client";

import Link from "next/link";
import { useExplain, whyButtonId } from "@/components/explain/ExplainContext";
import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { WhyButton } from "@/components/explain/WhyButton";
import { track } from "@/lib/analytics/events";
import type { School, Test } from "@/lib/content/schema";
import type { ScoreResult } from "@/lib/scoring/score";
import type { ThinkingStyle } from "@/lib/scoring/style";
import { josa } from "@/lib/ko/josa";

type Props = {
  result: ScoreResult;
  schools: School[];
  test: Test;
  style: ThinkingStyle;
  me: string;
  /** 견줄 철학자(가장 닮은 사람). profile = 그 사람이 이 테스트를 성향대로 답했을 때의 기대 비율(Philosopher.bars, 내 막대와 같은 식). */
  person: { name: string; school: string; profile: Record<string, number> };
};

/**
 * 그 사람 막대: 그 사람 결 색 빗금(틈은 비워 트랙이 보임). 색만으로 나와 가르지 않게 모양도 다르게(내 막대는 채운 파랑).
 * 대비(막대 색 vs 트랙 line): 파랑 밝게 5.95·어둡게 5.47, 결 색 밝게 4.37~4.87·어둡게 6.82~7.30.
 */
const theirFill = "repeating-linear-gradient(135deg, var(--sc) 0 3px, transparent 3px 5px)";

const gapText = (g: number) => (g > 0 ? `+${g}%p` : g < 0 ? `−${-g}%p` : "±0%p");

/**
 * 결과 화면 '나 vs 가장 닮은 철학자' 계열 막대(사용자 요청 2026-12-03: 아래 '계열별 비율' 목록을 없애고 여기로 합침).
 * - 순서 = 생각 스타일과 같은 기준(평균적인 답보다 높은 %p 순, 같으면 계열 순서). 첫 줄이 결론 계열(이름 굵게).
 * - 색(사용자 2026-12-04 "둘 다 검은색이라 보기 힘들어"): 나 = 채운 파랑(근거 막대), 그 사람 = 그 사람 결 색 빗금. 범례도 같은 모양.
 * - 줄마다 내 %·평균 대비 %p·그 사람 %, 평균적인 답은 세로선.
 * - 줄 전체가 "왜?" 버튼(44px 이상, 한 번에 하나, Esc로 그 줄로): 그 점수를 준 내 답과 관련 질문 링크(설명 가능성 원칙상 반드시 남김).
 */
export function CompareBars({ result, schools, test, style, me, person }: Props) {
  const { openId, toggle } = useExplain();
  const sum = Object.values(result.totals).reduce((a, b) => a + b, 0);
  const relatedOf = (questionId: string) => test.questions.find((q) => q.id === questionId)?.relatedQuestion;
  const order = [...schools].sort((a, b) => style.gap[b.id] - style.gap[a.id] || schools.indexOf(a) - schools.indexOf(b));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-hidden>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-3 rounded-sm bg-accent" /> {me}
          </span>
          <span className="flex items-center gap-1" data-school={person.school}>
            <span className="inline-block h-2 w-3 rounded-sm" style={{ background: theirFill }} /> {person.name}(성향대로 답했다면)
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-3 w-0.5 bg-ink" /> 평균적인 답
          </span>
        </p>
        <WhyButton panelId="result-order" kind="result_order">
          왜 이 순서?
        </WhyButton>
      </div>
      <ExplainPanel id="result-order">
        고른 답마다 2점이 가까운 생각의 결에 들어가고, 비율은 전체 {sum}점 중 각 결의 점수예요. 누구나 고르기 쉬운 답 때문에 원래
        높게 나오는 결이 있어서, 비율이 아니라 평균적인 답(세로선)보다 얼마나 높은지(%p) 순서로 놓았어요. 파란 막대가 나, 빗금
        막대가 {person.name}이고, 맨 위 줄이 생각 스타일의 바탕이 된 결이에요. 철학자 막대는 그 사람이 이 {test.questions.length}문항을 성향대로 답했을 때 평균적으로 나올 비율이에요(대표 성향은 더 뾰족해요). 줄을 누르면 그 점수를 준 내 답이 나와요.
      </ExplainPanel>

      <ol className="mt-2 space-y-1" aria-label={`${josa(me, "과")} ${person.name}의 생각의 결 비율`}>
        {order.map((s) => {
          const id = s.id;
          const pct = result.percents[id] ?? 0;
          const theirs = person.profile[id] ?? 0;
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
                className="-mx-2 block min-h-11 w-[calc(100%+1rem)] rounded-lg px-2 py-1.5 text-left transition hover:bg-accent-soft aria-expanded:bg-accent-soft"
              >
                <span className="flex items-baseline justify-between gap-3 text-sm">
                  <span className={isMain ? "font-semibold" : undefined}>{s.name}</span>
                  <span className="shrink-0 tabular-nums">
                    {pct}% <span className="text-xs text-muted">{gapText(style.gap[id])}</span>
                    <span className="text-muted"> · {theirs}%</span>{" "}
                    <span aria-hidden className="text-[0.7em] text-accent">
                      {open ? "▲" : "▼"}
                    </span>
                  </span>
                </span>
                <span className="relative mt-1 block h-1.5 rounded-full bg-line" aria-hidden>
                  <span className="block h-1.5 rounded-full bg-accent" style={{ width: `${pct}%` }} />
                  <span className="absolute -top-0.5 block h-2.5 w-0.5 bg-ink" style={{ left: `${base}%` }} />
                </span>
                <span className="mt-1 block h-1.5 rounded-full bg-line" aria-hidden data-school={person.school}>
                  <span className="block h-1.5 rounded-full" data-their-bar style={{ width: `${theirs}%`, background: theirFill }} />
                </span>
                <span className="sr-only">
                  : {me} {pct}%(평균적인 답 {base}%), {person.name} {theirs}%. 왜 {pct}%인지 점수를 준 내 답 보기
                </span>
              </button>
              <ExplainPanel id={panelId}>
                {list.length === 0 ? (
                  <p>&lsquo;{s.name}&rsquo;에 점수를 준 답이 없어요. 평균적인 답이라면 {base}%예요.</p>
                ) : (
                  <>
                    <p>
                      전체 {sum}점 중 {result.totals[id]}점, 평균적인 답이라면 {base}%예요. 이 점수를 준 내 답:
                    </p>
                    <ul className="mt-1.5 space-y-1.5">
                      {list.map((c) => {
                        const related = relatedOf(c.questionId);
                        return (
                          <li key={c.questionId}>
                            &lsquo;{c.optionText}&rsquo; <span className="tabular-nums">+{c.points}</span>
                            <span className="block text-xs text-muted">
                              {c.prompt}
                              {related && (
                                <>
                                  {" "}
                                  <Link href={`/q/${related}/`} className="text-accent underline underline-offset-4">
                                    이 질문, 철학자들은?
                                  </Link>
                                </>
                              )}
                            </span>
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
    </div>
  );
}
