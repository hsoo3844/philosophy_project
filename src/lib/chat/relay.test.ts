import { beforeEach, describe, expect, it } from "vitest";
import { resetLimitCache } from "../ratelimit/limit";
import { sqliteD1 } from "../testing/sqlite-d1";
import { readNdjson, type ChatCard, type ClientEvent, type UpstreamEvent } from "./protocol";
import { CHAT_LIMITS, chatMode, handleChat, parseRequest, sign, type ChatDeps } from "./relay";

const card = (id: string, philosopher: string, name: string): ChatCard => ({
  id,
  question: id.split("-").slice(0, 2).join("-"),
  questionTitle: "질문",
  philosopher,
  name,
  school: "stoic",
  hook: "생각을 멈추는 것이 가장 강한 유혹",
  quoteType: "paraphrase",
  source: { book: "책", location: "1장" },
});
const CARDS = new Map(
  [card("work-quit-marx", "marx", "마르크스"), card("work-quit-marcus-aurelius", "marcus-aurelius", "마르쿠스 아우렐리우스")].map((c) => [c.id, c]),
);

const PROD = "https://philosophy-project.pages.dev/api/chat";
const PREVIEW = "https://drafts.philosophy-project.pages.dev/api/chat";
const post = (url: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(url, { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7", ...headers }, body: JSON.stringify(body) });
const ask = (text: string, philosopher = "all") => ({ messages: [{ role: "user", content: text }], philosopher });

/** 가짜 친구 서버: 이벤트를 NDJSON 스트림으로(delayMs마다 한 줄). */
function upstream(events: UpstreamEvent[], delayMs = 0, seen: Request[] = []): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    seen.push(new Request(input as string, init));
    const body = new ReadableStream<Uint8Array>({
      async start(c) {
        for (const e of events) {
          if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
          c.enqueue(new TextEncoder().encode(JSON.stringify(e) + "\n"));
        }
        c.close();
      },
    });
    return new Response(body, { headers: { "content-type": "application/x-ndjson" } });
  }) as typeof fetch;
}

const UPSTREAM_ENV = { CHAT_ENABLED: "1", CHAT_UPSTREAM_URL: "https://ai.example/chat", CHAT_UPSTREAM_SECRET: "s3cret" };
const deps = (over: Partial<ChatDeps> = {}): ChatDeps => ({ env: UPSTREAM_ENV, cards: async () => CARDS, exampleDelayMs: 0, ...over });

async function events(res: Response): Promise<ClientEvent[]> {
  const out: ClientEvent[] = [];
  for await (const e of readNdjson<ClientEvent>(res.body!)) out.push(e);
  return out;
}

beforeEach(() => resetLimitCache());

describe("켜기·모드", () => {
  it("본 주소는 기본 꺼짐(404), 미리보기·로컬은 예시 모드, 비밀값까지 있어야 친구 서버", async () => {
    expect((await handleChat(post(PROD, ask("퇴사")), deps({ env: {} }))).status).toBe(404);
    expect(chatMode(post(PREVIEW, {}), {})).toBe("example");
    expect(chatMode(new Request("http://localhost:8788/api/chat"), {})).toBe("example");
    expect(chatMode(post(PROD, {}), { CHAT_ENABLED: "1" })).toBe("example");
    expect(chatMode(post(PROD, {}), UPSTREAM_ENV)).toBe("upstream");
  });

  it("POST만, 다른 사이트 Origin·이상한 본문·500자 초과는 거부", async () => {
    expect((await handleChat(new Request(PREVIEW), deps({ env: {} }))).status).toBe(405);
    expect((await handleChat(post(PREVIEW, ask("퇴사"), { origin: "https://evil.example" }), deps({ env: {} }))).status).toBe(403);
    expect((await handleChat(post(PREVIEW, { messages: [] }), deps({ env: {} }))).status).toBe(400);
    expect((await handleChat(post(PREVIEW, ask("가".repeat(501))), deps({ env: {} }))).status).toBe(400);
    expect(parseRequest({ messages: [{ role: "assistant", content: "x" }] })).toBeNull(); // 마지막은 사용자
    expect(parseRequest({ ...ask("x"), philosopher: "../etc" })).toBeNull();
    const many = Array.from({ length: 30 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: `m${i}` }));
    expect(parseRequest({ messages: [...many, { role: "user", content: "끝" }] })!.messages).toHaveLength(10);
  });
});

describe("예시 답 모드(가짜 응답)", () => {
  it("빠른 질문 → 안내(질문 링크) → 철학자 답 + 검증된 근거 카드 → 끝", async () => {
    const ev = await events(await handleChat(post(PREVIEW, ask("퇴사하고 싶어요")), deps({ env: {} })));
    const msgs = ev.filter((e) => e.type === "message");
    expect(msgs[0]).toMatchObject({ philosopher: null, link: { href: "/q/work-quit/" } });
    expect(msgs.slice(1).map((m) => m.type === "message" && m.philosopher)).toEqual(["marcus-aurelius", "marx"]);
    const cites = ev.filter((e) => e.type === "citations");
    expect(cites).toHaveLength(2);
    expect(cites[0]).toMatchObject({ cards: [{ cardId: "work-quit-marcus-aurelius", href: "/q/work-quit/#work-quit-marcus-aurelius" }] });
    const text = ev.map((e) => (e.type === "delta" ? e.text : "")).join("");
    expect(text).toContain("마르크스는 '생각을 멈추는 것이 가장 강한 유혹'이라고 봤어요.");
    expect(ev.at(-1)).toEqual({ type: "done", mode: "example" });
  });

  it("예시가 없는 입력은 '준비 중' 안내만", async () => {
    const ev = await events(await handleChat(post(PREVIEW, ask("날씨가 좋아요")), deps({ env: {} })));
    expect(ev.filter((e) => e.type === "message")).toEqual([{ type: "message", philosopher: null }]);
    expect(ev.filter((e) => e.type === "citations")).toHaveLength(0);
  });
});

describe("친구 서버 중계", () => {
  it("요청: HMAC 서명·타임스탬프, 언어 ko·요청 id·대화·철학자. 응답 스트림을 그대로 흘리되 근거는 공개 카드로 검증", async () => {
    const seen: Request[] = [];
    const f = upstream(
      [
        { type: "message", philosopher: "marx" },
        { type: "delta", text: "마르크스는 " },
        { type: "delta", text: "이렇게 봤어요." },
        { type: "citations", cards: [{ cardId: "work-quit-marx", quoteType: "direct" }, { cardId: "made-up-card" }, { cardId: "work-quit-marcus-aurelius" }] },
        { type: "done" },
      ],
      0,
      seen,
    );
    const ev = await events(await handleChat(post(PROD, { ...ask("퇴사"), profile: { match: "marx", schools: { stoic: 30 } } }), deps({ fetch: f })));
    expect(ev).toContainEqual({ type: "message", philosopher: "marx", name: "마르크스", school: "stoic" });
    // 없는 id·다른 철학자 카드는 버리고, 인용 수준은 친구 서버 값이 아니라 우리 카드 값
    expect(ev.find((e) => e.type === "citations")).toEqual({
      type: "citations",
      cards: [{ cardId: "work-quit-marx", href: "/q/work-quit/#work-quit-marx", quoteType: "paraphrase", source: { book: "책", location: "1장" } }],
    });
    expect(ev.at(-1)).toEqual({ type: "done", mode: "upstream" });

    const r = seen[0];
    const body = await r.text();
    const sent = JSON.parse(body);
    expect(sent).toMatchObject({ lang: "ko", philosopher: "all", messages: [{ role: "user", content: "퇴사" }], profile: { match: "marx", schools: { stoic: 30 } } });
    expect(sent.requestId).toMatch(/^[0-9a-f-]{36}$/);
    const ts = r.headers.get("x-galimgil-timestamp")!;
    expect(r.headers.get("x-galimgil-signature")).toBe(await sign("s3cret", ts, body));
  });

  it("근거가 하나도 맞지 않는 철학자 말풍선은 숨김(unsupported), 고르지 않은 철학자·모르는 철학자 말풍선은 버림", async () => {
    const f = upstream([
      { type: "message", philosopher: "marx" },
      { type: "delta", text: "근거 없는 말" },
      { type: "citations", cards: [{ cardId: "nope" }] },
      { type: "message", philosopher: "marcus-aurelius" },
      { type: "delta", text: "다른 사람" },
      { type: "message", philosopher: "unknown-person" },
      { type: "delta", text: "모르는 사람" },
      { type: "done" },
    ]);
    const ev = await events(await handleChat(post(PROD, ask("퇴사", "marx")), deps({ fetch: f })));
    expect(ev.filter((e) => e.type === "unsupported")).toHaveLength(1);
    const text = ev.map((e) => (e.type === "delta" ? e.text : "")).join("");
    expect(text).toBe("근거 없는 말");
  });

  it("첫 응답이 늦거나 전체가 길면 멈추고 안내", async () => {
    const slow = upstream([{ type: "message", philosopher: "marx" }], 80);
    const ev = await events(await handleChat(post(PROD, ask("퇴사")), deps({ fetch: slow, timeouts: { firstMs: 20, totalMs: 1000 } })));
    expect(ev).toContainEqual(expect.objectContaining({ type: "notice", code: "timeout" }));

    const long = upstream(
      [{ type: "message", philosopher: "marx" }, ...Array.from({ length: 20 }, () => ({ type: "delta", text: "가" }) as UpstreamEvent)],
      15,
    );
    const ev2 = await events(await handleChat(post(PROD, ask("퇴사")), deps({ fetch: long, timeouts: { firstMs: 1000, totalMs: 100 } })));
    expect(ev2.at(-1)).toMatchObject({ type: "notice", code: "timeout" });
  });

  it("친구 서버 오류(HTTP·error 이벤트)는 사용자 안내로", async () => {
    const down = (async () => new Response("x", { status: 503 })) as unknown as typeof fetch;
    const ev = await events(await handleChat(post(PROD, ask("퇴사")), deps({ fetch: down })));
    expect(ev).toContainEqual(expect.objectContaining({ type: "notice", code: "upstream" }));
    const err = upstream([{ type: "error", code: "overloaded" }]);
    const ev2 = await events(await handleChat(post(PROD, ask("퇴사")), deps({ fetch: err })));
    expect(ev2).toContainEqual(expect.objectContaining({ type: "notice", code: "upstream" }));
    // AI 서버가 위기를 감지하면(error crisis) 고정 위기 안내로
    const crisis = upstream([{ type: "error", code: "crisis" }]);
    const ev3 = await events(await handleChat(post(PROD, ask("요즘 다 놓고 싶어요")), deps({ fetch: crisis })));
    expect(ev3).toContainEqual({ type: "crisis" });
  });
});

describe("위기·상한·저장", () => {
  it("위기 표현이면 친구 서버를 부르지 않고 고정 안내(상한과 무관)", async () => {
    const seen: Request[] = [];
    const ev = await events(await handleChat(post(PROD, ask("요즘 너무 힘들어서 죽고 싶어요")), deps({ fetch: upstream([], 0, seen) })));
    expect(ev[0]).toEqual({ type: "crisis" });
    expect(seen).toHaveLength(0);
  });

  it("회선당 하루 상한을 넘으면 429, 대화 내용은 저장하지 않고 횟수만", async () => {
    const { db, rows } = sqliteD1();
    const d = deps({ env: {}, db });
    for (let i = 0; i < CHAT_LIMITS.network; i++) {
      const res = await handleChat(post(PREVIEW, ask("퇴사하고 싶어요")), d);
      expect(res.status).toBe(200);
      await events(res);
    }
    const over = await handleChat(post(PREVIEW, ask("퇴사하고 싶어요")), d);
    expect(over.status).toBe(429);
    expect(((await over.json()) as { error: string }).error).toBe("limit");
    const dump = JSON.stringify([rows("SELECT * FROM rate_limit"), rows("SELECT * FROM rate_stats")]);
    expect(dump).not.toContain("퇴사");
    expect(dump).not.toContain("203.0.113");
  });

  it("사이트 전체 하루 상한", async () => {
    const { db } = sqliteD1();
    const d = deps({ env: {}, db });
    let last = 200;
    for (let i = 0; i <= CHAT_LIMITS.global; i++) {
      const res = await handleChat(post(PREVIEW, ask("날씨"), { "cf-connecting-ip": `198.51.${Math.floor(i / 250)}.${i % 250}` }), d);
      last = res.status;
      if (res.status === 200) await events(res);
    }
    expect(last).toBe(429);
  });
});
