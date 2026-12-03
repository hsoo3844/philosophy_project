"use client";

import { useCallback, useEffect, useState } from "react";
import { EMPATHY_LABELS } from "@/components/card/EmpathyButtons";
import type { EmpathyItem, FeedbackItem } from "@/lib/admin/dashboard";
import { FEEDBACK_LIMIT } from "@/lib/admin/dashboard";
import { FEEDBACK_AREAS, pageLabel } from "@/lib/feedback/page";

type Load<T> = { status: "loading" } | { status: "error"; message: string } | { status: "ok"; items: T[] };

async function load<T>(url: string): Promise<Load<T>> {
  try {
    const r = await fetch(url, { cache: "no-store" });
    const data = (await r.json().catch(() => ({}))) as { items?: T[]; error?: string };
    if (!r.ok || !data.items) return { status: "error", message: `불러오지 못했다 (${r.status}${data.error ? ` ${data.error}` : ""})` };
    return { status: "ok", items: data.items };
  } catch {
    return { status: "error", message: "불러오지 못했다 (네트워크)" };
  }
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("ko-KR", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Seoul" });

/**
 * 어드민 대시보드: 의견(최신 100개)과 카드별 공감 수(합계 많은 순).
 * 어드민 페이지는 정적이라 브라우저에서 /admin/api/*(기본 인증 뒤, D1 읽기 전용)를 부른다.
 * cards: 카드 id → "질문 · 철학자" (빌드 때 콘텐츠에서 만든다)
 */
export function AdminDashboard({ cards }: { cards: Record<string, string> }) {
  const [feedback, setFeedback] = useState<Load<FeedbackItem>>({ status: "loading" });
  const [empathy, setEmpathy] = useState<Load<EmpathyItem>>({ status: "loading" });
  // 의견 항목 거르기(""=전체). 서버가 거르므로 오래된 '새 질문 제안'도 100개 안에 들어온다.
  const [area, setArea] = useState("");

  const loadFeedback = useCallback((key: string) => {
    setFeedback({ status: "loading" });
    load<FeedbackItem>(`/admin/api/feedback${key ? `?area=${encodeURIComponent(key)}` : ""}`).then(setFeedback);
  }, []);

  const refresh = useCallback(() => {
    loadFeedback(area);
    setEmpathy({ status: "loading" });
    load<EmpathyItem>("/admin/api/empathy").then(setEmpathy);
  }, [area, loadFeedback]);

  useEffect(() => {
    queueMicrotask(refresh);
    // 처음 한 번만. 거르기를 바꿀 때는 의견만 다시 부른다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const status = (s: Load<unknown>) =>
    s.status === "loading" ? (
      <p className="text-sm text-muted">불러오는 중…</p>
    ) : s.status === "error" ? (
      <p role="alert" className="text-sm text-draft">
        {s.message}. D1 바인딩·마이그레이션을 확인한다.
      </p>
    ) : null;

  return (
    <div className="space-y-8">
      <button
        type="button"
        onClick={refresh}
        className="rounded-full border border-line px-3 py-1.5 text-sm hover:border-accent hover:text-accent print:hidden"
      >
        새로 고침
      </button>

      <div>
        <h3 className="font-semibold">
          의견 <span className="text-sm font-normal text-muted">최신순, 최근 {FEEDBACK_LIMIT}개</span>
        </h3>
        <label className="mt-2 flex items-center gap-2 text-sm print:hidden">
          항목
          <select
            value={area}
            onChange={(e) => {
              setArea(e.target.value);
              loadFeedback(e.target.value);
            }}
            className="rounded-lg border border-line bg-surface px-2 py-1.5 text-ink"
          >
            <option value="">전체</option>
            {Object.entries(FEEDBACK_AREAS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className="mt-2" aria-live="polite">
          {status(feedback)}
          {feedback.status === "ok" &&
            (feedback.items.length === 0 ? (
              <p className="text-sm text-muted">아직 받은 의견이 없다.</p>
            ) : (
              <ol className="space-y-3">
                {feedback.items.map((f) => (
                  <li key={f.id} className="rounded-xl border border-line bg-surface p-4">
                    <p className="text-xs text-muted">
                      <time dateTime={f.created_at} className="tabular-nums">
                        {when(f.created_at)}
                      </time>{" "}
                      · {pageLabel(f.page)}
                    </p>
                    <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed">{f.body}</p>
                  </li>
                ))}
              </ol>
            ))}
        </div>
      </div>

      <div>
        <h3 className="font-semibold">
          카드별 공감 <span className="text-sm font-normal text-muted">합계 많은 순</span>
        </h3>
        <div className="mt-2" aria-live="polite">
          {status(empathy)}
          {empathy.status === "ok" &&
            (empathy.items.length === 0 ? (
              <p className="text-sm text-muted">아직 공감이 없다.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[28rem] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-line text-left">
                      <th scope="col" className="px-2 py-2 font-semibold">카드</th>
                      <th scope="col" className="px-2 py-2 text-right font-semibold">{EMPATHY_LABELS.near}</th>
                      <th scope="col" className="px-2 py-2 text-right font-semibold">{EMPATHY_LABELS.far}</th>
                      <th scope="col" className="px-2 py-2 text-right font-semibold">합계</th>
                    </tr>
                  </thead>
                  <tbody>
                    {empathy.items.map((e) => (
                      <tr key={e.card} className="border-b border-line align-top">
                        <th scope="row" className="px-2 py-2 text-left font-normal">
                          {cards[e.card] ?? "(목록에 없는 카드)"}
                          <span className="block text-xs text-muted">{e.card}</span>
                        </th>
                        <td className="px-2 py-2 text-right tabular-nums">{e.near}</td>
                        <td className="px-2 py-2 text-right tabular-nums">{e.far}</td>
                        <td className="px-2 py-2 text-right font-semibold tabular-nums">{e.near + e.far}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
