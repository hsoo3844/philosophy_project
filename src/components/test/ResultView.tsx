"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { ExplainProvider } from "@/components/explain/ExplainContext";
import { feedbackEnabled, feedbackHref } from "@/components/feedback/FeedbackForm";
import type { ResultGrowth } from "@/lib/content/data";
import type { Cheer, Philosopher, School, Test } from "@/lib/content/schema";
import { hasAnswerCode, parseResultHash, resultHash } from "@/lib/scoring/answers";
import { closeness, rankPeople } from "@/lib/scoring/people";
import { scoreTest } from "@/lib/scoring/score";
import { thinkingStyle } from "@/lib/scoring/style";
import { PeopleBlock, featureLines, type ResultCardRef } from "./PeopleBlock";
import { HomeCta } from "./HomeCta";
import { ShareButtons } from "./ShareButtons";

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function BrokenLink() {
  return (
    <section aria-labelledby="broken-title">
      <p className="text-sm text-muted">성향 테스트 결과</p>
      <h1 id="broken-title" className="mt-1 text-2xl font-semibold leading-snug">
        이 결과 링크는 다시 계산할 수 없어요
      </h1>
      <p className="mt-3 leading-relaxed text-muted">
        링크에 답이 담겨 있지만, 테스트 문항이 바뀌었거나 링크 일부가 잘려서 같은 결과를 다시 만들 수 없어요. 잘못된
        결과를 보여 주지 않으려고 계산하지 않았어요. 테스트를 다시 하면 지금 기준의 결과와 그 이유를 볼 수 있어요.
      </p>
      <Link href="/test/" className="mt-6 inline-block rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-surface">
        테스트 다시 하기
      </Link>
    </section>
  );
}

type Props = {
  /** 주소의 철학자 id(/result/[person]/). */
  personId: string;
  test: Test;
  schools: School[];
  philosophers: Philosopher[];
  cards: ResultCardRef[];
  /** 성장 콘텐츠(승인 항목만): 오늘 해 볼 것·지금 묻는 질문·건네는 한마디. */
  growth: ResultGrowth;
  /** 이 주소 철학자의 응원 한 문장(승인된 것만, 없으면 null → 생각의 결 공통 문장). */
  cheer?: Cheer | null;
  /** 답이 없는 링크에서 보여줄 화면(철학자 소개). */
  fallback: React.ReactNode;
};

/**
 * 결과 링크(`#a=`)의 답으로 결과를 다시 계산해 보여준다. 같은 링크면 누가 열어도 같은 사람과 설명이 나온다.
 * 답이 없거나 잘못된 링크면 fallback을 보여준다.
 */
export function ResultView({ personId, test, schools, philosophers, cards, growth, cheer = null, fallback }: Props) {
  const router = useRouter();
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => "");
  const parsed = useMemo(() => parseResultHash(test, hash), [test, hash]);
  const answers = parsed?.answers ?? null;
  const nickname = parsed?.nickname ?? null;
  const result = useMemo(() => (answers ? scoreTest(test, schools, answers) : null), [answers, test, schools]);
  const ranking = useMemo(
    () => (result ? rankPeople(result, test, schools, philosophers, personId) : null),
    [result, test, schools, philosophers, personId],
  );
  const topId = ranking?.[0].id;

  // 주소의 철학자와 계산한 1위가 다르면(주소를 손으로 고친 경우 등) 맞는 결과 주소로 옮긴다.
  useEffect(() => {
    if (answers && topId && topId !== personId) {
      router.replace(`/result/${topId}/${resultHash(test, answers, nickname)}`);
    }
  }, [answers, topId, personId, router, test, nickname]);

  // 주소에 답 코드(#r= 또는 #a=)가 있는데 풀 수 없으면(테스트가 바뀌었거나 링크가 잘림) '답이 없는 링크'와 구분한다.
  // 이때는 주소의 철학자를 결과처럼 보여 주지 않는다(감사 2차 12/3: 거짓 안내 '답이 담겨 있지 않아').
  if (!answers && hasAnswerCode(hash)) return <BrokenLink />;
  if (!answers || !result || !ranking) return fallback;
  if (topId !== personId) return null;
  const style = thinkingStyle(result, test, schools);
  const person = philosophers.find((p) => p.id === personId)!;
  const mainSchool = schools.find((s) => s.id === style.main)!;
  const extraSchool = style.extra ? schools.find((s) => s.id === style.extra)! : null;
  const answered = Object.keys(answers).length;
  const total = test.questions.length;

  return (
    <ExplainProvider>
      <div className="space-y-8">
        {answered < total && (
          <p className="rounded-lg bg-draft-soft px-3 py-2 text-sm text-draft">
            이 링크는 {total}문항 중 {answered}문항의 답으로 계산했습니다. 테스트가 바뀌기 전에 만든 링크일 수 있습니다.
          </p>
        )}

        {/* 4묶음(12/3): 결론 카드 → 이 사람이 당신에게 → 다른 철학자와 비교 → 다음 행동(홈 + 공유) */}
        <PeopleBlock
          result={result}
          ranking={ranking}
          nickname={nickname}
          schools={schools}
          philosophers={philosophers}
          cards={cards}
          growth={growth}
          cheer={cheer}
          style={style}
          test={test}
          answers={answers}
        />

        <HomeCta personId={personId} name={person.name}>
        <ShareButtons
          resultUrl={`${typeof window === "undefined" ? "" : window.location.origin}/result/${personId}/${resultHash(test, answers, nickname)}`}
          personName={philosophers.find((p) => p.id === personId)!.name}
          personId={personId}
          nickname={nickname}
          school={result.top}
          questionCount={total}
          image={{
            grade: `${closeness(ranking[0].similarity)} · ${ranking[0].similarity}점`,
            persona: mainSchool.persona,
            styleLines: [`‘${mainSchool.name}’ 쪽이 가장 두드러져요`, ...(extraSchool ? [`+ ‘${extraSchool.name}’ 한 스푼`] : [])],
            cheer: cheer?.text ?? mainSchool.strength,
            // 이미지는 4줄까지: 생각 방식 2줄 + (한 스푼 또는 3번째 생각) + 조심할 점
            features: (() => {
              const all = featureLines(mainSchool, extraSchool);
              const watch = all[all.length - 1];
              return [...all.slice(0, extraSchool ? 2 : 3), ...(extraSchool ? [all[3]] : []), watch];
            })(),
            mainSchool: mainSchool.id,
            personSchool: person.school,
          }}
        />
        </HomeCta>

        {feedbackEnabled && (
          <p className="text-sm text-muted">
            결과가 어색하거나 하고 싶은 말이 있나요?{" "}
            {/* 경로만 넘긴다: 주소의 #a=…(답·닉네임)는 의견에 담기지 않는다 */}
            <Link href={feedbackHref(`/result/${personId}/`)} className="underline underline-offset-4 hover:text-ink">
              의견 보내기
            </Link>
          </p>
        )}
      </div>
    </ExplainProvider>
  );
}
