"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Avatar } from "@/components/avatar/Avatar";
import { QuoteTypeLabel } from "@/components/explain/QuoteTypeLabel";
import { CHAT_MAX, CRISIS_LINES, CRISIS_WORDS, type ChatAnswer, type ChatScenario } from "@/lib/chat/types";
import { josa } from "@/lib/ko/josa";

type Person = { id: string; name: string; school: string };
type Props = { philosophers: Person[]; scenarios: ChatScenario[] };

/** 대화 한 줄. answer는 철학자 답(근거 카드 포함), note는 안내(질문 연결·준비 중), crisis는 고정 위기 안내. */
type Msg =
  | { id: number; role: "me"; text: string }
  | { id: number; role: "note"; text: string; link?: { title: string; href: string } }
  | { id: number; role: "answer"; answer: ChatAnswer & { school: string } }
  | { id: number; role: "crisis" };

/** id를 뺀 대화 한 줄(종류별로). */
type NewMsg = Msg extends infer M ? (M extends Msg ? Omit<M, "id"> : never) : never;

const STORE = "chat-draft";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const isCrisis = (t: string) => CRISIS_WORDS.some((w) => t.replace(/\s+/g, " ").includes(w));
const textOf = (m: Msg) => (m.role === "me" || m.role === "note" ? m.text : m.role === "answer" ? m.answer.text : "");

/**
 * '철학자에게 물어보기' 메신저형 미리보기(초안, 미리보기 빌드에만).
 * - 화면 전체가 대화창: 머리줄(뒤로·제목·철학자 칩·대화 지우기) → 메시지 목록 → 아래 고정 입력창.
 * - AI 연결 전이라 미리 만든 예시 답(실제 승인 카드 근거)을 '입력 중' 뒤 글자 단위로 흘려 보여 준다. 화면 위 배지로 늘 알린다.
 * - 답은 3인칭('~라고 봤어요'), 말풍선 아래 근거 카드 칩(인용 수준·출처·카드 보기)은 접지 않고 늘 보인다.
 * - 위기 표현이면 AI 답 대신 고정 위기 안내 말풍선. 대화는 이 기기에만(sessionStorage).
 */
export function ChatDraft({ philosophers, scenarios }: Props) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [who, setWho] = useState("all");
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState<Person | "note" | null>(null);
  // 지금 흘러나오는 말풍선(id)과 보인 글자 수
  const [stream, setStream] = useState<{ id: number; shown: number } | null>(null);
  const [live, setLive] = useState("");
  const [vp, setVp] = useState<{ h: number; top: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const gen = useRef(0); // '대화 지우기'로 진행 중인 답을 멈추는 번호
  const nextId = useRef(1);
  const ids = { input: useId(), count: useId(), who: useId() };
  const people = useMemo(() => new Map(philosophers.map((p) => [p.id, p])), [philosophers]);
  const busy = typing !== null || stream !== null;

  // 처음: 저장된 대화 + 결과에서 #me=<철학자>로 오면 그 철학자를 기본으로(해시라 서버로 안 감)
  // 읽기 전에 저장하면 빈 대화로 덮어쓰므로, 읽은 뒤에만 저장한다(loaded)
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = JSON.parse(sessionStorage.getItem(STORE) ?? "null") as { msgs: Msg[]; who: string } | null;
        if (saved?.msgs?.length) {
          setMsgs(saved.msgs);
          nextId.current = Math.max(...saved.msgs.map((m) => m.id)) + 1;
        }
        if (saved?.who && (saved.who === "all" || philosophers.some((p) => p.id === saved.who))) setWho(saved.who);
      } catch {
        // 저장이 막혀도 무시
      }
      const me = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("me");
      if (me && philosophers.some((p) => p.id === me)) setWho(me);
      setLoaded(true);
    });
  }, [philosophers]);

  useEffect(() => {
    if (!loaded) return;
    try {
      sessionStorage.setItem(STORE, JSON.stringify({ msgs, who }));
    } catch {
      // 무시
    }
  }, [msgs, who, loaded]);

  // 화면 전체 대화창: 뒤 페이지는 스크롤하지 않고, 모바일 키보드가 올라오면 보이는 영역(visualViewport)에 맞춘다
  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    // 뒤에 깔린 사이트 머리글·꼬리말은 키보드·스크린리더가 들어가지 않게(inert). 대화창이 화면 전체라 보이지 않는 곳이다
    const touched: Element[] = [];
    for (let node: Element | null = root.current; node && node !== document.body; node = node.parentElement) {
      for (const sib of node.parentElement?.children ?? []) {
        if (sib !== node && !sib.hasAttribute("inert") && sib.tagName !== "SCRIPT") {
          sib.setAttribute("inert", "");
          touched.push(sib);
        }
      }
    }
    const vv = window.visualViewport;
    const fit = () => vv && setVp({ h: vv.height, top: vv.offsetTop });
    fit();
    vv?.addEventListener("resize", fit);
    vv?.addEventListener("scroll", fit);
    return () => {
      html.style.overflow = prev;
      touched.forEach((el) => el.removeAttribute("inert"));
      vv?.removeEventListener("resize", fit);
      vv?.removeEventListener("scroll", fit);
    };
  }, []);

  // 새 내용이 오면 맨 아래로(사용자가 위를 읽는 중이면 그대로)
  const stick = useRef(true);
  useLayoutEffect(() => {
    const el = list.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [msgs, stream, typing, vp]);

  const push = useCallback((m: NewMsg) => {
    const msg = { ...m, id: nextId.current++ } as Msg;
    setMsgs((xs) => [...xs, msg]);
    return msg;
  }, []);

  /** 입력 중 표시 → 말풍선을 글자 단위로 흘린다. 동작 줄이기 설정이면 바로 다 보인다. */
  const reply = useCallback(
    async (m: NewMsg, by: Person | "note", g: number) => {
      setTyping(by);
      await sleep(700);
      if (gen.current !== g) return;
      setTyping(null);
      const msg = push(m);
      const full = textOf(msg);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!reduce && full) {
        for (let i = 1; i <= full.length; i += 2) {
          if (gen.current !== g) return;
          setStream({ id: msg.id, shown: i });
          await sleep(28);
        }
      }
      setStream(null);
      // 스크린리더에는 다 흘러나온 뒤 한 번에 알린다(글자마다 읽지 않게)
      setLive(
        msg.role === "answer"
          ? `${msg.answer.name}의 답: ${msg.answer.text} 근거 카드 ${msg.answer.evidence.length}장`
          : msg.role === "crisis"
            ? "지금 많이 힘들다면 혼자 견디지 마세요. 자살예방상담전화 109, 정신건강위기상담전화 1577-0199"
            : full,
      );
      await sleep(250);
    },
    [push],
  );

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim().slice(0, CHAT_MAX);
      if (!text || busy) return;
      const g = gen.current;
      stick.current = true;
      push({ role: "me", text });
      setDraft("");
      setLive(`보낸 고민: ${text}`);
      if (isCrisis(text)) {
        await reply({ role: "crisis" }, "note", g);
        return;
      }
      const s = scenarios.find((x) => x.chip === text) ?? scenarios.find((x) => x.keywords.some((k) => text.includes(k)));
      const pick = who === "all" ? null : people.get(who)!;
      const answers = s ? s.answers.filter((a) => !pick || a.philosopher === pick.id) : [];
      if (!s || answers.length === 0) {
        const name = pick ? josa(pick.name, "은") : "이 고민은";
        await reply(
          {
            role: "note",
            text: pick
              ? `${name} 이 고민에 대한 카드가 아직 준비 중이에요. 철학자를 '전체'로 바꾸면 다른 철학자의 생각을 볼 수 있어요.`
              : `${name} 아직 이어진 카드가 준비 중이에요. 아래 빠른 질문으로 어떻게 답하는지 볼 수 있어요.`,
          },
          "note",
          g,
        );
        return;
      }
      await reply({ role: "note", text: `이 고민은 사이트의 이 질문과 닿아 있어요. 철학자들의 생각이 이렇게 갈려요.`, link: s.question }, "note", g);
      for (const a of answers) {
        if (gen.current !== g) return;
        await reply({ role: "answer", answer: a }, people.get(a.philosopher)!, g);
      }
    },
    [busy, push, reply, scenarios, who, people],
  );

  const clear = () => {
    gen.current++;
    setMsgs([]);
    setTyping(null);
    setStream(null);
    setLive("대화를 지웠어요");
    input.current?.focus();
  };

  // 입력창 높이: 내용에 맞춰 늘고(최대 6줄쯤) 넘치면 안에서 스크롤
  useLayoutEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [draft]);

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter 보내기·Shift+Enter 줄바꿈. 한글 조합 중 Enter는 무시, 터치 기기는 Enter가 줄바꿈(보내기는 버튼)
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    e.preventDefault();
    void send(draft);
  };

  const chosen = who === "all" ? null : people.get(who);

  return (
    <div
      ref={root}
      className="fixed inset-x-0 top-0 z-50 flex h-dvh flex-col bg-bg text-ink"
      style={vp ? { height: vp.h, top: vp.top } : undefined}
    >
      {/* 머리줄 */}
      <header className="shrink-0 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-2 py-1.5 sm:px-4">
          <Link href="/" aria-label="뒤로(홈)" className="grid size-11 shrink-0 place-items-center rounded-full text-2xl text-muted hover:bg-bg hover:text-ink">
            <span aria-hidden>‹</span>
          </Link>
          <h1 className="min-w-0 flex-1 truncate text-base font-bold">철학자에게 물어보기</h1>
          <label htmlFor={ids.who} className="sr-only">
            누구에게 물을까요
          </label>
          <span
            data-school={chosen?.school}
            className="relative inline-flex min-h-11 shrink-0 items-center rounded-full border border-sc-line bg-sc-soft px-3 text-sm font-semibold text-ink"
          >
            <span aria-hidden className="max-w-[7.5rem] truncate">
              {chosen ? chosen.name : "전체"} ▾
            </span>
            {/* 칩 모양 그대로 고르기(네이티브 선택이라 키보드·스크린리더가 그대로 된다) */}
            <select
              id={ids.who}
              value={who}
              onChange={(e) => setWho(e.target.value)}
              className="absolute inset-0 cursor-pointer appearance-none rounded-full opacity-0"
            >
              <option value="all">전체 — 생각이 갈리는 철학자들</option>
              {philosophers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </span>
          <button
            type="button"
            onClick={clear}
            disabled={msgs.length === 0 && !busy}
            className="min-h-11 shrink-0 rounded-full px-3 text-sm text-muted hover:bg-bg hover:text-ink disabled:cursor-default"
          >
            대화 지우기
          </button>
        </div>
        <p className="border-t border-line bg-draft-soft px-4 py-1.5 text-center text-xs font-semibold text-draft">
          미리보기: 실제 AI가 아닌 예시 답이에요
        </p>
      </header>

      {/* 메시지 목록 */}
      <div
        ref={list}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
        }}
        className="min-h-0 flex-1 overflow-y-auto"
      >
        <ol aria-label="대화" className="mx-auto flex max-w-3xl flex-col gap-4 px-3 py-5 sm:px-6">
          <li className="flex items-end gap-2">
            <BotMark />
            <div className="max-w-[85%]">
              <p className="rounded-2xl rounded-bl-md border border-line bg-surface px-4 py-2.5 leading-relaxed shadow-sm">
                고민을 적어 주면 철학자들이 어디서 생각이 갈리는지 보여 줄게요. 답은 검수한 카드에 근거해 &lsquo;~라고
                봤어요&rsquo;처럼 전하고, 근거 카드를 함께 붙여요.
              </p>
            </div>
          </li>

          {msgs.length === 0 && scenarios.length > 0 && (
            <li>
              <p className="mb-2 pl-10 text-xs text-muted">이렇게 물어볼 수 있어요</p>
              <ul aria-label="빠른 질문" className="flex flex-wrap gap-2 pl-10">
                {scenarios.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => void send(s.chip)}
                      disabled={busy}
                      className="min-h-11 rounded-full border border-line bg-surface px-4 text-sm hover:border-accent hover:text-accent"
                    >
                      {s.chip}
                    </button>
                  </li>
                ))}
              </ul>
            </li>
          )}

          {msgs.map((m) => {
            const shown = stream?.id === m.id ? stream.shown : Infinity;
            const cut = (t: string) => (shown === Infinity ? t : t.slice(0, shown));
            const done = shown === Infinity;
            if (m.role === "me")
              return (
                <li key={m.id} className="flex justify-end">
                  <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-line px-4 py-2.5 leading-relaxed">
                    <span className="sr-only">나: </span>
                    {m.text}
                  </p>
                </li>
              );
            if (m.role === "note")
              return (
                <li key={m.id} className="flex items-end gap-2">
                  <BotMark />
                  <div className="max-w-[85%] rounded-2xl rounded-bl-md border border-line bg-surface px-4 py-2.5 leading-relaxed shadow-sm">
                    <p>{cut(m.text)}</p>
                    {done && m.link && (
                      <Link href={m.link.href} className="mt-1 inline-flex min-h-6 items-center text-sm font-semibold text-accent underline underline-offset-4">
                        질문: {m.link.title}
                      </Link>
                    )}
                  </div>
                </li>
              );
            if (m.role === "crisis")
              return (
                <li key={m.id} className="flex items-end gap-2">
                  <BotMark />
                  <div role="note" aria-label="위기 상담 안내" className="max-w-[85%] rounded-2xl rounded-bl-md border border-draft bg-draft-soft px-4 py-3 leading-relaxed">
                    <p className="font-semibold">지금 많이 힘들다면, 혼자 견디지 마세요.</p>
                    <p className="mt-1">
                      {CRISIS_LINES.map((l, i) => (
                        <span key={l.number}>
                          {i > 0 && " · "}
                          {l.name}{" "}
                          <a href={`tel:${l.number}`} className="inline-flex min-h-6 items-center font-semibold underline underline-offset-4">
                            {l.number}
                          </a>
                        </span>
                      ))}{" "}
                      (24시간)
                    </p>
                    <p className="mt-1 text-sm text-muted">이 고민에는 철학자의 답 대신 이 안내를 먼저 드려요. 철학자들의 생각은 상담이나 치료를 대신하지 않아요.</p>
                  </div>
                </li>
              );
            const a = m.answer;
            return (
              <li key={m.id} className="flex items-start gap-2">
                <span data-school={a.school} className="mt-5 shrink-0 rounded-full ring-2 ring-sc">
                  <Avatar id={a.philosopher} name={a.name} size={32} />
                </span>
                <div className="min-w-0 max-w-[85%]">
                  <p className="pl-1 text-xs font-semibold text-muted">{a.name}</p>
                  <p className="mt-0.5 rounded-2xl rounded-tl-md border border-line bg-surface px-4 py-2.5 leading-relaxed shadow-sm">{cut(a.text)}</p>
                  {/* 근거 카드 칩: 접지 않고 늘 보인다(설명 가능성). 흘러나오는 동안은 자리만 비워 둔다 */}
                  {done && (
                    <ul aria-label={`${a.name}의 근거 카드`} className="mt-1.5 flex flex-wrap gap-1.5 pl-1">
                      {a.evidence.map((e) => (
                        <li key={e.cardId} className="flex flex-wrap items-center gap-1.5 rounded-xl border border-line bg-bg px-2.5 py-1 text-xs">
                          <QuoteTypeLabel type={e.quoteType} short />
                          <span className="text-muted">
                            {e.source.book}, {e.source.location}
                          </span>
                          <Link href={e.href} className="inline-flex min-h-6 items-center font-semibold text-accent underline underline-offset-4">
                            카드 보기
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            );
          })}

          {typing && (
            <li className="flex items-end gap-2">
              {typing === "note" ? (
                <BotMark />
              ) : (
                <span data-school={typing.school} className="shrink-0 rounded-full ring-2 ring-sc">
                  <Avatar id={typing.id} name={typing.name} size={32} />
                </span>
              )}
              <p className="rounded-2xl rounded-bl-md border border-line bg-surface px-4 py-3 shadow-sm">
                <span className="sr-only">{typing === "note" ? "답을 준비하는 중" : `${typing.name}의 답을 쓰는 중`}</span>
                <span aria-hidden className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="size-1.5 animate-bounce rounded-full bg-muted motion-reduce:animate-none" style={{ animationDelay: `${i * 150}ms` }} />
                  ))}
                </span>
              </p>
            </li>
          )}
        </ol>
      </div>

      {/* 새 메시지 알림(스크린리더): 다 흘러나온 뒤 한 번에 */}
      <p aria-live="polite" className="sr-only">
        {live}
      </p>

      {/* 아래 고정 입력창 */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(draft);
        }}
        className="shrink-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto flex max-w-3xl items-end gap-2 px-3 pt-2 sm:px-6">
          <label htmlFor={ids.input} className="sr-only">
            고민 적기
          </label>
          <textarea
            ref={input}
            id={ids.input}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKey}
            maxLength={CHAT_MAX}
            rows={1}
            aria-describedby={ids.count}
            placeholder={chosen ? `${chosen.name}에게 묻고 싶은 고민` : "고민을 적어 주세요"}
            className="max-h-40 min-h-11 flex-1 resize-none rounded-2xl border border-line bg-bg px-4 py-2.5 leading-relaxed text-ink focus:border-accent"
          />
          <button type="submit" disabled={busy || !draft.trim()} aria-label="보내기" className="btn-primary min-h-11 shrink-0 !w-auto rounded-full px-4">
            <span aria-hidden>↑</span>
          </button>
        </div>
        <p className="mx-auto flex max-w-3xl justify-between gap-3 px-4 pb-2 pt-1 text-xs text-muted sm:px-7">
          <span>
            이 기기에만 저장돼요 · 힘들 때{" "}
            <a href="tel:109" className="underline underline-offset-2">
              109
            </a>
          </span>
          <span id={ids.count} className="tabular-nums">
            {draft.length} / {CHAT_MAX}자
          </span>
        </p>
      </form>
    </div>
  );
}

/** 사이트 쪽 안내 말풍선의 표시: 갈림길 마크. */
function BotMark() {
  return (
    <svg aria-hidden width="32" height="32" viewBox="0 0 32 32" className="shrink-0">
      <rect width="32" height="32" rx="16" className="fill-accent" />
      <path d="M16 25v-8M16 17 10 8M16 17l6-9" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
