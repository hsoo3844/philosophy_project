"use client";

import { useEffect, useRef } from "react";
import type { TestQuestion } from "@/lib/content/schema";

type Props = {
  question: TestQuestion;
  index: number;
  total: number;
  value: string | undefined;
  onChange: (optionId: string) => void;
};

/** 문항 하나. 라디오 그룹이라 화살표 키로 고르고 Tab으로 다음 버튼에 간다. */
export function QuestionStep({ question, index, total, value, onChange }: Props) {
  const legendRef = useRef<HTMLLegendElement>(null);
  // 문항이 바뀌면 스크린리더가 새 질문부터 읽도록 포커스를 옮긴다(첫 문항은 제외).
  useEffect(() => {
    if (index > 0) legendRef.current?.focus();
  }, [index]);

  return (
    <fieldset>
      {/* 테스트 제목 + 진행(지인 테스트 피드백 12/3 "테스트 상단에 제목이 안 보임"). 한 줄이라 첫 화면을 밀지 않는다. */}
      <p className="flex items-baseline justify-between gap-3 text-sm" aria-hidden>
        <span className="font-semibold">나와 닮은 철학자 찾기</span>
        <span className="tabular-nums text-muted">
          {index + 1} / {total}
        </span>
      </p>
      <div className="mt-2 h-1 rounded-full bg-line" aria-hidden>
        <div className="h-1 rounded-full bg-muted transition-[width]" style={{ width: `${((index + 1) / total) * 100}%` }} />
      </div>
      <legend
        ref={legendRef}
        tabIndex={-1}
        className="float-left mt-7 w-full max-w-none break-keep text-[1.375rem] font-bold leading-snug tracking-tight focus:outline-none sm:text-2xl"
      >
        <span className="sr-only">
          {total}문항 중 {index + 1}번째.{" "}
        </span>
        {question.prompt}
      </legend>
      <div className="clear-both space-y-3 pt-6">
        {question.options.map((o) => (
          <label
            key={o.id}
            className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-surface p-4 leading-relaxed shadow-sm transition-colors hover:border-muted has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent"
          >
            <input
              type="radio"
              name={question.id}
              value={o.id}
              checked={value === o.id}
              onChange={() => onChange(o.id)}
              className="mt-1.5 accent-[var(--accent)]"
            />
            <span>{o.text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
