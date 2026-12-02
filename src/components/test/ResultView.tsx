"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ExplainProvider } from "@/components/explain/ExplainContext";
import { LimitsNote } from "@/components/explain/LimitsNote";
import { track } from "@/lib/analytics/events";
import type { Philosopher, School, Test } from "@/lib/content/schema";
import { parseResultHash, resultHash } from "@/lib/scoring/answers";
import { rankPeople } from "@/lib/scoring/people";
import { scoreTest } from "@/lib/scoring/score";
import { thinkingStyle } from "@/lib/scoring/style";
import { PeopleBlock, type ResultCardRef } from "./PeopleBlock";
import { ResultBars } from "./ResultBars";
import { StyleBlock } from "./StyleBlock";

function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

type Props = {
  /** 주소의 철학자 id(/result/[person]/). */
  personId: string;
  test: Test;
  schools: School[];
  philosophers: Philosopher[];
  cards: ResultCardRef[];
  /** 답이 없는 링크에서 보여줄 화면(철학자 소개). */
  fallback: React.ReactNode;
};

/**
 * 결과 링크(`#a=`)의 답으로 결과를 다시 계산해 보여준다. 같은 링크면 누가 열어도 같은 사람과 설명이 나온다.
 * 답이 없거나 잘못된 링크면 fallback을 보여준다.
 */
export function ResultView({ personId, test, schools, philosophers, cards, fallback }: Props) {
  const router = useRouter();
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => "");
  const parsed = useMemo(() => parseResultHash(test, hash), [test, hash]);
  const answers = parsed?.answers ?? null;
  const nickname = parsed?.nickname ?? null;
  const result = useMemo(() => (answers ? scoreTest(test, schools, answers) : null), [answers, test, schools]);
  const ranking = useMemo(() => (result ? rankPeople(result, test, schools, philosophers) : null), [result, test, schools, philosophers]);
  const [copied, setCopied] = useState(false);
  const topId = ranking?.[0].id;

  // 주소의 철학자와 계산한 1위가 다르면(주소를 손으로 고친 경우 등) 맞는 결과 주소로 옮긴다.
  useEffect(() => {
    if (answers && topId && topId !== personId) {
      router.replace(`/result/${topId}/${resultHash(test, answers, nickname)}`);
    }
  }, [answers, topId, personId, router, test, nickname]);

  if (!answers || !result || !ranking) return fallback;
  if (topId !== personId) return null;
  const answered = Object.keys(answers).length;
  const total = test.questions.length;

  return (
    <ExplainProvider>
      <div className="space-y-12">
        {answered < total && (
          <p className="rounded-lg bg-draft-soft px-3 py-2 text-sm text-draft">
            이 링크는 {total}문항 중 {answered}문항의 답으로 계산했습니다. 테스트가 바뀌기 전에 만든 링크일 수 있습니다.
          </p>
        )}

        <StyleBlock
          style={thinkingStyle(result, test, schools)}
          schools={schools}
          me={nickname ? `${nickname}님` : "나"}
          percents={result.percents}
        />

        <PeopleBlock
          result={result}
          ranking={ranking}
          nickname={nickname}
          schools={schools}
          philosophers={philosophers}
          cards={cards}
          test={test}
          answers={answers}
        />

        <ResultBars result={result} schools={schools} test={test} />

        <LimitsNote>
          {total}개 질문에 고른 답으로 나눈 비율과, 철학자의 생각을 숫자로 거칠게 줄인 성향을 견준 결과일 뿐이에요. 한
          사람의 생각을 단정하지 않고, 닮은 철학자도 &lsquo;이 사람의 책을 읽어 보면 반가울 것&rsquo; 정도의 뜻이에요.
        </LimitsNote>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={async () => {
              // 짧은 형식으로 다시 만들어 복사한다(예전 형식으로 들어온 링크도 짧아진다).
              await navigator.clipboard.writeText(`${window.location.origin}/result/${personId}/${resultHash(test, answers, nickname)}`);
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
