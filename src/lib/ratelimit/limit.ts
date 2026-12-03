/**
 * 공감·의견 API의 남용 제한(외부 감사 2026-12-03). 코드와 D1만 쓴다(유료 기능·새 계정 없음).
 *
 * 개인정보를 최소로 하려고 이렇게 한다:
 *  - IP 주소는 저장하지 않는다. 요청을 처리하는 동안 메모리에서만 읽어 '그날의 비밀 솔트'로 HMAC 해시를 만든다.
 *    IPv6는 한 사람이 주소를 쉽게 바꿀 수 있어 앞 64비트(/64, 보통 한 가입자 회선)만 쓴다.
 *  - 솔트는 한국 시간 하루마다 새로 무작위로 만들고(rate_salt), 하루가 지나면 그날의 해시(rate_limit)와 함께 지운다.
 *    솔트가 지워지면 운영자도 해시에서 IP를 되찾을 수 없다.
 *  - 해시에는 제한 범위(예: 'empathy-card' + 카드 id)를 함께 넣는다. 저장되는 것은 해시·횟수·날짜뿐이라
 *    같은 사람이 어느 카드를 눌렀는지 서로 잇거나, 해시에서 카드를 알아낼 수 없다.
 *  - 지우기: 각 서버 인스턴스가 그날 처음 요청을 받을 때 지난날의 행을 지운다. 요청이 없는 날에는 다음 요청 때 지운다.
 */

type Stmt = {
  bind(...values: unknown[]): Stmt;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
};
export type LimitDb = { prepare(sql: string): Stmt };

/** 한 사람(회선)이 하루에 넘을 수 없는 횟수. scope는 해시에 함께 들어가는 범위 이름. */
export type LimitRule = { scope: string; max: number };

const KST_OFFSET = 9 * 60 * 60 * 1000;

/** 한국 시간 기준 날짜(YYYY-MM-DD). 제한과 솔트가 이 날짜마다 바뀐다. */
export function kstDay(now: Date): string {
  return new Date(now.getTime() + KST_OFFSET).toISOString().slice(0, 10);
}

/**
 * 요청한 회선. Cloudflare가 붙이는 cf-connecting-ip를 읽는다. IPv6는 /64 앞부분만.
 * 헤더가 없으면(로컬 개발 등) 모두 같은 'unknown'으로 묶는다.
 */
export function clientNetwork(request: Request): string {
  const ip = (request.headers.get("cf-connecting-ip") ?? "").trim().toLowerCase();
  if (!ip) return "unknown";
  const v4 = ip.match(/(\d{1,3}(?:\.\d{1,3}){3})$/); // IPv4, IPv4가 섞인 IPv6(::ffff:1.2.3.4)
  if (v4) return v4[1];
  // IPv6: '::' 축약을 풀어 앞 네 칸(/64)만 남긴다.
  const [h, t] = ip.split("::");
  const head = h ? h.split(":") : [];
  const tail = t ? t.split(":") : [];
  const groups = t === undefined ? head : [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill("0"), ...tail];
  return `${groups.slice(0, 4).map((g) => (parseInt(g, 16) || 0).toString(16)).join(":")}::/64`;
}

function randomHex(bytes: number) {
  const a = crypto.getRandomValues(new Uint8Array(bytes));
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmac(secret: string, text: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(text)));
  // 앞 16바이트만(충돌은 사실상 없고, 저장 값은 더 짧게)
  return [...sig.slice(0, 16)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** 인스턴스 안에서 그날의 솔트를 기억해 요청마다 DB를 읽지 않게 한다. */
let cached: { day: string; salt: string } | null = null;

/** 테스트용: 인스턴스 기억을 비운다. */
export function resetLimitCache() {
  cached = null;
}

async function daySalt(db: LimitDb, day: string): Promise<string> {
  if (cached?.day === day) return cached.salt;
  // 이 인스턴스가 오늘 처음 받은 요청: 지난날의 해시·솔트를 지운다.
  await db.prepare("DELETE FROM rate_limit WHERE day < ?").bind(day).run();
  await db.prepare("DELETE FROM rate_salt WHERE day < ?").bind(day).run();
  // 여러 인스턴스가 동시에 만들어도 먼저 들어간 하나만 남는다.
  await db.prepare("INSERT OR IGNORE INTO rate_salt (day, salt) VALUES (?, ?)").bind(day, randomHex(32)).run();
  const { results } = await db.prepare("SELECT salt FROM rate_salt WHERE day = ?").bind(day).all<{ salt: string }>();
  const salt = results[0]?.salt;
  if (!salt) throw new Error("rate_salt missing");
  cached = { day, salt };
  return salt;
}

/**
 * 규칙마다 오늘 횟수를 1 올리고, 하나라도 max를 넘으면 true(거부).
 * 넘은 뒤의 요청도 횟수는 오르지만 저장 값이 늘지 않아(같은 행) 상관없다.
 */
export async function overLimit(db: LimitDb, request: Request, rules: LimitRule[], now = new Date()): Promise<boolean> {
  const day = kstDay(now);
  const salt = await daySalt(db, day);
  const net = clientNetwork(request);
  let over = false;
  for (const rule of rules) {
    const key = await hmac(salt, `${rule.scope}\n${net}`);
    const { results } = await db
      .prepare(
        "INSERT INTO rate_limit (key, day, n) VALUES (?, ?, 1) ON CONFLICT(key) DO UPDATE SET n = n + 1 RETURNING n",
      )
      .bind(key, day)
      .all<{ n: number }>();
    if (Number(results[0]?.n ?? 0) > rule.max) over = true;
  }
  return over;
}
