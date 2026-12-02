"use client";

import Link from "next/link";
import { useState } from "react";
import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { WhyButton } from "@/components/explain/WhyButton";
import { cleanNickname, NICKNAME_MAX } from "@/lib/scoring/answers";

type Props = {
  total: number;
  onStart: (nickname: string) => void;
};

/**
 * 테스트 시작 화면(사용자 결정 2026-12-02): 닉네임 + 동의 체크박스 하나.
 * 흐름을 늘리지 않도록 한 화면에 모으고, 왜 묻는지는 접힌 설명 하나로만 둔다.
 */
export function TestIntro({ total, onStart }: Props) {
  const [nickname, setNickname] = useState("");
  const [agreed, setAgreed] = useState(false);
  const clean = cleanNickname(nickname);
  const ready = clean !== null && agreed;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) onStart(clean);
      }}
    >
      <p className="text-sm text-muted">
        {total}문항 · 약 {Math.max(1, Math.round((total * 12) / 60))}분
      </p>
      <h2 className="mt-2 text-2xl font-semibold leading-snug">시작하기 전에</h2>
      <p className="mt-2 leading-relaxed text-muted">
        일상 질문에 가장 가까운 답을 고르면, 나와 가장 닮은 철학자가 누구인지와 그 이유를 보여드려요.
      </p>

      <label htmlFor="nickname" className="mt-8 block text-sm font-semibold">
        닉네임
      </label>
      <input
        id="nickname"
        value={nickname}
        onChange={(e) => setNickname(e.target.value)}
        maxLength={NICKNAME_MAX * 2}
        autoComplete="nickname"
        placeholder="결과 화면에 'OO님'으로 나와요"
        aria-describedby="nickname-help"
        className="mt-2 w-full rounded-lg border border-line bg-surface px-4 py-3 outline-none focus:border-accent"
      />
      <p id="nickname-help" className="mt-1 text-xs text-muted">
        {NICKNAME_MAX}자까지 · 실명이 아니어도 돼요
      </p>

      <label className="mt-6 flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-[var(--accent)]"
        />
        <span>
          <Link href="/privacy/" target="_blank" className="underline underline-offset-4">
            개인정보처리방침
          </Link>
          을 확인했고, 이용 통계와 공감 수 처리에 동의해요
        </span>
      </label>
      <div className="mt-2">
        <WhyButton panelId="intro-why" kind="consent">
          왜 묻나요?
        </WhyButton>
        <ExplainPanel id="intro-why">
          <ul className="list-disc space-y-1 pl-4">
            <li>닉네임과 고른 답은 서버로 보내지 않아요. 이 기기와 결과 링크 주소의 &lsquo;#&rsquo; 뒤에만 담겨요.</li>
            <li>결과 링크를 공유하면 받은 사람도 닉네임과 결과를 볼 수 있어요.</li>
            <li>어떤 화면이 많이 쓰이는지 보는 통계와, 카드별 공감 합계는 처리해요. 누가 했는지는 남기지 않아요.</li>
          </ul>
        </ExplainPanel>
      </div>

      <button
        type="submit"
        disabled={!ready}
        className="mt-8 w-full rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-surface disabled:cursor-not-allowed disabled:opacity-40"
      >
        시작하기
      </button>
    </form>
  );
}
