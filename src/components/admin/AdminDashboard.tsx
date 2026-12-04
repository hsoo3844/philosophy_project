"use client";

import { useCallback, useEffect, useState } from "react";
import { EMPATHY_LABELS } from "@/components/card/EmpathyButtons";
import type { DailyCountItem, EmpathyItem, FeedbackItem, LimitStatItem } from "@/lib/admin/dashboard";
import { COUNT_PERIODS, DAILY_COUNT_DAYS, FEEDBACK_LIMIT, LIMIT_STATS_DAYS, countsRange } from "@/lib/admin/dashboard";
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

/** 막힌 상한 이름 → 사람이 읽는 말(src/lib/ratelimit/limit.ts의 rule.name, feedback의 site) */
const LIMIT_LABELS: Record<string, string> = {
  card: "같은 카드",
  "card-wide": "같은 카드(/48)",
  network: "하루 합",
  "network-wide": "하루 합(/48)",
  site: "사이트 전체",
};

/** 하루 합계 카운터 이름 → 표 머리(src/lib/counter/handler.ts의 COUNT_NAMES 순서) */
const COUNT_LABELS: [string, string][] = [
  ["test_complete", "테스트 완주"],
  ["result_share", "결과 공유"],
  ["image_save", "이미지 저장"],
];

/** 날짜별 한 줄로: { day, test_complete, … } (질문 열람 'q:…'은 아래 따로) */
function countRows(items: DailyCountItem[]) {
  const days = new Map<string, Record<string, number>>();
  for (const { day, name, n } of items) if (!name.startsWith("q:")) (days.get(day) ?? days.set(day, {}).get(day)!)[name] = n;
  return [...days.entries()].sort((a, b) => b[0].localeCompare(a[0]));
}

/** 이름별 합계(기간 합계 줄). */
function countTotals(items: DailyCountItem[]) {
  const sums: Record<string, number> = {};
  for (const { name, n } of items) sums[name] = (sums[name] ?? 0) + n;
  return sums;
}

/** 질문별 열람 합계 많은 순. 기간을 고르지 않았으면 최근 14일(홈 질문 순서에 쓰는 기간과 같게), 골랐으면 받은 기간 전체. */
function questionViewRows(items: DailyCountItem[], period: Period | null, days = 14) {
  const since = period ? "" : new Date(Date.now() + 9 * 3600_000 - (days - 1) * 86400_000).toISOString().slice(0, 10);
  const sums = new Map<string, number>();
  for (const { day, name, n } of items) if (name.startsWith("q:") && day >= since) sums.set(name.slice(2), (sums.get(name.slice(2)) ?? 0) + n);
  return [...sums.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

type Period = { from: string; to: string };

const countsUrl = (p: Period | null) => (p ? `/admin/api/counts?from=${p.from}&to=${p.to}` : "/admin/api/counts");

type DayRow = { day: string; ok: Record<string, number>; blocked: Record<string, Record<string, number>>; surge: string[] };

/** 날짜별로 묶기: 공감·의견마다 통과 수, 막힌 상한별 수, 급증한 카드 */
function byDay(items: LimitStatItem[]): DayRow[] {
  const days = new Map<string, DayRow>();
  for (const { day, name, n } of items) {
    const row = days.get(day) ?? { day, ok: {}, blocked: {}, surge: [] };
    days.set(day, row);
    const [api, what] = [name.slice(0, name.indexOf(":")), name.slice(name.indexOf(":") + 1)];
    if (api === "surge") row.surge.push(what);
    else if (what === "ok") row.ok[api] = n;
    else (row.blocked[api] ??= {})[what] = n;
  }
  return [...days.values()].sort((a, b) => b.day.localeCompare(a.day));
}

function LimitCell({ row, api }: { row: DayRow; api: "empathy" | "feedback" }) {
  const ok = row.ok[api] ?? 0;
  const blocked = row.blocked[api] ?? {};
  const total = Object.values(blocked).reduce((a, b) => a + b, 0);
  const rate = ok + total ? Math.round((total / (ok + total)) * 1000) / 10 : 0;
  return (
    <td className="px-2 py-2 text-right tabular-nums">
      {ok} / <span className={total ? "font-semibold text-draft" : ""}>{total}</span>
      {total > 0 && (
        <span className="block text-xs text-muted">
          {rate}% · {Object.entries(blocked).map(([k, v]) => `${LIMIT_LABELS[k] ?? k} ${v}`).join(", ")}
        </span>
      )}
    </td>
  );
}

/**
 * 어드민 대시보드: 의견(최신 100개), 남용 제한 집계(최근 7일), 카드별 공감 수(합계 많은 순).
 * 어드민 페이지는 정적이라 브라우저에서 /admin/api/*(기본 인증 뒤, D1 읽기 전용)를 부른다.
 * cards: 카드 id → "질문 · 철학자", questions: 질문 id → 질문 제목 (빌드 때 콘텐츠에서 만든다)
 */
export function AdminDashboard({ cards, questions }: { cards: Record<string, string>; questions: Record<string, string> }) {
  const [feedback, setFeedback] = useState<Load<FeedbackItem>>({ status: "loading" });
  const [empathy, setEmpathy] = useState<Load<EmpathyItem>>({ status: "loading" });
  const [limits, setLimits] = useState<Load<LimitStatItem>>({ status: "loading" });
  const [counts, setCounts] = useState<Load<DailyCountItem>>({ status: "loading" });
  // 의견 항목 거르기(""=전체). 서버가 거르므로 오래된 '새 질문 제안'도 100개 안에 들어온다.
  const [area, setArea] = useState("");
  // 하루 합계·질문별 열람 기간(null = 최근 30일 / 질문 열람은 최근 14일). 지인 검증 기간을 따로 보려고.
  const [period, setPeriod] = useState<Period | null>(null);
  const [draft, setDraft] = useState<Period>({ from: COUNT_PERIODS[0].from, to: COUNT_PERIODS[0].to });

  const loadFeedback = useCallback((key: string) => {
    setFeedback({ status: "loading" });
    load<FeedbackItem>(`/admin/api/feedback${key ? `?area=${encodeURIComponent(key)}` : ""}`).then(setFeedback);
  }, []);

  const loadCounts = useCallback((p: Period | null) => {
    setPeriod(p);
    setCounts({ status: "loading" });
    load<DailyCountItem>(countsUrl(p)).then(setCounts);
  }, []);

  const refresh = useCallback(() => {
    loadFeedback(area);
    setEmpathy({ status: "loading" });
    load<EmpathyItem>("/admin/api/empathy").then(setEmpathy);
    setLimits({ status: "loading" });
    load<LimitStatItem>("/admin/api/limits").then(setLimits);
    loadCounts(period);
  }, [area, period, loadFeedback, loadCounts]);

  const draftRange = countsRange(draft.from, draft.to);
  const draftOk = draftRange !== null && draftRange !== "default";
  const periodLabel = period
    ? `${COUNT_PERIODS.find((x) => x.from === period.from && x.to === period.to)?.label ?? "고른 기간"} ${period.from} ~ ${period.to}`
    : null;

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
          하루 합계{" "}
          <span className="text-sm font-normal text-muted">{periodLabel ?? `최근 ${DAILY_COUNT_DAYS}일`}, 한국 날짜</span>
        </h3>
        <p className="mt-1 text-xs text-muted">
          결정 9-c(2026-12-04): 누른 사람·결과와 무관한 날짜별 숫자만. 한 회선이 하루 이름마다 30번 넘게 보내면 더 세지 않는다.
        </p>
        <div role="group" aria-label="하루 합계·질문별 열람 기간" className="mt-2 flex flex-wrap items-end gap-2 text-sm print:hidden">
          <button
            type="button"
            aria-pressed={period === null}
            onClick={() => loadCounts(null)}
            className="rounded-full border border-line px-3 py-1.5 hover:border-accent hover:text-accent aria-pressed:border-accent aria-pressed:text-accent"
          >
            최근 {DAILY_COUNT_DAYS}일
          </button>
          {COUNT_PERIODS.map((p) => (
            <button
              key={p.label}
              type="button"
              aria-pressed={period?.from === p.from && period?.to === p.to}
              onClick={() => loadCounts({ from: p.from, to: p.to })}
              className="rounded-full border border-line px-3 py-1.5 hover:border-accent hover:text-accent aria-pressed:border-accent aria-pressed:text-accent"
            >
              {p.label} ({p.from.slice(5)} ~ {p.to.slice(5)})
            </button>
          ))}
          <label className="flex flex-col text-xs text-muted">
            시작
            <input
              type="date"
              value={draft.from}
              onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value }))}
              className="rounded-lg border border-line bg-surface px-2 py-1 text-sm text-ink"
            />
          </label>
          <label className="flex flex-col text-xs text-muted">
            끝(포함)
            <input
              type="date"
              value={draft.to}
              onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))}
              className="rounded-lg border border-line bg-surface px-2 py-1 text-sm text-ink"
            />
          </label>
          <button
            type="button"
            disabled={!draftOk}
            onClick={() => loadCounts({ ...draft })}
            className="rounded-full border border-line px-3 py-1.5 hover:border-accent hover:text-accent disabled:text-muted"
          >
            이 기간 보기
          </button>
        </div>
        {period && (
          <p className="mt-2 text-xs text-muted">
            지인 검증 기간에 볼 것: 테스트 완주 수가 기록 양식의 참가자 수보다 적으면 중간에 그만둔 사람이 있다(과제 3). 결과 공유·이미지 저장
            수는 &lsquo;공유 의향&rsquo; 점수 옆에 두는 행동 참고값이다(기준은 질문지 점수). 사이트 주소는 공개돼 있어 진행자 본인·다른 방문도
            섞이므로 참가자 수와 크게 다르면 그 차이부터 확인한다. 방문 수는 Cloudflare Web Analytics에서 같은 기간으로 본다.
          </p>
        )}
        <div className="mt-2" aria-live="polite">
          {status(counts)}
          {counts.status === "ok" &&
            (counts.items.length === 0 ? (
              <p className="text-sm text-muted">아직 없다.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[28rem] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-line text-left">
                      <th scope="col" className="px-2 py-2 font-semibold">
                        날짜
                      </th>
                      {COUNT_LABELS.map(([, label]) => (
                        <th key={label} scope="col" className="px-2 py-2 text-right font-semibold">
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-line font-semibold">
                      <th scope="row" className="px-2 py-2 text-left">
                        {period ? "기간 합계" : `${DAILY_COUNT_DAYS}일 합계`}
                      </th>
                      {COUNT_LABELS.map(([name]) => (
                        <td key={name} className="px-2 py-2 text-right tabular-nums">
                          {countTotals(counts.items)[name] ?? 0}
                        </td>
                      ))}
                    </tr>
                    {countRows(counts.items).map(([day, row]) => (
                      <tr key={day} className="border-b border-line">
                        <td className="px-2 py-2 tabular-nums">{day}</td>
                        {COUNT_LABELS.map(([name]) => (
                          <td key={name} className="px-2 py-2 text-right tabular-nums">
                            {row[name] ?? 0}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
        </div>
      </div>

      <div>
        <h3 className="font-semibold">
          질문별 열람{" "}
          <span className="text-sm font-normal text-muted">{periodLabel ? `${periodLabel} 합계` : "최근 14일 합계"}, 많은 순</span>
        </h3>
        <p className="mt-1 text-xs text-muted">
          {period
            ? "위에서 고른 기간의 합계(홈 순서 계산과는 무관). 지인 검증 과제 1 '끌리는 질문 하나'가 어디로 몰렸는지 본다."
            : "홈 질문 순서(사용자 결정 12/4)에 쓰는 숫자. 합계가 질문당 평균 20회를 넘기 전에는 홈이 고정 무작위 순서다."}{" "}
          같은 탭에서 같은 질문은 한 번만 센다.
        </p>
        <div className="mt-2" aria-live="polite">
          {status(counts)}
          {counts.status === "ok" &&
            (questionViewRows(counts.items, period).length === 0 ? (
              <p className="text-sm text-muted">아직 없다.</p>
            ) : (
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line text-left">
                    <th scope="col" className="px-2 py-2 font-semibold">
                      질문
                    </th>
                    <th scope="col" className="px-2 py-2 text-right font-semibold">
                      열람
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {questionViewRows(counts.items, period).map(([id, n]) => (
                    <tr key={id} className="border-b border-line">
                      <td className="px-2 py-2">
                        {questions[id] ?? "(목록에 없는 질문)"}
                        <span className="block text-xs text-muted">{id}</span>
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums">{n}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}
        </div>
      </div>

      <div>
        <h3 className="font-semibold">
          남용 제한 <span className="text-sm font-normal text-muted">최근 {LIMIT_STATS_DAYS}일, 통과 / 막힘(429)</span>
        </h3>
        <p className="mt-1 text-xs text-muted">
          막힘이 정상 사용자 때문인지 보려는 표. 막힘 비율이 꾸준히 높으면 상한(src/lib/empathy/handler.ts·feedback/handler.ts)을
          올린다. 급증 = 사이트 전체에서 같은 카드에 통과한 공감이 10분 동안 30번 넘은 경우(막지는 않음). 막힘은 D1 쓰기를
          아끼려고 1분 단위로 묶어 기록해, 서버가 내려가며 마지막 1분 몫이 빠질 수 있는 어림수다.
        </p>
        <div className="mt-2" aria-live="polite">
          {status(limits)}
          {limits.status === "ok" &&
            (limits.items.length === 0 ? (
              <p className="text-sm text-muted">아직 기록이 없다.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[28rem] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-line text-left">
                      <th scope="col" className="px-2 py-2 font-semibold">날짜</th>
                      <th scope="col" className="px-2 py-2 text-right font-semibold">공감</th>
                      <th scope="col" className="px-2 py-2 text-right font-semibold">의견</th>
                      <th scope="col" className="px-2 py-2 font-semibold">급증 카드</th>
                    </tr>
                  </thead>
                  <tbody>
                    {byDay(limits.items).map((row) => (
                      <tr key={row.day} className="border-b border-line align-top">
                        <th scope="row" className="px-2 py-2 text-left font-normal tabular-nums">{row.day}</th>
                        <LimitCell row={row} api="empathy" />
                        <LimitCell row={row} api="feedback" />
                        <td className="px-2 py-2 text-xs">
                          {row.surge.length ? row.surge.map((c) => cards[c] ?? c).join(", ") : <span className="text-muted">없음</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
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
