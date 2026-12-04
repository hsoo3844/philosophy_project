/**
 * 지인 검증 설문 API. Cloudflare Pages Function(functions/api/verify.ts)이 D1을 넘겨 호출한다.
 *
 * POST /api/verify  { …설문 값(src/lib/verify/survey.ts), website? }  → 201 { ok: true }
 * 저장: 설문 응답과 받은 시각만. 이름·이메일·IP, 테스트에서 고른 답·닉네임·결과 주소는 받지도 저장하지도 않는다.
 * 남용 방지(의견 보내기와 같은 기준, src/lib/ratelimit/limit.ts 재사용):
 *  - Origin이 없거나 다른 사이트면 거부(403).
 *  - 한 회선(IPv4 하나·IPv6 /56) 하루 VERIFY_PER_NETWORK_DAY건, IPv6 /48 하루 VERIFY_PER_WIDE_DAY건(429 'too many').
 *  - 사이트 전체 최근 24시간 VERIFY_PER_SITE_DAY건(429 'busy'). 지인 5~10명이 대상이라 낮게 둔다.
 *  - 똑같은 응답이 최근 24시간 안에 있으면 다시 저장하지 않고 성공으로 답한다(두 번 누름·다시 보내기).
 *  - 사람 눈에 안 보이는 칸(website)이 채워져 있으면 저장하지 않고 성공처럼 답한다.
 * 보관: 1년(의견과 같음). 새 응답을 받을 때와 그날 첫 쓰기 요청의 정리(limit.ts daySalt)에서 지운다.
 */
import { VERIFY_RETENTION_DAYS, overLimit, recordBlocked, type LimitDb, type LimitOptions } from "../ratelimit/limit";
import { parseSurvey } from "./survey";

export const VERIFY_PER_NETWORK_DAY = 10;
export const VERIFY_PER_WIDE_DAY = 50;
export const VERIFY_PER_SITE_DAY = 200;
const MAX_BYTES = 10_000;

export type VerifyError = "forbidden" | "too large" | "bad json" | "invalid" | "busy" | "too many";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
const fail = (error: VerifyError, status: number) => json({ error }, status);

const DAY = 24 * 60 * 60 * 1000;
const ago = (now: Date, ms: number) => new Date(now.getTime() - ms).toISOString();

const COLUMNS = ["why", "alike", "quote", "state", "share", "again", "stuck", "stuck_note", "note"] as const;
const SAME_SQL = `SELECT COUNT(*) AS n FROM verify_response WHERE created_at > ? AND ${COLUMNS.map((c) => `${c} = ?`).join(" AND ")}`;
const INSERT_SQL = `INSERT INTO verify_response (created_at, ${COLUMNS.join(", ")}) VALUES (?, ${COLUMNS.map(() => "?").join(", ")})`;

async function count(db: LimitDb, sql: string, ...args: unknown[]) {
  const { results } = await db.prepare(sql).bind(...args).all<{ n: number }>();
  return Number(results[0]?.n ?? 0);
}

export async function handleVerify(request: Request, db: LimitDb, opts: LimitOptions = {}): Promise<Response> {
  const now = opts.now ?? new Date();
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST" } });
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return fail("forbidden", 403);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES) return fail("too large", 413);

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return fail("bad json", 400);
  }
  const { website } = (payload ?? {}) as { website?: unknown };
  if (typeof website === "string" && website !== "") return json({ ok: true }, 201);
  const parsed = parseSurvey(payload);
  if (!parsed.ok) return fail("invalid", 400);
  // 미리보기: 실서비스 D1에 쓰지 않고 받은 것처럼 답한다.
  if (opts.readOnly) return json({ ok: true }, 201);

  const a = parsed.answer;
  const values = [a.why, a.alike, a.quote, a.state, a.share, a.again, a.stuck.join(","), a.stuckNote, a.note];
  if ((await count(db, SAME_SQL, ago(now, DAY), ...values)) > 0) return json({ ok: true }, 201);
  if ((await count(db, "SELECT COUNT(*) AS n FROM verify_response WHERE created_at > ?", ago(now, DAY))) >= VERIFY_PER_SITE_DAY) {
    await recordBlocked(db, "verify:site", now);
    return fail("busy", 429);
  }
  const limited = await overLimit(
    db,
    request,
    [
      { scope: "verify", name: "network", max: VERIFY_PER_NETWORK_DAY },
      { scope: "verify-wide", name: "network-wide", max: VERIFY_PER_WIDE_DAY, wide: true },
    ],
    { ...opts, now },
  );
  if (limited) {
    await recordBlocked(db, `verify:${limited}`, now);
    return fail("too many", 429);
  }
  await db.prepare("DELETE FROM verify_response WHERE created_at < ?").bind(ago(now, VERIFY_RETENTION_DAYS * DAY)).run();
  await db.prepare(INSERT_SQL).bind(now.toISOString(), ...values).run();
  return json({ ok: true }, 201);
}
