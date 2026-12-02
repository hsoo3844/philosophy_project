"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ExplainProvider } from "@/components/explain/ExplainContext";
import { LimitsNote } from "@/components/explain/LimitsNote";
import { track, withShareUtm } from "@/lib/analytics/events";
import type { Philosopher, School, Test } from "@/lib/content/schema";
import { answersParam, decodeAnswers, nicknameParam, resultHash } from "@/lib/scoring/answers";
import { scoreTest } from "@/lib/scoring/score";
import { MatchBlock, type ResultCardRef } from "./MatchBlock";
import { ResultBars } from "./ResultBars";

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

type Props = {
  schoolId: string;
  test: Test;
  schools: School[];
  philosophers: Philosopher[];
  cards: ResultCardRef[];
  /** 답이 없는 링크에서 보여줄 화면(계열 소개). */
  fallback: React.ReactNode;
};

/**
 * 결과 링크(`#a=`)의 답으로 결과를 다시 계산해 보여준다. 같은 링크면 누가 열어도 같은 결과와 설명이 나온다.
 * 답이 없거나 잘못된 링크면 fallback(계열 소개)을 보여준다.
 */
export function ResultView({ schoolId, test, schools, philosophers, cards, fallback }: Props) {
  const router = useRouter();
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => "");
  const answers = useMemo(() => decodeAnswers(test, answersParam(hash)), [test, hash]);
  const nickname = nicknameParam(hash);
  const result = useMemo(() => (answers ? scoreTest(test, schools, cards, answers) : null), [answers, test, schools, cards]);
  const [copied, setCopied] = useState(false);

  // 주소의 계열과 계산한 1위가 다르면(주소를 손으로 고친 경우) 맞는 결과 주소로 옮긴다.
  useEffect(() => {
    if (answers && result && result.top !== schoolId) {
      router.replace(`/result/${result.top}/${resultHash(test, answers, nickname)}`);
    }
  }, [answers, result, schoolId, router, test, nickname]);

  if (!answers || !result) return fallback;
  if (result.top !== schoolId) return null;
  const top = schools.find((s) => s.id === result.top)!;
  const answered = Object.keys(answers).length;
  const total = test.questions.length;

  return (
    <ExplainProvider>
      <div className="space-y-10">
        <section>
          <p className="text-sm text-muted">{nickname ? `${nickname}님의 생각과 가장 가까운 계열` : "내 생각과 가장 가까운 계열"}</p>
          <h1 className="mt-1 text-3xl font-semibold">
            {top.name} <span className="tabular-nums text-accent">{result.percents[top.id]}%</span>
          </h1>
          <p className="mt-2 leading-relaxed">{top.summary}</p>
          {answered < total && (
            <p className="mt-3 rounded-lg bg-draft-soft px-3 py-2 text-sm text-draft">
              이 링크는 {total}문항 중 {answered}문항의 답으로 계산했습니다. 테스트가 바뀌기 전에 만든 링크일 수 있습니다.
            </p>
          )}
        </section>

        <ResultBars result={result} schools={schools} test={test} />
        <MatchBlock result={result} schools={schools} philosophers={philosophers} cards={cards} />

        <LimitsNote>
          {total}개 질문에 고른 답으로 나눈 비율일 뿐, 한 사람의 생각을 단정하지 않습니다. 계열 이름도 큰 흐름을 묶은
          것이라, 같은 계열 철학자끼리도 서로 다른 말을 많이 했습니다.
        </LimitsNote>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(withShareUtm(window.location.href));
              track("share", { method: "link_copy", school: result.top });
              setCopied(true);
            }}
            className="rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-surface"
          >
            {copied ? "링크를 복사했습니다" : "결과 링크 복사"}
          </button>
          <Link href="/test/" className="rounded-lg border border-line px-5 py-3 text-sm text-muted hover:text-ink">
            다시 하기
          </Link>
        </div>
        <p role="status" className="sr-only">
          {copied ? "결과 링크를 복사했습니다" : ""}
        </p>
      </div>
    </ExplainProvider>
  );
}
