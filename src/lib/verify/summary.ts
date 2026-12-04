/**
 * 지인 검증 응답 → 통과 기준 대비(어드민). 기준 값은 사용자 확정(2026-12-04)이라 바꾸지 않는다:
 * 설명 가능성·인용 수준 절반 이상, 닮음·공유 의향 평균 3.5점, 같은 곳 3명 막힘.
 * 설명 가능성은 사람이 1번 답을 읽고 판단한다(자동 판정하지 않음).
 */
import { STUCK_AREAS, type StuckArea } from "./survey";

export const SCORE_PASS = 3.5;
export const STUCK_LIMIT = 3;

export type ResponseRow = {
  created_at: string;
  why: string;
  alike: number;
  quote: string;
  state: string;
  share: number;
  again: number;
  /** 쉼표로 이은 STUCK_AREAS 키. 없었으면 "". */
  stuck: string;
  stuck_note: string;
  note: string;
};

const average = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** 한국 날짜 YYYY-MM-DD. */
export const kstDate = (iso: string) => new Date(Date.parse(iso) + 9 * 3600_000).toISOString().slice(0, 10);

export function inPeriod<T extends { created_at: string }>(rows: T[], period: { from: string; to: string } | null): T[] {
  if (!period) return rows;
  return rows.filter((r) => {
    const d = kstDate(r.created_at);
    return d >= period.from && d <= period.to;
  });
}

export function summarize(rows: ResponseRow[]) {
  const n = rows.length;
  const quoteYes = rows.filter((r) => r.quote === "yes").length;
  const alike = average(rows.map((r) => r.alike));
  const share = average(rows.map((r) => r.share));
  const stuck = (Object.keys(STUCK_AREAS) as StuckArea[])
    .map((key) => ({ key, label: STUCK_AREAS[key], n: rows.filter((r) => r.stuck.split(",").includes(key)).length }))
    .filter((s) => s.n > 0)
    .sort((a, b) => b.n - a.n);
  return {
    n,
    /** '절반 이상'에 필요한 사람 수. */
    half: Math.ceil(n / 2),
    quoteYes,
    quotePass: n > 0 && quoteYes * 2 >= n,
    alike,
    alikePass: alike !== null && alike >= SCORE_PASS,
    share,
    sharePass: share !== null && share >= SCORE_PASS,
    again: average(rows.map((r) => r.again)),
    stuck,
    /** 3명 이상 고른 곳. 곳이 넓어 실제로 같은 지점인지는 설명을 읽고 본다. */
    stuckOver: stuck.filter((s) => s.key !== "other" && s.n >= STUCK_LIMIT),
  };
}
