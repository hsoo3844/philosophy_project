/**
 * 공감·의견·하루 합계·채팅 API의 남용 제한(외부 감사 2026-12-03, 3차 보완). 코드와 D1만 쓴다(유료 기능·새 계정 없음).
 *
 * 개인정보를 최소로 하려고 이렇게 한다:
 *  - IP 주소는 저장하지 않는다. 요청을 처리하는 동안 메모리에서만 읽어 '그날의 비밀 솔트'로 HMAC 해시를 만든다.
 *  - 회선 단위: IPv4는 주소 하나. IPv6는 한 사람이 받는 주소 묶음 단위로 묶는다
 *    - 기본(fine) /56: 가정용 회선에 흔히 주는 크기(RIPE-690 권고 최소). /64로 묶으면 /56을 받은 사람이 256개 회선처럼 행세할 수 있다.
 *    - 넓게(wide) /48: 업무용 회선 크기. /48을 가진 사람이 /56 256개로 쪼개 쓰는 것을 넓은 상한으로 한 번 더 막는다.
 *      휴대폰은 기기마다 /64를 받아 /48 하나에 많은 사람이 섞일 수 있으므로 넓은 상한은 기본의 10배로 넉넉히 둔다.
 *  - 솔트는 한국 시간 하루마다 새로 무작위로 만들고(rate_salt), 하루가 지나면 그날의 해시(rate_limit)와 함께 지운다.
 *    솔트가 D1에 함께 있으므로 그날 안에는 운영자가 IPv4 전체(약 43억 개)를 대입해 되찾을 수 있다(가명값).
 *    날이 바뀌어 솔트가 지워지면 되돌릴 수 없다.
 *  - 선택: 환경 비밀값 RATE_SECRET이 있으면 솔트에 한 번 더 섞는다. 그러면 D1 내용만으로는 그날 안에도 대입할 수 없다
 *    (비밀값을 아는 운영자는 여전히 가능). 없어도 동작한다.
 *  - 해시에는 제한 범위(예: 'empathy-card:' + 카드 id)를 함께 넣는다. 저장되는 것은 해시·횟수·날짜뿐이라
 *    같은 사람이 어느 카드를 눌렀는지 서로 잇거나, 해시에서 카드를 알아낼 수 없다.
 *  - 지우기: 각 서버 인스턴스가 그날 처음 요청을 받을 때 지난날의 행을 지운다. 요청이 없는 날에는 다음 요청 때 지운다.
 *  - 집계(rate_stats): 날짜·이름별 숫자만(통과·막힘 횟수, 급증한 카드). 누구인지와 무관하고 14일 뒤 지운다.
 *  - 같은 정리에서 1년 지난 의견(feedback)·지인 검증 응답(verify_response), 90일 지난 시간 기록(timing_log)도 지운다.
 *
 * 막힌 요청은 D1에 쓰지 않는다(2026-12-04, 사용자 승인: 남용자가 쓰기 한도를 태우지 못하게).
 *  - 판정은 읽기로 한다: 오늘 횟수가 이미 상한이면 횟수를 올리지 않고 막는다(통과할 때만 올린다).
 *  - 막힘 집계는 recordBlocked가 인스턴스 메모리에 모았다가, 이름마다 그날 첫 막힘은 바로, 나머지는
 *    BLOCK_FLUSH_MS(1분)마다 한 번 n = n + k로 쓴다. 표의 '막힘 횟수' 뜻은 그대로이고, 인스턴스가 내려가며
 *    아직 쓰지 못한 1분 안쪽 몫만 빠질 수 있다(어림수).
 *  - Origin 거부(403)·잘못된 요청(400)은 핸들러가 이 파일을 부르기 전에 끝나 D1을 건드리지 않는다.
 */

type Stmt = {
  bind(...values: unknown[]): Stmt;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
};
export type LimitDb = { prepare(sql: string): Stmt };

/**
 * 한 회선이 하루에 넘을 수 없는 횟수.
 * scope: 해시에 함께 들어가는 범위 이름. name: 넘었을 때 집계에 남는 이름(예: 'card').
 * wide: IPv6를 /48로 묶는 넓은 상한(IPv4는 그대로 주소 하나).
 */
export type LimitRule = { scope: string; name: string; max: number; wide?: boolean };

export const STATS_DAYS = 14;
/**
 * 의견(feedback) 보관 기간(개인정보처리방침: 받은 날부터 1년). src/lib/feedback/handler.ts도 이 값을 쓴다.
 * 의견 창구에 새 의견이 오지 않아도 지워지도록, 그날 첫 요청(공감·의견·하루 합계·채팅 어느 것이든)의 정리에서도 지운다
 * (보관 대조 2026-12-04: 전에는 새 의견을 저장할 때만 지워, 의견이 끊기면 1년 넘은 글이 남을 수 있었다).
 */
export const FEEDBACK_RETENTION_DAYS = 365;
/** 지인 검증 설문 응답 보관 일수(의견과 같음, src/lib/verify/handler.ts). */
export const VERIFY_RETENTION_DAYS = 365;
/**
 * 시간 기록 원본(timing_log, src/lib/timing/handler.ts) 보관 일수(사용자 승인 2026-12-09).
 * Pages Functions에는 크론이 없어(크론은 별도 Worker 필요) 아래 daySalt의 '그날 첫 요청 때 정리'에서 함께 지운다.
 */
export const TIMING_RETENTION_DAYS = 90;
const KST_OFFSET = 9 * 60 * 60 * 1000;

/** 한국 시간 기준 날짜(YYYY-MM-DD). 제한과 솔트가 이 날짜마다 바뀐다. */
export function kstDay(now: Date): string {
  return new Date(now.getTime() + KST_OFFSET).toISOString().slice(0, 10);
}

function addDays(day: string, n: number) {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
}

/**
 * 요청한 회선. Cloudflare가 붙이는 cf-connecting-ip를 읽는다.
 * IPv6는 앞 56비트(wide면 48비트)만. 헤더가 없으면(로컬 개발 등) 모두 같은 'unknown'으로 묶는다.
 */
export function clientNetwork(request: Request, wide = false): string {
  const ip = (request.headers.get("cf-connecting-ip") ?? "").trim().toLowerCase();
  if (!ip) return "unknown";
  const v4 = ip.match(/(\d{1,3}(?:\.\d{1,3}){3})$/); // IPv4, IPv4가 섞인 IPv6(::ffff:1.2.3.4)
  if (v4) return v4[1];
  // IPv6: '::' 축약을 풀어 16비트 칸 8개로 만든다.
  const [h, t] = ip.split("::");
  const head = h ? h.split(":") : [];
  const tail = t ? t.split(":") : [];
  const groups = t === undefined ? head : [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill("0"), ...tail];
  const n = groups.map((g) => parseInt(g, 16) || 0);
  const bits = wide ? 48 : 56;
  // 앞 3칸(48비트) + /56이면 넷째 칸의 앞 8비트
  const prefix = wide ? n.slice(0, 3) : [...n.slice(0, 3), n[3] & 0xff00];
  return `${prefix.map((g) => g.toString(16)).join(":")}::/${bits}`;
}

function randomHex(bytes: number) {
  const a = crypto.getRandomValues(new Uint8Array(bytes));
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const enc = new TextEncoder();
/** 마지막으로 쓴 HMAC 키 몇 개만 기억(그날 솔트는 바뀌지 않으므로 요청마다 키를 다시 만들지 않게). */
const keys = new Map<string, Promise<CryptoKey>>();

async function hmac(secret: string, text: string) {
  let key = keys.get(secret);
  if (!key) {
    if (keys.size >= 4) keys.clear();
    key = crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    keys.set(secret, key);
  }
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await key, enc.encode(text)));
  // 앞 16바이트만(충돌은 사실상 없고, 저장 값은 더 짧게)
  return [...sig.slice(0, 16)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** 인스턴스 안에서 그날의 솔트를 기억해 요청마다 DB를 읽지 않게 한다. */
let cached: { day: string; salt: string } | null = null;

/** 테스트용: 인스턴스 기억(솔트, 아직 쓰지 않은 막힘 집계)을 비운다. */
export function resetLimitCache() {
  cached = null;
  pendingBlocked.clear();
  seenBlocked.clear();
  lastBlockFlush = 0;
}

async function daySalt(db: LimitDb, now: Date): Promise<string> {
  const day = kstDay(now);
  if (cached?.day === day) return cached.salt;
  // 이 인스턴스가 오늘 처음 받은 요청: 지난날의 해시·솔트, 14일 지난 집계, 1년 지난 의견을 지운다.
  await db.prepare("DELETE FROM rate_limit WHERE day < ?").bind(day).run();
  await db.prepare("DELETE FROM rate_salt WHERE day < ?").bind(day).run();
  await db.prepare("DELETE FROM rate_stats WHERE day < ?").bind(addDays(day, -STATS_DAYS)).run();
  await db
    .prepare("DELETE FROM feedback WHERE created_at < ?")
    .bind(new Date(now.getTime() - FEEDBACK_RETENTION_DAYS * 86_400_000).toISOString())
    .run();
  await db
    .prepare("DELETE FROM verify_response WHERE created_at < ?")
    .bind(new Date(now.getTime() - VERIFY_RETENTION_DAYS * 86_400_000).toISOString())
    .run();
  await db.prepare("DELETE FROM timing_log WHERE day < ?").bind(addDays(day, -TIMING_RETENTION_DAYS)).run();
  // 여러 인스턴스가 동시에 만들어도 먼저 들어간 하나만 남는다.
  await db.prepare("INSERT OR IGNORE INTO rate_salt (day, salt) VALUES (?, ?)").bind(day, randomHex(32)).run();
  const { results } = await db.prepare("SELECT salt FROM rate_salt WHERE day = ?").bind(day).all<{ salt: string }>();
  const salt = results[0]?.salt;
  if (!salt) throw new Error("rate_salt missing");
  cached = { day, salt };
  return salt;
}

/** 오늘 횟수 읽기(쓰기 없음). 없는 key는 0. */
async function current(db: LimitDb, keys: string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  if (keys.length === 0) return out;
  const { results } = await db
    .prepare(`SELECT key, n FROM rate_limit WHERE key IN (${keys.map(() => "?").join(", ")})`)
    .bind(...keys)
    .all<{ key: string; n: number }>();
  for (const r of results) out.set(r.key, Number(r.n));
  return out;
}

/** key의 오늘 횟수를 1 올리고 올린 값을 돌려준다. */
async function bump(db: LimitDb, key: string, day: string): Promise<number> {
  const { results } = await db
    .prepare("INSERT INTO rate_limit (key, day, n) VALUES (?, ?, 1) ON CONFLICT(key) DO UPDATE SET n = n + 1 RETURNING n")
    .bind(key, day)
    .all<{ n: number }>();
  return Number(results[0]?.n ?? 0);
}

export type LimitOptions = {
  now?: Date;
  secret?: string;
  /** 미리보기 주소(src/lib/deploy-host.ts): 요청 검사만 하고 D1에 아무것도 쓰지 않는다. */
  readOnly?: boolean;
};

/**
 * 규칙마다 오늘 횟수를 읽어, 이미 상한에 닿은 첫 규칙의 name을 돌려준다(이때는 아무것도 쓰지 않는다).
 * 모두 통과면 규칙마다 1씩 올리고 null. 동시에 들어온 요청 몇 개가 상한을 조금 넘길 수는 있다(읽고 쓰는 사이).
 */
export async function overLimit(db: LimitDb, request: Request, rules: LimitRule[], opts: LimitOptions = {}): Promise<string | null> {
  const at = opts.now ?? new Date();
  const day = kstDay(at);
  const base = await daySalt(db, at);
  const salt = opts.secret ? await hmac(opts.secret, base) : base;
  const keys = await Promise.all(rules.map((rule) => hmac(salt, `${rule.scope}\n${clientNetwork(request, rule.wide)}`)));
  const now = await current(db, keys);
  const hit = rules.find((rule, i) => (now.get(keys[i]) ?? 0) >= rule.max);
  if (hit) return hit.name;
  for (const key of keys) await bump(db, key, day);
  return null;
}

/**
 * 사이트 전체 하루 상한(누구인지와 무관한 카운터, 해시하지 않음). 오늘 횟수를 1 올리고 max를 넘었으면 true.
 * 예: 채팅은 비용이 드는 바깥 서버를 부르므로 전체 상한을 둔다(src/lib/chat/relay.ts).
 */
export async function overGlobal(db: LimitDb, name: string, max: number, now = new Date()): Promise<boolean> {
  const day = kstDay(now);
  await daySalt(db, now); // 지난날 행 지우기를 함께 한다
  const key = `global|${name}|${day}`;
  // 이미 상한이면 쓰지 않고 막는다(막힌 요청은 D1에 쓰지 않음)
  if (((await current(db, [key])).get(key) ?? 0) >= max) return true;
  await bump(db, key, day);
  return false;
}

/** 오늘 집계에 1을 더한다(예: 'empathy:ok', 'empathy:card'). 숫자만 남는다. */
export async function recordStat(db: LimitDb, name: string, now = new Date()) {
  await db
    .prepare("INSERT INTO rate_stats (day, name, n) VALUES (?, ?, 1) ON CONFLICT(day, name) DO UPDATE SET n = n + 1")
    .bind(kstDay(now), name)
    .run();
}

/** 1분에 한 번만 막힘 집계를 D1에 쓴다. */
export const BLOCK_FLUSH_MS = 60_000;
/** 아직 쓰지 않은 막힘 수('<날짜>\n<이름>' → 수), 이 인스턴스에서 이미 첫 막힘을 쓴 이름, 마지막으로 쓴 시각. */
const pendingBlocked = new Map<string, number>();
const seenBlocked = new Set<string>();
let lastBlockFlush = 0;

async function addStat(db: LimitDb, day: string, name: string, n: number) {
  await db
    .prepare("INSERT INTO rate_stats (day, name, n) VALUES (?, ?, ?) ON CONFLICT(day, name) DO UPDATE SET n = n + excluded.n")
    .bind(day, name, n)
    .run();
}

/**
 * 막힌 요청 집계(예: 'empathy:card', 'feedback:network'). recordStat과 같은 표·이름에 쌓이지만,
 * 막힌 요청마다 쓰지 않고 메모리에 모았다가 (이름마다 이 인스턴스의 그날 첫 막힘은 바로) 1분에 한 번 묶어 쓴다.
 */
export async function recordBlocked(db: LimitDb, name: string, now = new Date()) {
  const id = `${kstDay(now)}\n${name}`;
  pendingBlocked.set(id, (pendingBlocked.get(id) ?? 0) + 1);
  let ids: string[] = [];
  if (now.getTime() - lastBlockFlush >= BLOCK_FLUSH_MS) {
    lastBlockFlush = now.getTime();
    ids = [...pendingBlocked.keys()];
  } else if (!seenBlocked.has(id)) {
    ids = [id];
  }
  if (seenBlocked.size > 500) seenBlocked.clear();
  seenBlocked.add(id);
  for (const k of ids) {
    const n = pendingBlocked.get(k) ?? 0;
    pendingBlocked.delete(k);
    const [day, stat] = k.split("\n");
    if (n > 0) await addStat(db, day, stat, n);
  }
}

/**
 * 급증 감지(막지 않음): 사이트 전체에서 같은 카드에 10분 동안 threshold번을 넘게 들어오면
 * 그 10분 칸마다 한 번 'surge:<카드>' 집계를 남긴다. 어드민에서 보고 사람이 판단한다.
 * 사이트 전체 기준으로 막으면 남용자 한 명이 그 카드의 모두를 막을 수 있어 막지는 않는다.
 */
export async function noteSurge(db: LimitDb, card: string, threshold: number, now = new Date()) {
  const day = kstDay(now);
  const kst = new Date(now.getTime() + KST_OFFSET);
  const slot = Math.floor((kst.getUTCHours() * 60 + kst.getUTCMinutes()) / 10);
  // 개인과 무관한 카드 단위 카운터라 해시하지 않는다(그날 지움).
  const n = await bump(db, `surge|${card}|${slot}`, day);
  if (n === threshold + 1) await recordStat(db, `surge:${card}`, now);
}
