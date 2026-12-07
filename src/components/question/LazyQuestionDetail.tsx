"use client";

import { useEffect, useMemo, useState } from "react";
import type { QuestionPayload } from "@/lib/content/question-payload";
import { questionPayloadUrl } from "@/lib/content/question-url";
import { QuestionDetail } from "./QuestionDetail";

// 한 번 받은 질문은 이 탭 동안 다시 받지 않는다. 실패하면 지워서 다시 시도할 수 있게.
const cache = new Map<string, Promise<QuestionPayload>>();

/** 질문 JSON 받기. 카드에 손가락·마우스를 올리면 미리 불러 둔다(prefetch). */
export function loadQuestion(id: string): Promise<QuestionPayload> {
  let p = cache.get(id);
  if (!p) {
    p = fetch(questionPayloadUrl(id)).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<QuestionPayload>;
    });
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return p;
}

type State = { id: string; data: QuestionPayload } | { id: string; error: true } | null;

/**
 * 홈 팝업 안 질문 상세. 팝업을 열 때 /data/q/<id>.json을 받아 쟁점 페이지와 같은 QuestionDetail로 그린다.
 * 받는 동안에도 제목(팝업 aria-labelledby 대상)은 바로 보인다.
 */
export function LazyQuestionDetail({ questionId, title, href }: { questionId: string; title: string; href: string }) {
  const [state, setState] = useState<State>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    loadQuestion(questionId).then(
      (data) => alive && setState({ id: questionId, data }),
      () => alive && setState({ id: questionId, error: true }),
    );
    return () => {
      alive = false;
    };
  }, [questionId, attempt]);

  const current = state?.id === questionId ? state : null;
  const people = useMemo(
    () => (current && "data" in current ? new Map(current.data.people.map((p) => [p.id, p])) : null),
    [current],
  );

  if (current && "data" in current && people) {
    return (
      <QuestionDetail
        question={current.data.question}
        cards={current.data.cards}
        people={people}
        corrections={current.data.corrections}
        concepts={current.data.concepts}
        as="h2"
      />
    );
  }

  return (
    <>
      <h2 id={`q-${questionId}-title`} className="text-2xl font-semibold leading-snug [text-wrap:balance]">
        {title}
      </h2>
      {current && "error" in current ? (
        <p role="alert" className="mt-5 text-sm leading-relaxed text-draft">
          내용을 불러오지 못했어요.{" "}
          <button
            type="button"
            onClick={() => {
              setState(null);
              setAttempt((n) => n + 1);
            }}
            className="underline underline-offset-4"
          >
            다시 시도
          </button>{" "}
          ·{" "}
          <a href={href} className="underline underline-offset-4">
            페이지로 열기
          </a>
        </p>
      ) : (
        <div role="status" className="mt-5 space-y-3" aria-label="불러오는 중">
          <div className="h-20 animate-pulse rounded-xl bg-line motion-reduce:animate-none" />
          <div className="h-40 animate-pulse rounded-xl border border-line bg-surface motion-reduce:animate-none" />
        </div>
      )}
    </>
  );
}
