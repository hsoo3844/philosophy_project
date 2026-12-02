/**
 * 의견 보내기 API의 핵심 로직. Cloudflare Pages Function(functions/api/feedback.ts)이 D1을 넘겨 호출한다.
 *
 * POST /api/feedback  { body, page?, website? }  → 201 { ok: true }
 * 저장: 의견 본문, 화면 값(src/lib/feedback/page.ts), 받은 시각. IP·쿠키 등 누군지 알 수 있는 정보는 저장하지 않는다.
 * 남용 방지(식별 정보 없이):
 *  - 5자 미만이거나 같은 글자만 반복한 글 거부, 1000자 초과 거부
 *  - 최근 7일 안에 같은 본문이 이미 있으면 거부(409)
 *  - 사이트 전체에서 1분에 30건 넘게 들어오면 잠시 거부(429)
 *  - 사람 눈에 안 보이는 칸(website)이 채워져 있으면 저장하지 않고 성공처럼 답한다(자동 입력 봇)
 * 보관: 1년 지난 의견은 새 의견을 받을 때 지운다(개인정보처리방침 2번).
 */
import { isValidPage } from "./page";

export const FEEDBACK_MIN = 5;
export const FEEDBACK_MAX = 1000;
export const RETENTION_DAYS = 365;
const DUPLICATE_DAYS = 7;
const RATE_PER_MINUTE = 30;

type Stmt = {
  bind(...values: unknown[]): Stmt;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
};
export type FeedbackDb = { prepare(sql: string): Stmt };

export type FeedbackError = "too short" | "too long" | "duplicate" | "busy" | "bad json" | "forbidden" | "too large";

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

export async function handleFeedback(request: Request, db: FeedbackDb, now = new Date()): Promise<Response> {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST" } });

  // 다른 사이트의 페이지가 브라우저로 대신 보내는 것을 막는다.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return fail("forbidden", 403);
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

  if ((await count(db, "SELECT COUNT(*) AS n FROM feedback WHERE created_at > ?", ago(now, 60_000))) >= RATE_PER_MINUTE) {
    return fail("busy", 429);
  }
  if ((await count(db, "SELECT COUNT(*) AS n FROM feedback WHERE body = ? AND created_at > ?", text, ago(now, DUPLICATE_DAYS * DAY))) > 0) {
    return fail("duplicate", 409);
  }

  await db.prepare("DELETE FROM feedback WHERE created_at < ?").bind(ago(now, RETENTION_DAYS * DAY)).run();
  await db
    .prepare("INSERT INTO feedback (created_at, page, body) VALUES (?, ?, ?)")
    .bind(now.toISOString(), where, text)
    .run();
  return json({ ok: true }, 201);
}
