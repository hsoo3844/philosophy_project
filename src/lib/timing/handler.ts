/**
 * 시간 기록 API(사용자 승인 2026-12-09: 화면 체류·문항 응답·테스트 전체 시간을 GA4 대신 D1에). functions/api/timing.ts가 D1을 넘겨 호출한다.
 *
 * POST /api/timing  { run?, items: [...] }(src/lib/timing/schema.ts)  → 204
 * 저장: 한국 날짜·이벤트·대상 id·활성 시간 등(timing_log). IP·브라우저·기기 정보, 고른 답·닉네임은 받지도 저장하지도 않는다.
 * run(테스트 회차 무작위 값)은 문항·테스트 행에만 붙이고 화면 시간 행에는 붙이지 않는다.
 * 남용 방지(하루 합계 카운터와 같은 방식, src/lib/ratelimit/limit.ts 재사용):
 *  - Origin이 없거나 다른 사이트면 거부(403). 본문 TIMING_MAX_BYTES 초과 413, 형식이 틀리면 400.
 *  - 한 회선(IPv4 하나·IPv6 /56) 하루 TIMING_PER_NETWORK_DAY번 보냄, IPv6 /48 그 10배. 넘으면 저장하지 않고 204.
 * 보관: 90일(TIMING_RETENTION_DAYS, limit.ts). 그날 첫 쓰기 요청의 정리(daySalt)에서 지운다.
 */
import { kstDay, overLimit, recordBlocked, type LimitDb, type LimitOptions } from "../ratelimit/limit";
import { TIMING_MAX_BYTES, timingBody, type TimingItem } from "./schema";

/** 한 회선이 하루에 보낼 수 있는 묶음 수. 묶음 하나 = 화면을 떠날 때 한 번 또는 테스트 한 번(문항 묶음). */
export const TIMING_PER_NETWORK_DAY = 60;
export const TIMING_PER_WIDE_DAY = 600;

const noContent = () => new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
const fail = (error: string, status: number) =>
  new Response(JSON.stringify({ error }), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const COLUMNS = "day, event, target, ms, run, pos, changes, revisit, scroll";

function row(day: string, run: string | null, x: TimingItem): unknown[] {
  if (x.e === "page_time") return [day, x.e, x.t, x.ms, null, null, null, null, x.scroll ?? null];
  if (x.e === "question_time") return [day, x.e, x.t, x.ms, run, x.pos, x.changes, x.revisit ? 1 : 0, null];
  return [day, x.e, x.t, x.ms, run, null, null, null, null];
}

export async function handleTiming(request: Request, db: LimitDb, opts: LimitOptions = {}): Promise<Response> {
  const now = opts.now ?? new Date();
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST" } });
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return fail("forbidden", 403);
  if (Number(request.headers.get("content-length") ?? 0) > TIMING_MAX_BYTES) return fail("too large", 413);

  let text: string;
  try {
    text = await request.text();
  } catch {
    return fail("bad body", 400);
  }
  // content-length가 없거나 틀린 요청도 실제 길이로 한 번 더
  if (new TextEncoder().encode(text).length > TIMING_MAX_BYTES) return fail("too large", 413);
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    return fail("bad json", 400);
  }
  const parsed = timingBody.safeParse(payload);
  if (!parsed.success) return fail("invalid", 400);
  // 미리보기(drafts·<해시>·timing-logs-draft 등): 검사만 하고 D1에 쓰지 않는다.
  if (opts.readOnly) return noContent();

  const limited = await overLimit(
    db,
    request,
    [
      { scope: "timing", name: "network", max: TIMING_PER_NETWORK_DAY },
      { scope: "timing-wide", name: "network-wide", max: TIMING_PER_WIDE_DAY, wide: true },
    ],
    { ...opts, now },
  );
  if (limited) {
    await recordBlocked(db, `timing:${limited}`, now);
    return noContent();
  }

  const day = kstDay(now);
  const run = parsed.data.run ?? null;
  const rows = parsed.data.items.map((x) => row(day, run, x));
  // 묶음 하나 = INSERT 한 문장
  await db
    .prepare(`INSERT INTO timing_log (${COLUMNS}) VALUES ${rows.map(() => "(?, ?, ?, ?, ?, ?, ?, ?, ?)").join(", ")}`)
    .bind(...rows.flat())
    .run();
  return noContent();
}
