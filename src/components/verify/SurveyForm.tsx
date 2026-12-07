"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { finishVerify, readDraft, saveDraft, setStage } from "@/lib/verify/session";
import {
  EMPTY_DRAFT,
  QUESTIONS,
  QUOTE_CHOICES,
  SCORE_VALUES,
  STATE_CHOICES,
  STUCK_AREAS,
  STUCK_NONE_LABEL,
  VERIFY_TEXT_MAX,
  parseSurvey,
  type StuckArea,
  type SurveyDraft,
  type SurveyProblem,
} from "@/lib/verify/survey";
import type { VerifyError } from "@/lib/verify/handler";

const MESSAGES: Partial<Record<VerifyError, string>> = {
  busy: "지금 응답이 몰렸어요. 잠시 뒤 다시 보내 주세요.",
  "too many": "오늘 이 인터넷 연결에서 보낼 수 있는 수를 넘었어요. 내일 다시 보내 주세요.",
};

const MISSING: Record<SurveyProblem, string> = {
  why: "1번에 한 줄만 적어 주세요(모르겠으면 모르겠다고).",
  alike: "2번 점수를 골라 주세요.",
  quote: "3번을 골라 주세요.",
  state: "4번을 다시 골라 주세요.",
  share: "5번 점수를 골라 주세요.",
  again: "6번 점수를 골라 주세요.",
  stuck: "7번에서 곳을 고르거나 ‘없었어요’를 골라 주세요.",
  text: `글은 ${VERIFY_TEXT_MAX}자까지 보낼 수 있어요.`,
};

const field = "mt-2 w-full rounded-lg border border-line bg-surface px-3 py-2 text-base leading-relaxed text-ink focus:border-accent";
const chip =
  "flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface px-3 text-sm has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:checked]:font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent";

function Legend({ n, children, optional }: { n: number; children: React.ReactNode; optional?: boolean }) {
  return (
    <legend className="font-semibold leading-snug">
      {n}. {children}
      {optional && <span className="font-normal text-muted"> (선택)</span>}
    </legend>
  );
}

function Score({ n, name, title, value, onChange }: { n: number; name: string; title: string; value: number; onChange: (v: number) => void }) {
  return (
    <fieldset>
      <Legend n={n}>{title}</Legend>
      <div className="mt-2 grid grid-cols-5 gap-2">
        {SCORE_VALUES.map((v) => (
          <label key={v} className={`${chip} tabular-nums`}>
            <input type="radio" name={name} value={v} checked={value === v} onChange={() => onChange(v)} className="sr-only" />
            {v}
          </label>
        ))}
      </div>
      <p className="mt-1 flex justify-between text-xs text-muted">
        <span>1 전혀 아니에요</span>
        <span>5 아주 그래요</span>
      </p>
    </fieldset>
  );
}

function Choice({
  name,
  choices,
  value,
  onChange,
}: {
  name: string;
  choices: Record<string, string>;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="mt-2 grid auto-cols-fr grid-flow-col gap-2">
      {Object.entries(choices).map(([key, label]) => (
        <label key={key} className={`${chip} text-center`}>
          <input type="radio" name={name} value={key} checked={value === key} onChange={() => onChange(key)} className="sr-only" />
          {label}
        </label>
      ))}
    </div>
  );
}

/** 지인 검증 설문. 쓰던 값은 이 탭에 임시 저장해, 결과를 다시 보고 와도 남는다. */
export function SurveyForm() {
  const [draft, setDraft] = useState<SurveyDraft>(EMPTY_DRAFT);
  const [loaded, setLoaded] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const done = useRef<HTMLHeadingElement>(null);

  // sessionStorage는 마운트 뒤에 읽는다(정적 페이지).
  useEffect(() => {
    queueMicrotask(() => {
      setStage("start");
      setDraft(readDraft());
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (loaded && state !== "done") saveDraft(draft);
  }, [draft, loaded, state]);

  useEffect(() => {
    if (state === "done") done.current?.focus();
  }, [state]);

  const set = <K extends keyof SurveyDraft>(key: K, value: SurveyDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const toggleStuck = (key: StuckArea) =>
    setDraft((d) => ({ ...d, stuckNone: false, stuck: d.stuck.includes(key) ? d.stuck.filter((k) => k !== key) : [...d.stuck, key] }));

  if (state === "done") {
    return (
      <section className="mt-6 rounded-xl border border-line bg-surface p-5">
        <h2 ref={done} tabIndex={-1} className="font-semibold outline-none">
          보냈어요. 고마워요!
        </h2>
        <p className="mt-2 text-sm leading-relaxed">이 창은 닫아도 돼요. 더 둘러보고 싶으면 아래로.</p>
        <Link href="/" className="btn-quiet mt-3">
          <span className="btn-quiet-face">
            홈으로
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
    const parsed = parseSurvey(draft);
    if (!parsed.ok) {
      setError(MISSING[parsed.problem]);
      return;
    }
    setState("sending");
    setError(null);
    try {
      const r = await fetch("/api/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...parsed.answer, website }),
      });
      if (r.ok) {
        setState("done");
        finishVerify();
        return;
      }
      const { error: code } = (await r.json().catch(() => ({}))) as { error?: VerifyError };
      setError((code && MESSAGES[code]) || "보내지 못했어요. 잠시 뒤 다시 눌러 주세요. 적은 내용은 남아 있어요.");
    } catch {
      setError("보내지 못했어요. 인터넷 연결을 확인해 주세요. 적은 내용은 남아 있어요.");
    }
    setState("idle");
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-8" noValidate>
      <fieldset>
        <Legend n={1}>{QUESTIONS.why}</Legend>
        <textarea
          aria-label={QUESTIONS.why}
          value={draft.why}
          onChange={(e) => set("why", e.target.value)}
          maxLength={VERIFY_TEXT_MAX}
          rows={3}
          placeholder="한두 줄이면 돼요. 모르겠으면 모르겠다고 적어 주세요."
          className={field}
        />
      </fieldset>

      <Score n={2} name="alike" title={QUESTIONS.alike} value={draft.alike} onChange={(v) => set("alike", v)} />

      <fieldset>
        <Legend n={3}>{QUESTIONS.quote}</Legend>
        <Choice name="quote" choices={QUOTE_CHOICES} value={draft.quote} onChange={(v) => set("quote", v as SurveyDraft["quote"])} />
      </fieldset>

      <fieldset>
        <Legend n={4} optional>
          {QUESTIONS.state}
        </Legend>
        <Choice name="state" choices={STATE_CHOICES} value={draft.state} onChange={(v) => set("state", v as SurveyDraft["state"])} />
      </fieldset>

      <Score n={5} name="share" title={QUESTIONS.share} value={draft.share} onChange={(v) => set("share", v)} />
      <Score n={6} name="again" title={QUESTIONS.again} value={draft.again} onChange={(v) => set("again", v)} />

      <fieldset>
        <Legend n={7}>{QUESTIONS.stuck}</Legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(Object.entries(STUCK_AREAS) as [StuckArea, string][]).map(([key, label]) => (
            <label key={key} className={chip}>
              <input type="checkbox" checked={draft.stuck.includes(key)} onChange={() => toggleStuck(key)} className="sr-only" />
              {label}
            </label>
          ))}
          <label className={`${chip} col-span-2`}>
            <input
              type="checkbox"
              checked={draft.stuckNone}
              onChange={(e) => setDraft((d) => ({ ...d, stuckNone: e.target.checked, stuck: [] }))}
              className="sr-only"
            />
            {STUCK_NONE_LABEL}
          </label>
        </div>
        {draft.stuck.length > 0 && (
          <textarea
            aria-label="어떤 점이 막혔는지 (선택)"
            value={draft.stuckNote}
            onChange={(e) => set("stuckNote", e.target.value)}
            maxLength={VERIFY_TEXT_MAX}
            rows={2}
            placeholder="어떤 점이었어요? (선택)"
            className={field}
          />
        )}
      </fieldset>

      <fieldset>
        <Legend n={8} optional>
          {QUESTIONS.note}
        </Legend>
        <textarea
          aria-label={QUESTIONS.note}
          value={draft.note}
          onChange={(e) => set("note", e.target.value)}
          maxLength={VERIFY_TEXT_MAX}
          rows={3}
          placeholder="예: 기억에 남는 카드, AI에게 물었을 때와 다른 점"
          className={field}
        />
      </fieldset>

      {/* 사람에게는 보이지 않는 칸. 자동 입력 봇만 채운다(채워지면 서버가 저장하지 않음). */}
      <div hidden>
        <label>
          웹사이트
          <input name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <div className="space-y-3">
        <p className="text-xs leading-relaxed text-muted">
          저장되는 것: 위 답과 보낸 시각. 이름 같은 개인정보는 적지 말아 주세요. 1년 뒤 지워요.{" "}
          <Link href="/privacy/" target="_blank" className="underline underline-offset-4 hover:text-ink">
            개인정보처리방침
          </Link>
        </p>
        {error && (
          <p role="alert" className="text-sm text-draft">
            {error}
          </p>
        )}
        <button type="submit" disabled={state === "sending"} className="btn-primary sm:w-full">
          {state === "sending" ? "보내는 중…" : "보내기"}
        </button>
      </div>
    </form>
  );
}
