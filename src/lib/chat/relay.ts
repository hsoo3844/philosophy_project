/**
 * POST /api/chat — 화면과 친구 서버(AI) 사이의 중계. 명세서: docs/ai/integration.md.
 *
 * - 켜기: 환경 변수 CHAT_ENABLED=1. 기본은 꺼짐(본 사이트는 꺼진 채 배포). 미리보기 주소(*.philosophy-project.pages.dev,
 *   본 주소 제외)와 로컬(localhost)은 예시 답 모드로 늘 켜진다.
 * - 모드: CHAT_ENABLED=1 + CHAT_UPSTREAM_URL + CHAT_UPSTREAM_SECRET이 모두 있으면 친구 서버, 아니면 예시 답(가짜 응답).
 * - 지키는 것: Origin 확인, 입력 500자, 회선당·전체 하루 상한(기존 남용 제한), 위기 표현이면 친구 서버를 부르지 않고 고정 안내,
 *   근거 카드는 우리 공개 카드 목록으로 검증(없는 id·다른 철학자 카드는 버림, 근거가 하나도 안 맞는 말풍선은 숨김),
 *   첫 응답·전체 시간 제한, 대화 내용은 저장하지 않음(횟수만 셈).
 */
import { overGlobal, overLimit, recordBlocked, recordStat, type LimitDb } from "../ratelimit/limit";
import { exampleUpstream } from "./example";
import {
  ANSWER_MAX,
  CHAT_MAX,
  HISTORY_MAX,
  isCrisis,
  ndjson,
  readNdjson,
  type ChatCard,
  type ChatTurn,
  type ClientEvent,
  type ClientRequest,
  type UpstreamEvent,
} from "./protocol";

/** 하루 상한(사용자 결정 전 보수적으로). 회선(IPv4 주소 하나·IPv6 /56) 20번, 넓은 회선(/48) 200번, 사이트 전체 300번. */
export const CHAT_LIMITS = { network: 20, wide: 200, global: 300 } as const;
/** 친구 서버 시간 제한: 첫 이벤트까지 15초, 전체 60초. */
export const CHAT_TIMEOUTS = { firstMs: 15_000, totalMs: 60_000 } as const;
/** 말풍선 하나의 최대 글자 수(넘는 글은 버림). */
const BUBBLE_MAX = 2000;

export type ChatEnv = {
  CHAT_ENABLED?: string;
  CHAT_UPSTREAM_URL?: string;
  CHAT_UPSTREAM_SECRET?: string;
  RATE_SECRET?: string;
};

export type ChatDeps = {
  env: ChatEnv;
  /** 남용 제한용 D1. 없으면(로컬) 제한을 건너뛴다. */
  db?: LimitDb;
  /** 공개 카드(빌드 때 내보낸 /data/chat-cards.json). */
  cards: () => Promise<Map<string, ChatCard>>;
  fetch?: typeof fetch;
  now?: () => Date;
  exampleDelayMs?: number;
  timeouts?: { firstMs: number; totalMs: number };
};

export const NOTICES = {
  timeout: "답이 너무 늦어져 멈췄어요. 잠시 뒤 다시 물어봐 주세요.",
  upstream: "지금은 답을 가져오지 못했어요. 잠시 뒤 다시 시도해 주세요.",
  limit: "오늘 물어볼 수 있는 횟수를 다 썼어요. 내일 다시 와 주세요.",
  busy: "오늘은 질문이 많이 몰려 잠시 쉬어요. 내일 다시 와 주세요.",
} as const;

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

/** 미리보기·로컬 주소(본 주소 philosophy-project.pages.dev 제외)인지. */
export function isPreviewHost(hostname: string) {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname.endsWith(".philosophy-project.pages.dev");
}

export function chatMode(request: Request, env: ChatEnv): "off" | "upstream" | "example" {
  const on = env.CHAT_ENABLED === "1";
  if (on && env.CHAT_UPSTREAM_URL && env.CHAT_UPSTREAM_SECRET) return "upstream";
  return on || isPreviewHost(new URL(request.url).hostname) ? "example" : "off";
}

const ID = /^[a-z0-9-]{1,40}$/;

/** 요청 본문 검사. 이상하면 null. 지난 대화는 최근 HISTORY_MAX개만, 글자 수를 잘라서 넘긴다. */
export function parseRequest(raw: unknown): ClientRequest | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.messages) || r.messages.length === 0) return null;
  const turns: ChatTurn[] = [];
  for (const m of r.messages.slice(-HISTORY_MAX)) {
    if (!m || typeof m !== "object") return null;
    const { role, content } = m as Record<string, unknown>;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") return null;
    const text = content.trim();
    if (!text) return null;
    if (role === "user" && text.length > CHAT_MAX) return null;
    turns.push({ role, content: text.slice(0, ANSWER_MAX) });
  }
  if (turns.at(-1)!.role !== "user") return null;
  const philosopher = r.philosopher ?? "all";
  if (typeof philosopher !== "string" || (philosopher !== "all" && !ID.test(philosopher))) return null;
  let profile: ClientRequest["profile"];
  if (r.profile && typeof r.profile === "object") {
    const p = r.profile as Record<string, unknown>;
    const match = typeof p.match === "string" && ID.test(p.match) ? p.match : undefined;
    const schools =
      p.schools && typeof p.schools === "object"
        ? Object.fromEntries(
            Object.entries(p.schools as Record<string, unknown>).filter(
              ([k, v]) => ID.test(k) && typeof v === "number" && v >= 0 && v <= 100,
            ) as [string, number][],
          )
        : undefined;
    profile = { ...(match ? { match } : {}), ...(schools && Object.keys(schools).length ? { schools } : {}) };
  }
  return { messages: turns, philosopher, ...(profile && Object.keys(profile).length ? { profile } : {}) };
}

const enc = new TextEncoder();

/** 친구 서버 인증: X-Galimgil-Signature = hex(HMAC-SHA256(비밀키, "<timestamp>.<본문>")). */
export async function sign(secret: string, timestamp: string, body: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(`${timestamp}.${body}`)));
  return [...sig].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function* upstreamEvents(req: ClientRequest, env: ChatEnv, f: typeof fetch, signal: AbortSignal, now: Date): AsyncGenerator<UpstreamEvent> {
  const body = JSON.stringify({ requestId: crypto.randomUUID(), lang: "ko", ...req });
  const ts = String(Math.floor(now.getTime() / 1000));
  const res = await f(env.CHAT_UPSTREAM_URL!, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/x-ndjson",
      "x-galimgil-timestamp": ts,
      "x-galimgil-signature": await sign(env.CHAT_UPSTREAM_SECRET!, ts, body),
    },
    body,
    signal,
  });
  if (!res.ok || !res.body) {
    yield { type: "error", code: `http_${res.status}` };
    return;
  }
  yield* readNdjson<UpstreamEvent>(res.body);
}

/** 다음 이벤트를 시간 제한 안에서 기다린다. 넘으면 "timeout". */
async function nextWithin<T>(it: AsyncIterator<T>, ms: number): Promise<IteratorResult<T> | "timeout"> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<"timeout">((r) => (timer = setTimeout(() => r("timeout"), Math.max(0, ms))));
  try {
    return await Promise.race([it.next(), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export async function handleChat(request: Request, deps: ChatDeps): Promise<Response> {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST" } });
  const mode = chatMode(request, deps.env);
  if (mode === "off") return json({ error: "disabled" }, 404);
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return json({ error: "forbidden" }, 403);
  if (Number(request.headers.get("content-length") ?? 0) > 32_000) return json({ error: "too large" }, 413);

  let req: ClientRequest | null = null;
  try {
    req = parseRequest(await request.json());
  } catch {
    req = null;
  }
  if (!req) return json({ error: "bad request" }, 400);

  const now = deps.now?.() ?? new Date();
  const last = req.messages.at(-1)!.content;

  // 위기 표현: 상한과 무관하게, 친구 서버를 부르지 않고 고정 안내
  if (isCrisis(last)) {
    if (deps.db) await recordStat(deps.db, "chat:crisis", now).catch(() => {});
    return stream(async (send) => {
      send({ type: "crisis" });
      send({ type: "done", mode: mode === "upstream" ? "upstream" : "example" });
    });
  }

  if (deps.db) {
    const over = await overLimit(
      deps.db,
      request,
      [
        { scope: "chat", name: "network", max: CHAT_LIMITS.network },
        { scope: "chat-wide", name: "wide", max: CHAT_LIMITS.wide, wide: true },
      ],
      { now, secret: deps.env.RATE_SECRET },
    );
    if (over) {
      await recordBlocked(deps.db, `chat:${over}`, now);
      return json({ error: "limit", text: NOTICES.limit }, 429);
    }
    if (await overGlobal(deps.db, "chat", CHAT_LIMITS.global, now)) {
      await recordBlocked(deps.db, "chat:global", now);
      return json({ error: "busy", text: NOTICES.busy }, 429);
    }
    await recordStat(deps.db, `chat:${mode}`, now);
  }

  const cards = await deps.cards();
  const people = new Map<string, ChatCard>();
  for (const c of cards.values()) if (!people.has(c.philosopher)) people.set(c.philosopher, c);
  const timeouts = deps.timeouts ?? CHAT_TIMEOUTS;
  const abort = new AbortController();
  const source =
    mode === "upstream"
      ? upstreamEvents(req, deps.env, deps.fetch ?? fetch, abort.signal, now)
      : exampleUpstream(last, req.philosopher, cards, deps.exampleDelayMs ?? 25);

  return stream(async (send) => {
    const started = Date.now();
    let first = true;
    // 지금 말풍선: 근거가 하나도 맞지 않으면 끝날 때 숨긴다(철학자 말풍선만)
    let cur: { philosopher: string | null; skip: boolean; valid: number; len: number } | null = null;
    const close = () => {
      if (cur && cur.philosopher && !cur.skip && cur.valid === 0) send({ type: "unsupported" });
      cur = null;
    };
    const it = source[Symbol.asyncIterator]();
    try {
      for (;;) {
        const left = first ? timeouts.firstMs : timeouts.totalMs - (Date.now() - started);
        let r: IteratorResult<UpstreamEvent> | "timeout";
        try {
          r = await nextWithin(it, Math.min(left, timeouts.totalMs - (Date.now() - started)));
        } catch {
          close();
          send({ type: "notice", code: "upstream", text: NOTICES.upstream });
          break;
        }
        if (r === "timeout") {
          abort.abort();
          close();
          send({ type: "notice", code: "timeout", text: NOTICES.timeout });
          break;
        }
        if (r.done) {
          close();
          send({ type: "done", mode: mode === "upstream" ? "upstream" : "example" });
          break;
        }
        first = false;
        const e = r.value;
        if (e.type === "message") {
          close();
          const p = e.philosopher;
          const known = p === null || people.has(p);
          // 한 명을 골랐으면 다른 철학자 말풍선은 버린다. 모르는 철학자도 버린다.
          const skip = !known || (p !== null && req.philosopher !== "all" && p !== req.philosopher);
          cur = { philosopher: p, skip, valid: 0, len: 0 };
          if (!skip) {
            const info = p ? people.get(p) : undefined;
            send({
              type: "message",
              philosopher: p,
              ...(info ? { name: info.name, school: info.school } : {}),
              ...(mode === "example" && e.link ? { link: e.link } : {}),
            });
          }
        } else if (e.type === "delta") {
          if (!cur || cur.skip || typeof e.text !== "string") continue;
          const room = BUBBLE_MAX - cur.len;
          if (room <= 0) continue;
          const text = e.text.slice(0, room);
          cur.len += text.length;
          send({ type: "delta", text });
        } else if (e.type === "citations") {
          if (!cur || cur.skip || !cur.philosopher || !Array.isArray(e.cards)) continue;
          const ok = e.cards
            .map((x) => (x && typeof x.cardId === "string" ? cards.get(x.cardId) : undefined))
            .filter((c): c is ChatCard => !!c && c.philosopher === cur!.philosopher);
          const unique = [...new Map(ok.map((c) => [c.id, c])).values()];
          if (unique.length === 0) continue;
          cur.valid += unique.length;
          send({
            type: "citations",
            // 인용 수준·출처는 친구 서버 값이 아니라 우리 카드 값으로
            cards: unique.map((c) => ({ cardId: c.id, href: `/q/${c.question}/#${c.id}`, quoteType: c.quoteType, source: c.source })),
          });
        } else if (e.type === "done") {
          close();
          send({ type: "done", mode: mode === "upstream" ? "upstream" : "example" });
          break;
        } else if (e.type === "error") {
          close();
          // AI 서버가 위기 신호를 감지하면 철학 답 대신 고정 위기 안내(명세서 4장 7)
          if (e.code === "crisis") send({ type: "crisis" });
          else send({ type: "notice", code: "upstream", text: NOTICES.upstream });
          break;
        }
      }
    } finally {
      abort.abort();
      void it.return?.(undefined);
    }
  });
}

/** NDJSON 스트림 응답. 대화 내용은 어디에도 저장하지 않는다. */
function stream(run: (send: (e: ClientEvent) => void) => Promise<void>): Response {
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const writer = writable.getWriter();
  const send = (e: ClientEvent) => void writer.write(enc.encode(ndjson(e))).catch(() => {});
  void run(send)
    .catch(() => send({ type: "notice", code: "upstream", text: NOTICES.upstream }))
    .finally(() => void writer.close().catch(() => {}));
  return new Response(readable, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" },
  });
}
