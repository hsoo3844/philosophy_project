"use client";

import { useCallback, useEffect, useState } from "react";
import { EMPATHY_LABELS } from "@/components/card/EmpathyButtons";
import { COUNT_PERIODS, REVIEW_PERIOD, type ReviewSummary } from "@/lib/admin/dashboard";
import { INSTAGRAM } from "@/lib/site";

type Period = { label: string; from: string; to: string };
const PERIODS: Period[] = [REVIEW_PERIOD, ...COUNT_PERIODS];

/** rate_stats 이름 앞부분 → 사람이 읽는 말 */
const API_LABELS: Record<string, string> = {
  empathy: "공감",
  feedback: "의견",
  verify: "지인 검증 설문",
  count: "하루 합계",
  "count-q": "질문 열람",
};

type Row = { group: string; label: string; value: string };

/** 표와 '복사' 글이 같은 줄을 쓰게 한 곳에서 만든다. value가 빈 줄은 직접 적는 칸. */
export function reviewRows(s: ReviewSummary): Row[] {
  const n = (name: string) => String(s.counts[name] ?? 0);
  const apis = [...new Set([...Object.keys(s.limits.ok), ...Object.keys(s.limits.blocked)])].sort();
  const kept = s.limits.firstDay ? `${s.limits.firstDay}부터 남은 날` : "남은 기록 없음";
  return [
    { group: "측정 도구(D1 하루 합계)", label: "테스트 완주", value: n("test_complete") },
    { group: "측정 도구(D1 하루 합계)", label: "결과 공유", value: n("result_share") },
    { group: "측정 도구(D1 하루 합계)", label: "이미지 저장", value: n("image_save") },
    { group: "측정 도구(D1 하루 합계)", label: "질문 열람(합계)", value: n("q") },
    { group: "측정 도구(직접 적기)", label: "방문 수·페이지뷰 (Cloudflare Web Analytics, 같은 기간)", value: "" },
    { group: "의견·제안", label: "받은 의견", value: String(s.feedback.total) },
    { group: "의견·제안", label: "그중 새 질문 제안", value: String(s.feedback.idea) },
    { group: "공감(날짜 없이 지금까지 누적)", label: EMPATHY_LABELS.near, value: String(s.empathy.near) },
    { group: "공감(날짜 없이 지금까지 누적)", label: EMPATHY_LABELS.far, value: String(s.empathy.far) },
    { group: "공감(날짜 없이 지금까지 누적)", label: "공감 받은 카드", value: `${s.empathy.cards}장` },
    ...apis.map((api) => ({
      group: `남용 제한(14일만 보관: ${kept})`,
      label: `${API_LABELS[api] ?? api} 통과 / 막힘`,
      value: `${s.limits.ok[api] ?? 0} / ${s.limits.blocked[api] ?? 0}`,
    })),
    { group: `남용 제한(14일만 보관: ${kept})`, label: "급증한 카드", value: `${s.limits.surgeCards}장` },
    { group: "SNS(직접 적기)", label: `인스타그램 ${INSTAGRAM.handle} 팔로워 · 게시물 저장 · 공유`, value: "" },
  ];
}

export function reviewText(s: ReviewSummary): string {
  const lines = [`갈림길 4주 점검 숫자 (${s.from} ~ ${s.to}, 한국 날짜)`];
  let group = "";
  for (const r of reviewRows(s)) {
    if (r.group !== group) lines.push("", `## ${(group = r.group)}`);
    lines.push(`- ${r.label}: ${r.value || "(직접 적기)"}`);
  }
  return lines.join("\n");
}

type State = { status: "loading" } | { status: "error"; message: string } | { status: "ok"; summary: ReviewSummary };

/**
 * 4주 점검(계획서 K2): 점검 날 숫자를 모으느라 시간을 쓰지 않게 한 장으로. 기본은 공개 4주,
 * 지인 검증 기간 버튼으로 미리 써 볼 수 있다. '복사'는 보고서에 붙일 글(직접 적을 칸 포함).
 */
export function ReviewPanel() {
  const [period, setPeriod] = useState<Period>(REVIEW_PERIOD);
  const [state, setState] = useState<State>({ status: "loading" });
  const [copied, setCopied] = useState(false);

  const load = useCallback(async (p: Period) => {
    setPeriod(p);
    setCopied(false);
    setState({ status: "loading" });
    try {
      const r = await fetch(`/admin/api/review?from=${p.from}&to=${p.to}`, { cache: "no-store" });
      const data = (await r.json().catch(() => ({}))) as { summary?: ReviewSummary; error?: string };
      setState(
        r.ok && data.summary
          ? { status: "ok", summary: data.summary }
          : { status: "error", message: `불러오지 못했다 (${r.status}${data.error ? ` ${data.error}` : ""})` },
      );
    } catch {
      setState({ status: "error", message: "불러오지 못했다 (네트워크)" });
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load(REVIEW_PERIOD));
  }, [load]);

  const copy = async (s: ReviewSummary) => {
    try {
      await navigator.clipboard.writeText(reviewText(s));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const rows = state.status === "ok" ? reviewRows(state.summary) : [];
  return (
    <div className="space-y-3">
      <div role="group" aria-label="4주 점검 기간" className="flex flex-wrap gap-2 text-sm print:hidden">
        {PERIODS.map((p) => (
          <button
            key={p.label}
            type="button"
            aria-pressed={period.from === p.from && period.to === p.to}
            onClick={() => void load(p)}
            className="rounded-full border border-line px-3 py-1.5 hover:border-accent hover:text-accent aria-pressed:border-accent aria-pressed:text-accent"
          >
            {p.label} ({p.from.slice(5)} ~ {p.to.slice(5)})
          </button>
        ))}
        {state.status === "ok" && (
          <button
            type="button"
            onClick={() => void copy(state.summary)}
            className="rounded-full border border-line px-3 py-1.5 hover:border-accent hover:text-accent"
          >
            {copied ? "복사했다" : "보고서용 글 복사"}
          </button>
        )}
      </div>
      <div aria-live="polite">
        {state.status === "loading" && <p className="text-sm text-muted">불러오는 중…</p>}
        {state.status === "error" && (
          <p role="alert" className="text-sm text-draft">
            {state.message}. D1 바인딩·마이그레이션을 확인한다.
          </p>
        )}
        {state.status === "ok" && (
          <table className="w-full border-collapse text-sm">
            <caption className="pb-2 text-left text-xs text-muted">
              {period.label} {state.summary.from} ~ {state.summary.to}(한국 날짜, 양끝 포함)
            </caption>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.group + r.label} className="border-b border-line align-top">
                  <th scope="row" className="px-2 py-2 text-left font-normal">
                    {(i === 0 || rows[i - 1].group !== r.group) && <span className="block text-xs text-muted">{r.group}</span>}
                    {r.label}
                  </th>
                  <td className="px-2 py-2 text-right tabular-nums">{r.value || <span className="text-muted">직접 적기</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
