"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { WhyButton } from "@/components/explain/WhyButton";
import { cleanNickname, NICKNAME_MAX } from "@/lib/scoring/answers";
import { devToolsVisible } from "@/lib/scoring/random-result";
import { minutesFor } from "./minutes";

type Props = {
  total: number;
  onStart: (nickname: string) => void;
  /** '이전'으로 돌아왔을 때 이미 적은 닉네임. */
  initialNickname?: string;
  /** 개발용 랜덤 결과(?dev·미리보기 배포에서만 버튼이 보임). */
  onRandom?: () => void;
};

const noSubscribe = () => () => {};

/**
 * 테스트 시작 화면: 닉네임 + 안내 한 줄(2026-12-02 결정은 동의 체크였으나, 외부 감사 12/3 지적을 사용자가 받아들여
 * 필수 동의를 없앰: 테스트 답은 서버로 가지 않아 동의가 필요한 처리가 없고, 필수 아닌 처리에 동의를 강제하면 안 됨).
 * 흐름을 늘리지 않도록 한 화면에 모으고, 왜 묻는지는 접힌 설명 하나로만 둔다.
 */
export function TestIntro({ total, onStart, initialNickname = "", onRandom }: Props) {
  const [nickname, setNickname] = useState(initialNickname);
  // 정적 HTML·하이드레이션 때는 숨기고 브라우저에서 주소를 보고 정한다(맨 아래라 나타나도 위 내용이 밀리지 않음)
  const dev = useSyncExternalStore(noSubscribe, () => devToolsVisible(window.location.href), () => false);
  const clean = cleanNickname(nickname);
  const ready = clean !== null;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) onStart(clean);
      }}
    >
      {/* 시작 전 설명(지인 테스트 피드백 12/3 "시작 전에 설명이 필요: 공감·목적·인사이트"). 새 화면 없이 같은 화면에 3줄. */}
      <p className="text-sm text-muted">
        {total}문항 · 약 {minutesFor(total)}분 · 정답 없음
      </p>
      <h2 className="mt-2 text-[1.75rem] font-bold leading-snug tracking-tight sm:text-3xl">나와 닮은 철학자 찾기</h2>
      <p className="mt-2 leading-relaxed">
        정답 없는 고민 앞에서, 같은 고민을 먼저 해 본 철학자들의 시선을 빌려 봐요.
      </p>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        답마다 정해 둔 생각의 결 점수를 더해 철학자마다 매긴 성향과 견줘요. 끝나면 나와 가장 닮은 철학자와 그 이유(점수를 준 내
        답), 내 생각의 결, 그 사람이라면 오늘 해 볼 것을 보여 드려요.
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

      <p className="mt-6 text-sm leading-relaxed text-muted">
        답과 닉네임은 서버로 보내지 않고 결과 링크에만 담겨요. 링크를 공유하면 받는 사람도 닉네임을 볼 수 있어요.{" "}
        <Link href="/privacy/" target="_blank" className="underline underline-offset-4">
          개인정보처리방침
        </Link>
      </p>
      <div className="mt-2">
        <WhyButton panelId="intro-why" kind="consent">
          무엇이 어디에 남나요?
        </WhyButton>
        <ExplainPanel id="intro-why">
          <ul className="list-disc space-y-1 pl-4">
            <li>닉네임과 고른 답은 서버로 보내지 않아요. 이 기기와 결과 링크 주소의 &lsquo;#&rsquo; 뒤에만 담겨요.</li>
            <li>결과 링크를 공유하면 받은 사람도 닉네임과 결과를 볼 수 있어요.</li>
            <li>카드의 공감 버튼을 누르면 카드별 합계만 남아요. 누가 눌렀는지는 남기지 않아요.</li>
          </ul>
        </ExplainPanel>
      </div>

      <button
        type="submit"
        disabled={!ready}
        className="btn-primary mt-8 sm:w-full"
      >
        시작하기
      </button>
      {dev && onRandom && (
        <div className="mt-6 border-t border-dashed border-line pt-3">
          <button type="button" onClick={onRandom} className="btn-quiet">
            <span className="btn-quiet-face">
              랜덤 결과<span className="sr-only">(개발용, 기록 안 됨)</span>
              <span aria-hidden className="btn-quiet-mark">
                ›
              </span>
            </span>
          </button>
          <p className="text-xs text-muted">개발용 · 무작위 답으로 바로 결과를 봐요(기록 안 됨)</p>
        </div>
      )}
    </form>
  );
}
