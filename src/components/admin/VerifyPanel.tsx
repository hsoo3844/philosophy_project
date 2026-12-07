"use client";

import { useCallback, useEffect, useState } from "react";
import { COUNT_PERIODS, VERIFY_LIMIT } from "@/lib/admin/dashboard";
import { QUESTIONS, QUOTE_CHOICES, STATE_CHOICES, STUCK_AREAS, STUCK_NONE_LABEL } from "@/lib/verify/survey";
import { SCORE_PASS, STUCK_LIMIT, inPeriod, summarize, type ResponseRow } from "@/lib/verify/summary";

type Row = ResponseRow & { id: number };
type Load = { status: "loading" } | { status: "error"; message: string } | { status: "ok"; items: Row[] };

const when = (iso: string) => new Date(iso).toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Seoul" });
const pill =
  "min-h-11 rounded-full border border-line px-3 text-sm hover:border-accent hover:text-accent aria-pressed:border-accent aria-pressed:text-accent";

/** 보낼 링크와 부탁 메시지(복사). */
export function VerifyInvite({ url }: { url: string }) {
  const message = `부탁 하나만! 내가 만든 '갈림길'(같은 질문, 다른 철학자)을 휴대폰으로 혼자 써 보고 짧은 설문 남겨 줄래? 15분 안팎이고 이름·이메일은 안 받아.\n${url}\n(중간에 화면이 바뀌어도 다 써 본 뒤엔 여기서 바로 설문: ${url}survey/)`;
  const [copied, setCopied] = useState<"message" | "url" | "fail" | null>(null);
  async function copy(what: "message" | "url") {
    try {
      await navigator.clipboard.writeText(what === "url" ? url : message);
      setCopied(what);
    } catch {
      setCopied("fail");
    }
  }
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="whitespace-pre-wrap break-all text-sm leading-relaxed">{message}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => copy("message")} className="min-h-11 rounded-lg bg-accent px-4 text-sm font-semibold text-surface">
          {copied === "message" ? "복사했다" : "부탁 메시지 복사"}
        </button>
        <button type="button" onClick={() => copy("url")} className="min-h-11 rounded-lg border border-line px-4 text-sm">
          {copied === "url" ? "복사했다" : "링크만 복사"}
        </button>
      </div>
      <p role="status" className="text-sm text-draft">
        {copied === "fail" ? "복사하지 못했다. 위 글을 직접 선택해 복사한다." : ""}
      </p>
    </div>
  );
}

function Verdict({ pass, label }: { pass: boolean | null; label?: string }) {
  if (pass === null) return <span className="text-muted">{label ?? "—"}</span>;
  return <span className={pass ? "font-semibold" : "font-semibold text-draft"}>{label ?? (pass ? "통과" : "미달")}</span>;
}

const score = (v: number | null) => (v === null ? "—" : v.toFixed(2));

/** 지인 검증 응답: 통과 기준 대비 요약 + 응답 목록. 읽기 전용(/admin/api/verify). */
export function VerifyResults() {
  const [data, setData] = useState<Load>({ status: "loading" });
  const [onlyPeriod, setOnlyPeriod] = useState(true);

  const refresh = useCallback(async () => {
    setData({ status: "loading" });
    try {
      const r = await fetch("/admin/api/verify", { cache: "no-store" });
      const body = (await r.json().catch(() => ({}))) as { items?: Row[]; error?: string };
      if (!r.ok || !body.items) setData({ status: "error", message: `불러오지 못했다 (${r.status}${body.error ? ` ${body.error}` : ""})` });
      else setData({ status: "ok", items: body.items });
    } catch {
      setData({ status: "error", message: "불러오지 못했다 (네트워크)" });
    }
  }, []);

  useEffect(() => {
    queueMicrotask(refresh);
  }, [refresh]);

  const period = COUNT_PERIODS[0];
  const rows = data.status === "ok" ? inPeriod(data.items, onlyPeriod ? period : null) : [];
  const s = summarize(rows);
  const criteria: [string, string, React.ReactNode][] =
    s.n === 0
      ? []
      : [
          ["설명 가능성 (1번)", `아래 답을 읽고 센다. ${s.n}명 중 ${s.half}명 이상`, <Verdict key="v" pass={null} label="읽고 판단" />],
          ["인용 수준 (3번)", `${s.quoteYes} / ${s.n}명 구분 (절반 이상)`, <Verdict key="v" pass={s.quotePass} />],
          ["닮음 (2번)", `평균 ${score(s.alike)} (${SCORE_PASS} 이상)`, <Verdict key="v" pass={s.alikePass} />],
          ["공유 의향 (5번)", `평균 ${score(s.share)} (${SCORE_PASS} 이상)`, <Verdict key="v" pass={s.sharePass} />],
          [
            "막힘 (7번)",
            s.stuck.length ? s.stuck.map((x) => `${x.label} ${x.n}명`).join(" · ") : "고른 곳 없음",
            s.stuckOver.length ? <Verdict key="v" pass={false} label={`${STUCK_LIMIT}명 이상: 같은 곳인지 확인`} /> : <Verdict key="v" pass label="해당 없음" />,
          ],
        ];

  return (
    <div className="space-y-4">
      <div role="group" aria-label="지인 검증 응답 기간" className="flex flex-wrap gap-2 print:hidden">
        <button type="button" aria-pressed={onlyPeriod} onClick={() => setOnlyPeriod(true)} className={pill}>
          {period.label} ({period.from.slice(5)} ~ {period.to.slice(5)})
        </button>
        <button type="button" aria-pressed={!onlyPeriod} onClick={() => setOnlyPeriod(false)} className={pill}>
          전체
        </button>
        <button type="button" onClick={refresh} className={pill}>
          새로 고침
        </button>
      </div>
      <div aria-live="polite" className="space-y-4">
        {data.status === "loading" && <p className="text-sm text-muted">불러오는 중…</p>}
        {data.status === "error" && (
          <p role="alert" className="text-sm text-draft">
            {data.message}. D1 바인딩·마이그레이션을 확인한다.
          </p>
        )}
        {data.status === "ok" && (
          <>
            <p className="text-sm">
              응답 <strong className="tabular-nums">{s.n}</strong>건
              {s.n > 0 && <span className="text-muted"> · 다시 쓰고 싶음 평균 {score(s.again)} (참고, 기준 아님)</span>}
              {data.items.length >= VERIFY_LIMIT && <span className="text-draft"> · 최근 {VERIFY_LIMIT}건만 불러왔다</span>}
            </p>
            {criteria.length > 0 && (
              <ul className="divide-y divide-line rounded-xl border border-line bg-surface text-sm">
                {criteria.map(([name, value, verdict]) => (
                  <li key={name} className="px-4 py-2.5">
                    <p className="flex justify-between gap-3">
                      <span className="font-semibold">{name}</span>
                      {verdict}
                    </p>
                    <p className="tabular-nums text-muted">{value}</p>
                  </li>
                ))}
              </ul>
            )}
            <ol className="space-y-3">
              {rows.map((r) => (
                <li key={r.id} className="rounded-xl border border-line bg-surface p-4 text-sm leading-relaxed">
                  <p className="text-xs text-muted">
                    <time dateTime={r.created_at} className="tabular-nums">
                      {when(r.created_at)}
                    </time>
                  </p>
                  <p className="mt-1.5 whitespace-pre-wrap break-words">
                    <span className="text-muted">1. </span>
                    {r.why}
                  </p>
                  <p className="mt-1.5 tabular-nums">
                    닮음 {r.alike} · 공유 {r.share} · 다시 {r.again} · 인용 {QUOTE_CHOICES[r.quote as keyof typeof QUOTE_CHOICES] ?? r.quote}
                    {r.state && ` · 상태 ${STATE_CHOICES[r.state as keyof typeof STATE_CHOICES] ?? r.state}`}
                  </p>
                  <p className="mt-1 break-words">
                    <span className="text-muted">막힌 곳: </span>
                    {r.stuck
                      ? r.stuck
                          .split(",")
                          .map((k) => STUCK_AREAS[k as keyof typeof STUCK_AREAS] ?? k)
                          .join(", ")
                      : STUCK_NONE_LABEL}
                    {r.stuck_note && ` — ${r.stuck_note}`}
                  </p>
                  {r.note && (
                    <p className="mt-1 whitespace-pre-wrap break-words">
                      <span className="text-muted">{QUESTIONS.note}: </span>
                      {r.note}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}
