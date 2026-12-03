"use client";

import { Avatar } from "@/components/avatar/Avatar";
import { setSessionValue } from "@/lib/home-view";
import { clearMe, setMeFilter, subjectParticle, useMe } from "@/lib/home-me";

export type MePerson = { id: string; name: string; count: number };

/**
 * 결과 화면의 '홈으로'(`/#me=<철학자>`)로 온 사람에게만 보이는 한 줄 띠(디자인 리뷰 12/3).
 * '{철학자}가 답한 질문 n개 →'를 누르면 아래 카드 넘기기가 그 철학자 카드만 보인다. ×로 닫으면 해시를 지우고 원래 홈.
 *
 * 첫 화면이 밀리지 않게(CLS 0): 띠는 서버 HTML에 사람마다 숨겨 두고, 바로 뒤 작은 스크립트가 그림을 그리기 전에
 * 해시를 읽어 data-me를 붙인다 → CSS가 그 사람 띠만 보인다. 하이드레이션 뒤에는 React가 같은 값을 맡는다.
 */
export function MeBand({ people }: { people: MePerson[] }) {
  const me = useMe();
  const valid = people.some((p) => p.id === me) ? me! : undefined;

  const open = () => {
    setSessionValue("home-view", "cards");
    try {
      sessionStorage.removeItem("home-card");
    } catch {
      // 무시
    }
    setMeFilter(true);
    document.getElementById("home-cards")?.scrollIntoView({ block: "start" });
  };

  return (
    // 띠가 숨어 있을 때 자리(간격)를 차지하지 않게 감싼 틀은 상자를 만들지 않는다(contents)
    <div id="me-band" data-me={valid} suppressHydrationWarning className="contents">
      <script
        dangerouslySetInnerHTML={{
          __html: `(function(){var m=/(?:^#|&)me=([a-z0-9-]+)/.exec(location.hash);if(m)document.getElementById("me-band").setAttribute("data-me",m[1])})()`,
        }}
      />
      <style>
        {people.map((p) => `#me-band[data-me="${p.id}"] [data-p="${p.id}"]{display:flex}`).join("")}
      </style>
      {people.map((p) => (
        <div
          key={p.id}
          data-p={p.id}
          className="mb-2 hidden items-center gap-1 rounded-2xl border border-line bg-surface pl-3"
        >
          <button
            type="button"
            onClick={open}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left text-sm font-semibold"
          >
            <Avatar id={p.id} name={p.name} size={24} />
            <span className="min-w-0 truncate">
              {p.name}
              {subjectParticle(p.name)} 답한 질문 <span className="tabular-nums">{p.count}</span>개
            </span>
            <span aria-hidden className="text-accent">
              →
            </span>
          </button>
          <button
            type="button"
            onClick={clearMe}
            aria-label="닫기: 닮은 철학자 띠"
            className="grid size-11 shrink-0 place-items-center rounded-2xl text-lg text-muted hover:text-ink"
          >
            <span aria-hidden>×</span>
          </button>
        </div>
      ))}
    </div>
  );
}
