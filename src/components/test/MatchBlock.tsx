"use client";

import Link from "next/link";
import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { WhyButton } from "@/components/explain/WhyButton";
import type { Philosopher, School } from "@/lib/content/schema";
import { josa, josaOnly } from "@/lib/ko/josa";
import type { ScoreResult } from "@/lib/scoring/score";

/** 결과 화면에 필요한 카드 정보. 검수 전 카드는 hook이 null이라 링크하지 않는다. */
export type ResultCardRef = { id: string; philosopher: string; question: string; hook: string | null };

type Props = {
  result: ScoreResult;
  schools: School[];
  philosophers: Philosopher[];
  cards: ResultCardRef[];
};

function Person({ p, label }: { p: Philosopher; label: string }) {
  return (
    <>
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className="mt-1 text-xl font-semibold">
        <Link href={`/philosophers/${p.id}/`} className="underline decoration-line underline-offset-4 hover:text-accent">
          {p.name}
        </Link>{" "}
        <span className="text-sm font-normal text-muted">· {p.years}</span>
      </p>
      <p className="mt-1 text-sm leading-relaxed">{p.intro}</p>
    </>
  );
}

/** 닮은 철학자와 반대편 철학자. 둘 다 "왜?"를 열면 내 답에서 나온 근거가 보인다. */
export function MatchBlock({ result, schools, philosophers, cards }: Props) {
  const person = new Map(philosophers.map((p) => [p.id, p]));
  const school = new Map(schools.map((s) => [s.id, s]));
  const match = person.get(result.match.philosopherId)!;
  const opposite = person.get(result.opposite.philosopherId)!;
  const top = school.get(result.top)!;
  const low = school.get(result.low)!;
  const others = top.philosophers.filter((id) => id !== match.id).map((id) => person.get(id)?.name);
  const { contrast } = result.opposite;
  const tiedLow = schools.filter((s) => result.totals[s.id] === result.totals[low.id]).length;

  return (
    <div className="grid items-start gap-4 sm:grid-cols-2">
      <section aria-label="닮은 철학자" className="rounded-xl border border-line bg-surface p-5">
        <Person p={match} label="닮은 철학자" />
        <div className="mt-3">
          <WhyButton panelId="why-match" kind="match">
            왜 {match.name}?
          </WhyButton>
          <ExplainPanel id="why-match">
            <p>
              1위가 {top.name} 계열({result.percents[top.id]}%)이고, {josa(match.name, "은")} 이 계열의 철학자입니다.
            </p>
            {result.match.echoes.length > 0 ? (
              <ul className="mt-2 space-y-2">
                {result.match.echoes.map((e) => {
                  const card = cards.find((c) => c.id === e.cardId);
                  return (
                    <li key={e.questionId}>
                      내가 고른 &lsquo;{e.optionText}&rsquo;{josaOnly(e.optionText, "은")} {match.name}의 생각과 가깝습니다.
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
            ) : (
              others.length > 0 && (
                <p className="mt-2">
                  이 계열에는 {others.join(", ")}도 있습니다. 고른 답 중 특정 철학자의 카드와 이어지는 답이 없어, 계열의
                  대표 철학자를 보여줍니다.
                </p>
              )
            )}
          </ExplainPanel>
        </div>
      </section>

      <section aria-label="반대편 철학자" className="rounded-xl border border-line bg-surface p-5">
        <Person p={opposite} label="반대편에서 볼 철학자" />
        {contrast && (
          <p className="mt-3 text-sm leading-relaxed">
            &lsquo;{contrast.prompt}&rsquo;에서 나는 &lsquo;{contrast.chosenText}&rsquo;{josaOnly(contrast.chosenText, "을")} 골랐지만, {opposite.name}에
            가까운 답은 &lsquo;{contrast.altText}&rsquo;였습니다.
          </p>
        )}
        <div className="mt-3">
          <WhyButton panelId="why-opposite" kind="opposite">
            왜 {opposite.name}?
          </WhyButton>
          <ExplainPanel id="why-opposite">
            점수가 가장 낮은 계열은 {low.name}({result.percents[low.id]}%)입니다.
            {tiedLow > 1 &&
              ` ${tiedLow}개 계열이 ${result.percents[low.id]}%로 같아서, 그중 정해진 계열 순서(A→G)에서 가장 뒤에 있는 ${josa(low.name, "을")} 골랐습니다.`}{" "}
            {josa(opposite.name, "은")} 이 계열의 대표 철학자입니다. 대비 문장은 내가 고르지 않은 답 가운데 {low.name} 계열 점수가 가장 큰 답을 골라 만들었습니다.
            나와 가장 먼 생각을 한 번쯤 들어보라는 뜻이지, 틀렸다는 뜻이 아닙니다.
          </ExplainPanel>
        </div>
      </section>
    </div>
  );
}
