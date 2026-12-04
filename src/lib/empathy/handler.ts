/**
 * 공감 수 API의 핵심 로직. Cloudflare Pages Function(functions/api/empathy.ts)이 D1을 넘겨 호출한다.
 * D1 타입 패키지에 기대지 않도록 쓰는 메서드만 인터페이스로 둔다. 테스트는 가짜 DB로 한다.
 *
 * GET  /api/empathy?card=<id>            → { near, far }
 * POST /api/empathy  { card, kind }      → 1 올리고 { near, far }
 * 누가 눌렀는지는 저장하지 않는다. 브라우저당 한 번 제한은 브라우저(localStorage)에서 한다.
 * 스크립트로 한쪽 관점을 부풀리지 못하게 서버에서도 회선당 하루 상한을 둔다(src/lib/ratelimit/limit.ts,
 * IP는 저장하지 않고 그날 솔트의 해시만 하루 보관). 넘으면 429.
 */
import { noteSurge, overLimit, recordBlocked, recordStat, type LimitDb, type LimitOptions } from "../ratelimit/limit";

export const EMPATHY_KINDS = ["near", "far"] as const;
export type EmpathyKind = (typeof EMPATHY_KINDS)[number];
export type EmpathyCounts = Record<EmpathyKind, number>;

type Stmt = {
  bind(...values: unknown[]): Stmt;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
};
export type EmpathyDb = { prepare(sql: string): Stmt } & LimitDb;

/**
 * 한 회선(IPv4 주소 하나 또는 IPv6 /56)에서 하루에 셀 수 있는 횟수(외부 감사 3차: 5 → 50).
 * 브라우저가 이미 카드당 한 번으로 막으므로, 서버 상한은 정상 사용자가 닿지 않고 스크립트 남용만 잡는 크기로 둔다.
 * 국내 휴대폰은 통신사 공유 IPv4(CGNAT) 하나를 많은 사람이 나눠 써서, 공유 링크로 몰리면 한 IP에서 같은 카드가
 * 여러 번 눌릴 수 있다. 50은 그 경우에도 남고, 남용자 한 명은 카드당 하루 50까지만 보탤 수 있다.
 * 모든 카드 합 500: 공개 카드 전부를 한 사람 열 명 가까이가 한 번씩 눌러도 남는 수.
 * IPv6 /48 넓은 상한은 그 10배(휴대폰은 /48 하나에 많은 기기가 섞일 수 있어 넉넉히).
 */
export const EMPATHY_PER_CARD_DAY = 50;
export const EMPATHY_PER_NETWORK_DAY = 500;
export const WIDE_FACTOR = 10;
/** 사이트 전체에서 같은 카드에 10분 동안 이보다 많이 들어오면 어드민 집계에 '급증'으로 남긴다(막지 않음). */
export const EMPATHY_SURGE_10MIN = 30;

const CARD_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

async function counts(db: EmpathyDb, card: string): Promise<EmpathyCounts> {
  const { results } = await db
    .prepare("SELECT kind, count FROM empathy WHERE card = ?")
    .bind(card)
    .all<{ kind: string; count: number }>();
  const out: EmpathyCounts = { near: 0, far: 0 };
  for (const r of results) if ((EMPATHY_KINDS as readonly string[]).includes(r.kind)) out[r.kind as EmpathyKind] = r.count;
  return out;
}

/** isPublished: 검수 통과(approved) 카드인지. 초안 카드나 없는 id에는 공감을 받지 않는다. */
export async function handleEmpathy(
  request: Request,
  db: EmpathyDb,
  isPublished: (card: string) => Promise<boolean>,
  opts: LimitOptions = {},
): Promise<Response> {
  const now = opts.now ?? new Date();
  const url = new URL(request.url);

  if (request.method === "GET") {
    const card = url.searchParams.get("card") ?? "";
    if (!CARD_ID.test(card) || !(await isPublished(card))) return json({ error: "unknown card" }, 404);
    return json(await counts(db, card));
  }

  if (request.method === "POST") {
    // 다른 사이트의 페이지가 브라우저로 대신 누르는 것을 막는다. Origin이 없는 요청(스크립트로 반복 호출 등)도 거부
    // (외부 감사 2026-12-03). 브라우저의 POST fetch는 늘 Origin을 보낸다.
    const origin = request.headers.get("origin");
    if (!origin || origin !== url.origin) return json({ error: "forbidden" }, 403);
    if (Number(request.headers.get("content-length") ?? 0) > 200) return json({ error: "too large" }, 413);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return json({ error: "bad json" }, 400);
    }
    const { card, kind } = (body ?? {}) as { card?: unknown; kind?: unknown };
    if (typeof card !== "string" || !CARD_ID.test(card) || card.length > 100) return json({ error: "bad card" }, 400);
    if (typeof kind !== "string" || !(EMPATHY_KINDS as readonly string[]).includes(kind)) {
      return json({ error: "bad kind" }, 400);
    }
    if (!(await isPublished(card))) return json({ error: "unknown card" }, 404);
    // 미리보기: 실서비스 D1에 쓰지 않고, 누른 것처럼 보이는 수만 돌려준다(저장 안 함).
    if (opts.readOnly) {
      const shown = await counts(db, card);
      shown[kind as EmpathyKind] += 1;
      return json(shown);
    }

    const limited = await overLimit(
      db,
      request,
      [
        { scope: `empathy-card:${card}`, name: "card", max: EMPATHY_PER_CARD_DAY },
        { scope: `empathy-card-wide:${card}`, name: "card-wide", max: EMPATHY_PER_CARD_DAY * WIDE_FACTOR, wide: true },
        { scope: "empathy", name: "network", max: EMPATHY_PER_NETWORK_DAY },
        { scope: "empathy-wide", name: "network-wide", max: EMPATHY_PER_NETWORK_DAY * WIDE_FACTOR, wide: true },
      ],
      { ...opts, now },
    );
    // 막힌 요청은 D1에 쓰지 않는다(집계만 메모리에 모아 1분에 한 번, src/lib/ratelimit/limit.ts).
    // 급증 감지도 통과한 공감만 센다(막힌 남용은 '막힘' 집계에 이미 보인다).
    if (limited) {
      await recordBlocked(db, `empathy:${limited}`, now);
      return json({ error: "too many" }, 429);
    }
    await noteSurge(db, card, EMPATHY_SURGE_10MIN, now);
    await recordStat(db, "empathy:ok", now);

    await db
      .prepare(
        "INSERT INTO empathy (card, kind, count) VALUES (?, ?, 1) ON CONFLICT(card, kind) DO UPDATE SET count = count + 1",
      )
      .bind(card, kind)
      .run();
    return json(await counts(db, card));
  }

  return new Response(null, { status: 405, headers: { allow: "GET, POST" } });
}
