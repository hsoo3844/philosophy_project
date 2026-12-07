/**
 * 어드민 대시보드 API(읽기 전용). 기본 인증을 통과한 요청만 여기에 온다(어드민 프로젝트: 루트 미들웨어 scripts/admin-site-middleware.ts).
 * GET /admin/api/feedback → { items: [{ id, created_at, page, body }] }  최신순 100개
 *   ?area=<키>  고른 항목으로 거르기(예: idea = 새 질문 제안). 'area:<키>'로 고른 의견 + 그 영역 경로에서 보낸 의견.
 * GET /admin/api/empathy  → { items: [{ card, near, far }] }              합계 많은 순
 * GET /admin/api/limits   → { items: [{ day, name, n }] }                  남용 제한 집계(최근 7일, 숫자만). 이름은 src/lib/ratelimit/limit.ts
 * GET /admin/api/verify   → { items: [지인 검증 설문 응답] }              최신순 200개
 * 어드민 배포(scripts/deploy-admin.sh)에 이 파일만 복사하므로 다른 src 파일을 불러오지 않는다.
 */
type Stmt = { bind(...values: unknown[]): Stmt; all<T>(): Promise<{ results: T[] }> };
export type ReadOnlyDb = { prepare(sql: string): Stmt };

export type FeedbackItem = { id: number; created_at: string; page: string; body: string };
export type EmpathyItem = { card: string; near: number; far: number };
/** name: 'empathy:ok' | 'empathy:<막힌 상한>' | 'feedback:ok' | 'feedback:<막힌 상한>' | 'surge:<카드 id>' */
export type LimitStatItem = { day: string; name: string; n: number };
export const LIMIT_STATS_DAYS = 7;
/** 하루 합계 카운터(결정 9-c): 날짜·이름별 숫자. */
export type DailyCountItem = { day: string; name: string; n: number };
export const DAILY_COUNT_DAYS = 30;

export const FEEDBACK_LIMIT = 100;

const FEEDBACK_SELECT = "SELECT id, created_at, page, body FROM feedback";
const FEEDBACK_ORDER = `ORDER BY id DESC LIMIT ${FEEDBACK_LIMIT}`;

/**
 * 영역 키 → 그 영역 경로(LIKE 패턴). src/lib/feedback/page.ts의 areaOfPath와 같은 규칙(테스트로 맞춤).
 * 이 파일은 다른 src 파일을 불러오지 않으므로 여기 따로 둔다. 'etc'(나머지 경로)는 경로로 거르지 않는다.
 */
export const AREA_PATH_PATTERNS: Record<string, string[]> = {
  home: ["/"],
  question: ["/q/%", "/topics/%"],
  test: ["/test%"],
  result: ["/result/%"],
  philosopher: ["/philosophers%"],
};
const AREA_KEY = /^[a-z]{1,20}$/;

function feedbackQuery(area: string | null): { sql: string; binds: string[] } {
  if (!area) return { sql: `${FEEDBACK_SELECT} ${FEEDBACK_ORDER}`, binds: [] };
  const paths = Object.hasOwn(AREA_PATH_PATTERNS, area) ? AREA_PATH_PATTERNS[area] : [];
  const where = ["page = ?", ...paths.map(() => "page LIKE ?")].join(" OR ");
  return { sql: `${FEEDBACK_SELECT} WHERE ${where} ${FEEDBACK_ORDER}`, binds: [`area:${area}`, ...paths] };
}
const EMPATHY_SQL =
  "SELECT card, SUM(CASE WHEN kind = 'near' THEN count ELSE 0 END) AS near, SUM(CASE WHEN kind = 'far' THEN count ELSE 0 END) AS far " +
  "FROM empathy GROUP BY card ORDER BY (near + far) DESC, near DESC, card LIMIT 1000";

// 날짜는 한국 시간 YYYY-MM-DD 문자열이라 사전순 = 날짜순. 7일 전 날짜는 SQLite가 계산한다(+9시간 = 한국 시간).
const LIMITS_SQL =
  `SELECT day, name, n FROM rate_stats WHERE day >= date('now', '+9 hours', '-${LIMIT_STATS_DAYS - 1} days') ` +
  "ORDER BY day DESC, name LIMIT 2000";

const COUNTS_SQL =
  `SELECT day, name, n FROM daily_count WHERE day >= date('now', '+9 hours', '-${DAILY_COUNT_DAYS - 1} days') ` +
  "ORDER BY day DESC, name LIMIT 2000";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

async function list(request: Request, db: ReadOnlyDb | undefined, sql: string, binds: string[] = []) {
  if (request.method !== "GET") return new Response(null, { status: 405, headers: { allow: "GET" } });
  if (!db) return json({ error: "no db" }, 503);
  try {
    const stmt = db.prepare(sql);
    const { results } = await (binds.length ? stmt.bind(...binds) : stmt).all();
    return json({ items: results });
  } catch {
    // 테이블이 아직 없을 때(마이그레이션 전) 등
    return json({ error: "db" }, 500);
  }
}

/** 지인 검증 설문 응답(src/lib/verify/). 하루 상한 200건이라도 지인 대상이라 최신 200건이면 충분. */
export const VERIFY_LIMIT = 200;
const VERIFY_SQL =
  "SELECT id, created_at, why, alike, quote, state, share, again, stuck, stuck_note, note " +
  `FROM verify_response ORDER BY id DESC LIMIT ${VERIFY_LIMIT}`;
export const handleAdminVerify = (request: Request, db: ReadOnlyDb | undefined) => list(request, db, VERIFY_SQL);

export function handleAdminFeedback(request: Request, db: ReadOnlyDb | undefined) {
  const area = new URL(request.url).searchParams.get("area");
  if (area !== null && !AREA_KEY.test(area)) return Promise.resolve(json({ error: "bad area" }, 400));
  const { sql, binds } = feedbackQuery(area);
  return list(request, db, sql, binds);
}
export const handleAdminEmpathy = (request: Request, db: ReadOnlyDb | undefined) => list(request, db, EMPATHY_SQL);
export const handleAdminLimits = (request: Request, db: ReadOnlyDb | undefined) => list(request, db, LIMITS_SQL);
/** 어드민 하루 합계·질문별 열람의 기간 바로가기(지인 검증 키트의 기간과 같게). */
export const COUNT_PERIODS = [{ label: "지인 검증 1차", from: "2026-12-14", to: "2026-12-27" }] as const;

/** 기간 지정 하루 합계: ?from=YYYY-MM-DD&to=YYYY-MM-DD(한국 날짜, 양끝 포함). 지인 검증 기간처럼 지난 기간을 보려고. */
export const COUNTS_RANGE_MAX_DAYS = 92;
const COUNTS_RANGE_SQL = "SELECT day, name, n FROM daily_count WHERE day >= ? AND day <= ? ORDER BY day DESC, name LIMIT 5000";
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** 둘 다 없으면 "default"(최근 30일), 올바른 기간이면 그 기간, 아니면 null(400). */
export function countsRange(from: string | null, to: string | null): { from: string; to: string } | "default" | null {
  if (from === null && to === null) return "default";
  if (!from || !to || !DAY.test(from) || !DAY.test(to)) return null;
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  // 없는 날짜(2026-02-31 등)는 Date가 다음 달로 넘기므로 되돌려 같은지 본다.
  const same = (t: number, s: string) => !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === s;
  if (!same(a, from) || !same(b, to)) return null;
  if (a > b || (b - a) / 86400_000 + 1 > COUNTS_RANGE_MAX_DAYS) return null;
  return { from, to };
}

export function handleAdminCounts(request: Request, db: ReadOnlyDb | undefined) {
  const q = new URL(request.url).searchParams;
  const range = countsRange(q.get("from"), q.get("to"));
  if (range === null) return Promise.resolve(json({ error: "bad range" }, 400));
  if (range === "default") return list(request, db, COUNTS_SQL);
  return list(request, db, COUNTS_RANGE_SQL, [range.from, range.to]);
}

/**
 * 4주 점검(계획서 K2): 공개 뒤 4주 숫자를 한 장으로. GET /admin/api/review[?from=&to=] → { summary: ReviewSummary }
 * 기본 기간은 공개일부터 4주(점검일 전날까지). 기간 형식·길이 규칙은 하루 합계와 같다(countsRange).
 * - 하루 합계(daily_count)·의견(feedback)은 기간 그대로. 의견 created_at은 UTC ISO라 한국 날짜로 바꿔 거른다.
 * - 공감(empathy)은 날짜 없이 누적만 있어 '지금까지 합계'.
 * - 남용 집계(rate_stats)는 14일만 보관(src/lib/ratelimit/limit.ts STATS_DAYS)이라 기간 중 남아 있는 날만 더한다.
 */
export const REVIEW_PERIOD = { label: "공개 4주", from: "2027-02-15", to: "2027-03-14", checkOn: "2027-03-15" } as const;

export type ReviewSummary = {
  from: string;
  to: string;
  /** test_complete·result_share·image_save + q = 질문 열람 합계 */
  counts: Record<string, number>;
  feedback: { total: number; idea: number };
  empathy: { near: number; far: number; cards: number };
  /** 이름 앞부분(empathy·feedback·verify·count·count-q)별 통과·막힘 합계, 급증한 카드 수 */
  limits: { ok: Record<string, number>; blocked: Record<string, number>; surgeCards: number; firstDay: string | null };
};

const REVIEW_COUNTS_SQL =
  "SELECT CASE WHEN name LIKE 'q:%' THEN 'q' ELSE name END AS name, SUM(n) AS n FROM daily_count WHERE day >= ? AND day <= ? GROUP BY 1";
const REVIEW_FEEDBACK_SQL =
  "SELECT COUNT(*) AS total, COALESCE(SUM(page = 'area:idea'), 0) AS idea FROM feedback " +
  "WHERE date(created_at, '+9 hours') >= ? AND date(created_at, '+9 hours') <= ?";
const REVIEW_EMPATHY_SQL =
  "SELECT COALESCE(SUM(CASE WHEN kind = 'near' THEN count END), 0) AS near, COALESCE(SUM(CASE WHEN kind = 'far' THEN count END), 0) AS far, " +
  "COUNT(DISTINCT card) AS cards FROM empathy WHERE count > 0";
const REVIEW_LIMITS_SQL = "SELECT name, SUM(n) AS n, MIN(day) AS first FROM rate_stats WHERE day >= ? AND day <= ? GROUP BY name";

type NameN = { name: string; n: number };

/** 남용 집계 행 → 통과·막힘 합계(순수 함수). */
export function summarizeLimits(rows: (NameN & { first?: string })[]): ReviewSummary["limits"] {
  const ok: Record<string, number> = {};
  const blocked: Record<string, number> = {};
  let surgeCards = 0;
  let firstDay: string | null = null;
  for (const { name, n, first } of rows) {
    if (first && (!firstDay || first < firstDay)) firstDay = first;
    const api = name.slice(0, name.indexOf(":"));
    if (api === "surge") surgeCards += 1;
    else if (name.endsWith(":ok")) ok[api] = (ok[api] ?? 0) + n;
    else blocked[api] = (blocked[api] ?? 0) + n;
  }
  return { ok, blocked, surgeCards, firstDay };
}

export async function handleAdminReview(request: Request, db: ReadOnlyDb | undefined) {
  if (request.method !== "GET") return new Response(null, { status: 405, headers: { allow: "GET" } });
  const q = new URL(request.url).searchParams;
  const asked = countsRange(q.get("from"), q.get("to"));
  if (asked === null) return json({ error: "bad range" }, 400);
  const { from, to } = asked === "default" ? REVIEW_PERIOD : asked;
  if (!db) return json({ error: "no db" }, 503);
  try {
    const rows = <T>(sql: string, ...binds: string[]) => {
      const stmt = db.prepare(sql);
      return (binds.length ? stmt.bind(...binds) : stmt).all<T>().then((r) => r.results);
    };
    const [counts, feedback, empathy, limits] = await Promise.all([
      rows<NameN>(REVIEW_COUNTS_SQL, from, to),
      rows<ReviewSummary["feedback"]>(REVIEW_FEEDBACK_SQL, from, to),
      rows<ReviewSummary["empathy"]>(REVIEW_EMPATHY_SQL),
      rows<NameN & { first: string }>(REVIEW_LIMITS_SQL, from, to),
    ]);
    const summary: ReviewSummary = {
      from,
      to,
      counts: Object.fromEntries(counts.map((r) => [r.name, Number(r.n)])),
      feedback: { total: Number(feedback[0]?.total ?? 0), idea: Number(feedback[0]?.idea ?? 0) },
      empathy: { near: Number(empathy[0]?.near ?? 0), far: Number(empathy[0]?.far ?? 0), cards: Number(empathy[0]?.cards ?? 0) },
      limits: summarizeLimits(limits.map((r) => ({ ...r, n: Number(r.n) }))),
    };
    return json({ summary });
  } catch {
    return json({ error: "db" }, 500);
  }
}
