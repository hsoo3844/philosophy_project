/**
 * 의견 보내기 API의 핵심 로직. Cloudflare Pages Function(functions/api/feedback.ts)이 D1을 넘겨 호출한다.
 *
 * POST /api/feedback  { body, page?, website? }  → 201 { ok: true }
 * 저장: 의견 본문, 화면 값(src/lib/feedback/page.ts), 받은 시각. IP·쿠키 등 누군지 알 수 있는 정보는 저장하지 않는다.
 * 남용 방지:
 *  - Origin이 없거나 다른 사이트면 거부(403, 공감 API와 같은 기준). 브라우저의 POST fetch는 늘 Origin을 보낸다.
 *  - 5자 미만이거나 같은 글자만 반복한 글 거부, 1000자 초과 거부
 *  - 최근 7일 안에 같은 본문이 이미 있으면 거부(409)
 *  - 주 방어: 한 회선(IPv4 하나·IPv6 /56)에서 하루 10건, IPv6 /48 전체에서 하루 50건 넘으면 거부(429 'too many').
 *    IP는 저장하지 않고 그날 솔트의 해시만 하루 보관(src/lib/ratelimit/limit.ts). 한 사람이 반복해도 다른 사람은 막히지 않는다.
 *  - 저장 공간 안전판: 사이트 전체에서 최근 24시간에 1000건이 넘으면 잠시 거부(429 'busy').
 *    IPv4 100곳 또는 IPv6 /48 20개 이상에서 몰아 보내야 닿는 수라, 한 사람이 창구를 막지 못한다.
 *    최악에도 1년 보관분이 36.5만 건이다. D1 무료 플랜은 DB 하나가 최대 500MB다(계정 합계 5GB와 다름).
 *    본문을 꽉 채운 1000자(UTF-8 약 3KB)만 온다면 약 1.1GB로 넘치지만, 평균 길이(수백 바이트)면 100MB 안팎이다.
 *    다가가면 어드민 '의견·공감' 건수를 보고 보관 기간을 줄이거나 안전판을 낮춘다.
 *  - 사람 눈에 안 보이는 칸(website)이 채워져 있으면 저장하지 않고 성공처럼 답한다(자동 입력 봇)
 * 보관: 1년 지난 의견은 새 의견을 받을 때 지운다(개인정보처리방침 2번). 새 의견이 끊겨도 지워지도록
 *   그날 첫 쓰기 요청의 정리(src/lib/ratelimit/limit.ts daySalt)에서도 지운다.
 */
import { FEEDBACK_RETENTION_DAYS, overLimit, recordBlocked, recordStat, type LimitDb, type LimitOptions } from "../ratelimit/limit";
import { isValidPage } from "./page";

export const FEEDBACK_MIN = 5;
export const FEEDBACK_MAX = 1000;
export const RETENTION_DAYS = FEEDBACK_RETENTION_DAYS;
const DUPLICATE_DAYS = 7;
export const FEEDBACK_PER_NETWORK_DAY = 10;
export const FEEDBACK_PER_WIDE_DAY = 50;
export const FEEDBACK_PER_SITE_DAY = 1000;

type Stmt = {
  bind(...values: unknown[]): Stmt;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
};
export type FeedbackDb = { prepare(sql: string): Stmt } & LimitDb;

export type FeedbackError =
  | "too short"
  | "too long"
  | "duplicate"
  | "busy"
  | "too many"
  | "bad json"
  | "forbidden"
  | "too large";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
const fail = (error: FeedbackError, status: number) => json({ error }, status);

const ago = (now: Date, ms: number) => new Date(now.getTime() - ms).toISOString();
const DAY = 24 * 60 * 60 * 1000;

/** 줄바꿈을 맞추고 앞뒤 공백을 지운 본문. 글자 수는 브라우저 textarea maxLength와 같은 기준(UTF-16)으로 센다. */
export function cleanBody(raw: string): string {
  return raw.replace(/\r\n?/g, "\n").trim();
}

/** 글자 수와 무의미한 반복(예: "ㅋㅋㅋㅋㅋ")을 검사. 통과하면 null. */
export function checkBody(text: string): FeedbackError | null {
  if (text.length > FEEDBACK_MAX) return "too long";
  if (text.length < FEEDBACK_MIN) return "too short";
  if (new Set(text.replace(/\s/g, "")).size < 3) return "too short";
  return null;
}

async function count(db: FeedbackDb, sql: string, ...args: unknown[]) {
  const { results } = await db.prepare(sql).bind(...args).all<{ n: number }>();
  return Number(results[0]?.n ?? 0);
}

export async function handleFeedback(request: Request, db: FeedbackDb, opts: LimitOptions = {}): Promise<Response> {
  const now = opts.now ?? new Date();
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST" } });

  // 다른 사이트의 페이지가 브라우저로 대신 보내는 것, Origin 없는 스크립트 반복 호출을 막는다(외부 감사 2026-12-03).
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return fail("forbidden", 403);
  if (Number(request.headers.get("content-length") ?? 0) > 8000) return fail("too large", 413);

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return fail("bad json", 400);
  }
  const { body, page, website } = (payload ?? {}) as { body?: unknown; page?: unknown; website?: unknown };

  if (typeof website === "string" && website !== "") return json({ ok: true }, 201);
  if (typeof body !== "string") return fail("too short", 400);
  const text = cleanBody(body);
  const problem = checkBody(text);
  if (problem) return fail(problem, 400);
  const where = isValidPage(page) ? page : "";
  // 미리보기: 실서비스 D1에 쓰지 않고 받은 것처럼 답한다(검토 중 화면 흐름만 확인).
  if (opts.readOnly) return json({ ok: true }, 201);

  if ((await count(db, "SELECT COUNT(*) AS n FROM feedback WHERE body = ? AND created_at > ?", text, ago(now, DUPLICATE_DAYS * DAY))) > 0) {
    return fail("duplicate", 409);
  }
  // 사이트 전체 안전판(읽기만)을 먼저 본다: 막힌 요청이 회선 횟수를 올리지 않게.
  if ((await count(db, "SELECT COUNT(*) AS n FROM feedback WHERE created_at > ?", ago(now, DAY))) >= FEEDBACK_PER_SITE_DAY) {
    await recordBlocked(db, "feedback:site", now);
    return fail("busy", 429);
  }
  const limited = await overLimit(
    db,
    request,
    [
      { scope: "feedback", name: "network", max: FEEDBACK_PER_NETWORK_DAY },
      { scope: "feedback-wide", name: "network-wide", max: FEEDBACK_PER_WIDE_DAY, wide: true },
    ],
    { ...opts, now },
  );
  if (limited) {
    await recordBlocked(db, `feedback:${limited}`, now);
    return fail("too many", 429);
  }
  await recordStat(db, "feedback:ok", now);

  await db.prepare("DELETE FROM feedback WHERE created_at < ?").bind(ago(now, RETENTION_DAYS * DAY)).run();
  await db
    .prepare("INSERT INTO feedback (created_at, page, body) VALUES (?, ?, ?)")
    .bind(now.toISOString(), where, text)
    .run();
  return json({ ok: true }, 201);
}
