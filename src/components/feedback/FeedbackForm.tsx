"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { FEEDBACK_MAX, FEEDBACK_MIN, type FeedbackError } from "@/lib/feedback/handler";
import { FEEDBACK_AREAS, areaOfPath, bodyPrompt, normalizePath } from "@/lib/feedback/page";
import { CONTACT_EMAIL } from "@/lib/site";

/** 의견 보내기를 켤지. D1에 feedback 테이블을 만든 배포에서만 NEXT_PUBLIC_FEEDBACK=1로 빌드한다(공감과 같은 방식). */
export const feedbackEnabled = process.env.NEXT_PUBLIC_FEEDBACK === "1";

/** 의견 보내기 주소. from에는 경로만 담는다(#a=… 같은 답·닉네임은 넣지 않음). */
export function feedbackHref(from?: string) {
  const path = from ? normalizePath(from) : null;
  return path ? `/feedback/?from=${encodeURIComponent(path)}` : "/feedback/";
}

const MESSAGES: Partial<Record<FeedbackError, string>> = {
  "too short": `조금만 더 적어 주세요(${FEEDBACK_MIN}자 이상).`,
  "too long": `${FEEDBACK_MAX}자까지 보낼 수 있어요.`,
  duplicate: "같은 의견이 이미 도착했어요. 고마워요!",
  busy: "지금 의견이 많이 몰렸어요. 잠시 뒤 다시 보내 주세요.",
  "too many": "오늘 이 인터넷 연결에서 보낼 수 있는 의견 수(10건)를 넘었어요. 내일 다시 보내 주세요.",
};

export function FeedbackForm() {
  const [from, setFrom] = useState<string | null>(null);
  const [page, setPage] = useState("");
  const [body, setBody] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const ids = { body: useId(), page: useId(), hint: useId(), count: useId() };

  // 들어온 화면(?from=)은 브라우저에서만 읽는다(정적 페이지).
  useEffect(() => {
    queueMicrotask(() => {
      const path = normalizePath(new URLSearchParams(window.location.search).get("from"));
      if (path && path !== "/feedback/") {
        setFrom(path);
        setPage(path);
      }
    });
  }, []);

  useEffect(() => {
    if (state === "done") done.current?.focus();
  }, [state]);

  if (!feedbackEnabled) {
    return (
      <p className="mt-6 leading-relaxed">
        지금은 의견 받기를 준비하고 있어요. 그동안은 메일로 보내 주세요:{" "}
        <a href={`mailto:${CONTACT_EMAIL}`} className="text-accent underline underline-offset-4">
          {CONTACT_EMAIL}
        </a>
      </p>
    );
  }

  if (state === "done") {
    return (
      <section className="mt-6 rounded-xl border border-line bg-surface p-5">
        <h2 ref={done} tabIndex={-1} className="font-semibold outline-none">
          의견 고마워요!
        </h2>
        <p className="mt-2 text-sm leading-relaxed">
          운영자가 하나하나 읽고 콘텐츠와 화면을 고칠 때 참고할게요. 누가 보냈는지 알 수 없어 따로 답장은 드리지 못해요.
        </p>
        <Link href={from ?? "/"} className="btn-quiet mt-2 -mb-2.5">
          <span className="btn-quiet-face">
            {from ? "보던 화면으로 돌아가기" : "홈으로"}
            <span aria-hidden className="btn-quiet-mark">
              ›
            </span>
          </span>
        </Link>
      </section>
    );
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const website = (new FormData(e.currentTarget).get("website") as string | null) ?? "";
    if (body.trim().length < FEEDBACK_MIN) {
      setError(MESSAGES["too short"]!);
      return;
    }
    setState("sending");
    setError(null);
    try {
      const r = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ body, page, website }),
      });
      if (r.ok) {
        setState("done");
        return;
      }
      const { error: code } = (await r.json().catch(() => ({}))) as { error?: FeedbackError };
      if (code === "duplicate") {
        setState("done");
        return;
      }
      setError((code && MESSAGES[code]) || "보내지 못했어요. 잠시 뒤 다시 시도해 주세요.");
    } catch {
      setError("보내지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.");
    }
    setState("idle");
  }

  // '새 질문 제안'을 고르면 글 상자 안내만 바뀐다(입력 칸은 그대로).
  const prompt = bodyPrompt(page);
  const field = "mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-base text-ink focus:border-accent";
  return (
    <form onSubmit={submit} className="mt-6 space-y-5" noValidate>
      <div>
        <label htmlFor={ids.body} className="text-sm font-semibold">
          의견
        </label>
        <textarea
          id={ids.body}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={FEEDBACK_MAX}
          rows={6}
          required
          aria-describedby={`${ids.hint} ${ids.count}`}
          aria-invalid={error === MESSAGES["too short"] || undefined}
          placeholder={prompt ? "예: 이별한 사람에게 다시 연락해도 될까?" : "예: 이 카드의 해설이 어려웠어요 / 이런 질문도 있으면 좋겠어요"}
          className={`${field} resize-y leading-relaxed`}
        />
        <div className="mt-1 flex justify-between gap-3 text-xs text-muted">
          <span id={ids.hint}>{prompt ?? "불편한 점, 틀린 내용, 바라는 점 무엇이든요."}</span>
          <span id={ids.count} className="shrink-0 tabular-nums">
            {body.length} / {FEEDBACK_MAX}자
          </span>
        </div>
      </div>

      <div>
        <label htmlFor={ids.page} className="text-sm font-semibold">
          어느 화면에 대한 의견? <span className="font-normal text-muted">(선택)</span>
        </label>
        <select id={ids.page} value={page} onChange={(e) => setPage(e.target.value)} className={field}>
          <option value="">고르지 않음</option>
          {from && (
            <option value={from}>
              방금 보던 화면 · {FEEDBACK_AREAS[areaOfPath(from)]}
            </option>
          )}
          {Object.entries(FEEDBACK_AREAS).map(([key, label]) => (
            <option key={key} value={`area:${key}`}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {/* 사람에게는 보이지 않는 칸. 자동 입력 봇만 채운다(채워지면 서버가 저장하지 않음). */}
      <div hidden>
        <label>
          웹사이트
          <input name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <p className="text-xs leading-relaxed text-muted">
        저장되는 것: 의견 글, 고른 화면, 보낸 시각. 이름·이메일·IP 주소는 받거나 저장하지 않고, 1년 뒤 지워요.{" "}
        <Link href="/privacy/" className="underline underline-offset-4 hover:text-ink">
          개인정보처리방침
        </Link>
      </p>

      {error && (
        <p role="alert" className="text-sm text-draft">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={state === "sending"}
        className="btn-primary"
      >
        {state === "sending" ? "보내는 중…" : "보내기"}
      </button>
    </form>
  );
}
