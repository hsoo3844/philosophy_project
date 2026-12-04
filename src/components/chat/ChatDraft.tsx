"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { QuoteTypeLabel } from "@/components/explain/QuoteTypeLabel";
import { CHAT_MAX, CRISIS_LINES, type ChatExample } from "@/lib/chat/types";

type Props = {
  philosophers: { id: string; name: string }[];
  examples: ChatExample[];
};

/**
 * '내 고민을 철학자들에게 물어보기' 화면 틀(초안, 미리보기 빌드에만).
 * 고민 입력(글자 수) · 철학자 고르기(전체 또는 한 명, 결과에서 #me=<id>로 오면 그 사람) · 예시 대화(실제 공개 카드 근거) ·
 * 위기 안내(고정) · 개인정보 안내. 보내기는 AI 연결 결정 전이라 꺼 두고 '준비 중'으로 안내한다.
 */
export function ChatDraft({ philosophers, examples }: Props) {
  const [message, setMessage] = useState("");
  const [who, setWho] = useState("all");
  const ids = { message: useId(), who: useId(), count: useId(), note: useId() };

  // 결과 화면에서 #me=<철학자>로 들어오면 그 철학자를 먼저 고른다(해시라 서버로 안 감)
  useEffect(() => {
    const me = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("me");
    if (me && philosophers.some((p) => p.id === me)) queueMicrotask(() => setWho(me));
  }, [philosophers]);

  return (
    <div className="mx-auto max-w-xl">
      <p>
        <span className="rounded-full bg-draft-soft px-2 py-0.5 text-xs font-semibold text-draft">준비 중 · 초안 화면</span>
      </p>
      <h1 className="mt-2 text-2xl font-bold leading-snug">내 고민을 철학자들에게 물어보기</h1>
      <p className="mt-2 leading-relaxed text-muted">
        고민을 적어 주면 철학자들의 생각과 근거 카드로 답해요. 답은 철학자의 말을 지어내지 않고, 검수한 카드에 근거해
        &lsquo;~라고 그는 봤어요&rsquo;처럼 전해요.
      </p>

      <form className="mt-6 space-y-5" onSubmit={(e) => e.preventDefault()}>
        <div>
          <label htmlFor={ids.message} className="text-sm font-semibold">
            요즘 고민
          </label>
          <textarea
            id={ids.message}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={CHAT_MAX}
            rows={5}
            aria-describedby={`${ids.count} ${ids.note}`}
            placeholder="예: 회사를 그만두고 싶은데 버텨야 할지 모르겠어요"
            className="mt-1.5 w-full resize-y rounded-lg border border-line bg-surface px-3 py-2 leading-relaxed text-ink focus:border-accent"
          />
          <p id={ids.count} className="mt-1 text-right text-xs tabular-nums text-muted">
            {message.length} / {CHAT_MAX}자
          </p>
        </div>

        <div>
          <label htmlFor={ids.who} className="text-sm font-semibold">
            누구에게 물을까요? <span className="font-normal text-muted">(선택)</span>
          </label>
          <select
            id={ids.who}
            value={who}
            onChange={(e) => setWho(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-ink focus:border-accent"
          >
            <option value="all">전체 — 생각이 갈리는 철학자들</option>
            {philosophers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <button type="submit" disabled className="btn-primary">
            물어보기
          </button>
          <p id={ids.note} className="mt-2 text-sm text-muted">
            아직 준비 중이라 보낼 수 없어요. 어떻게 답할지는 아래 예시를 봐 주세요.
          </p>
        </div>
      </form>

      <p className="mt-4 text-xs leading-relaxed text-muted">
        대화는 이 기기에만 저장돼요(준비 중이라 지금은 저장하지 않아요). 이름·연락처는 적지 말아 주세요.
      </p>

      {/* 위기 안내: 고정 문구, 늘 보인다 */}
      <aside aria-label="위기 상담 안내" className="mt-6 rounded-xl border border-draft bg-draft-soft p-4 text-sm leading-relaxed">
        <p className="font-semibold text-ink">지금 많이 힘들다면, 혼자 견디지 마세요.</p>
        <p className="mt-1 text-ink">
          {CRISIS_LINES.map((l, i) => (
            <span key={l.number}>
              {i > 0 && " · "}
              {l.name}{" "}
              <a href={`tel:${l.number}`} className="font-semibold underline underline-offset-4">
                {l.number}
              </a>
            </span>
          ))}{" "}
          (24시간)
        </p>
        <p className="mt-1 text-xs text-muted">철학자들의 생각은 상담이나 치료를 대신하지 않아요.</p>
      </aside>

      <section aria-labelledby="chat-examples" className="mt-10">
        <h2 id="chat-examples" className="text-lg font-bold">
          이렇게 답해요 <span className="text-sm font-normal text-muted">· 예시</span>
        </h2>
        <ol className="mt-3 space-y-6">
          {examples.map((ex) => (
            <li key={ex.question} className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
              <p className="text-xs font-semibold text-muted">예시 고민</p>
              <p className="mt-1 rounded-xl bg-bg px-3 py-2 leading-relaxed">{ex.question}</p>
              <ul className="mt-3 space-y-3">
                {ex.answers.map((a) => (
                  <li key={a.philosopher}>
                    <p className="text-sm font-semibold">{a.name}</p>
                    <p className="mt-0.5 leading-relaxed">{a.text}</p>
                    <ul aria-label={`${a.name}의 근거 카드`} className="mt-1.5 flex flex-wrap gap-2">
                      {a.evidence.map((e) => (
                        <li key={e.cardId} className="flex flex-wrap items-center gap-1.5 text-xs">
                          <QuoteTypeLabel type={e.quoteType} short />
                          <span className="text-muted">
                            {e.source.book}, {e.source.location}
                          </span>
                          <Link href={e.href} className="inline-flex min-h-6 items-center font-semibold text-accent underline underline-offset-4">
                            근거 카드 보기
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
