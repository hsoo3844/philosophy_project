"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Card, School, Test } from "@/lib/content/schema";
import { track } from "@/lib/analytics/events";
import { resultHash } from "@/lib/scoring/answers";
import { scoreTest, type Answers } from "@/lib/scoring/score";
import { QuestionStep } from "./QuestionStep";

type Props = {
  test: Test;
  schools: School[];
  cardRefs: Pick<Card, "id" | "philosopher">[];
};

/** 성향 테스트. 마지막 문항을 마치면 답을 담은 결과 링크로 이동한다. 답은 서버로 보내지 않는다. */
export function TestFlow({ test, schools, cardRefs }: Props) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const question = test.questions[step];
  const last = step === test.questions.length - 1;
  const chosen = answers[question.id];

  function next() {
    if (!chosen) return;
    if (!last) {
      setStep(step + 1);
      return;
    }
    const { top } = scoreTest(test, schools, cardRefs, answers);
    track("test_complete", { top });
    router.push(`/result/${top}/${resultHash(test, answers)}`);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        next();
      }}
    >
      <QuestionStep
        question={question}
        index={step}
        total={test.questions.length}
        value={chosen}
        onChange={(optionId) => {
          if (Object.keys(answers).length === 0) track("test_start", {});
          setAnswers({ ...answers, [question.id]: optionId });
        }}
      />
      <div className="mt-8 flex gap-3">
        {step > 0 && (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            className="rounded-lg border border-line px-5 py-3 text-sm text-muted hover:text-ink"
          >
            이전
          </button>
        )}
        <button
          type="submit"
          disabled={!chosen}
          className="flex-1 rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-surface disabled:cursor-not-allowed disabled:opacity-40"
        >
          {last ? "결과 보기" : "다음"}
        </button>
      </div>
      <p className="mt-6 text-xs leading-relaxed text-muted">
        정답은 없습니다. 가장 가까운 것 하나를 고르세요. 답은 이 기기 밖으로 보내지 않고, 결과 링크 주소에만 담깁니다.
      </p>
    </form>
  );
}
