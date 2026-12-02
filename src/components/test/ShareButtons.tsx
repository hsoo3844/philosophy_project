"use client";

import Link from "next/link";
import { useState } from "react";
import { track } from "@/lib/analytics/events";
import { josa } from "@/lib/ko/josa";

type Props = {
  /** 이 결과를 다시 열 수 있는 링크(짧은 형식). */
  resultUrl: string;
  personName: string;
  nickname: string | null;
  school: string;
};

type Kind = "result" | "test";

/**
 * 공유 버튼 둘(사용자 요청 2026-12-02): 내 결과를 보여주는 '결과 공유'와, 친구가 직접 해 보는 '테스트 공유'.
 * 붙여 넣었을 때 무슨 링크인지 알 수 있게 한 줄 소개를 앞에 붙인다.
 * 휴대폰(손가락 입력)에서는 공유 창을 띄우고, 그 밖에는 클립보드에 복사한다.
 */
export function ShareButtons({ resultUrl, personName, nickname, school }: Props) {
  const [done, setDone] = useState<Kind | null>(null);

  function message(kind: Kind) {
    if (kind === "result") {
      const who = nickname ? `${nickname}님과` : "나와";
      return { text: `${who} 가장 닮은 철학자는 ${josa(personName, "이래")}요. 결과 보기 →`, url: resultUrl };
    }
    return { text: "나와 닮은 철학자는 누구일까? 25문항 사유 성향 테스트 →", url: `${window.location.origin}/test/` };
  }

  async function share(kind: Kind) {
    const { text, url } = message(kind);
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch && navigator.share) {
      try {
        await navigator.share({ text, url });
        track("share", { method: "web_share", target: kind, school });
        return;
      } catch {
        // 공유 창을 닫았거나 막힌 경우 복사로 넘어간다.
      }
    }
    await navigator.clipboard.writeText(`${text} ${url}`);
    track("share", { method: "link_copy", target: kind, school });
    setDone(kind);
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => share("result")}
          className="rounded-lg bg-accent px-4 py-3 text-sm font-semibold text-surface"
        >
          {done === "result" ? "복사했어요" : "결과 공유"}
        </button>
        <button
          type="button"
          onClick={() => share("test")}
          className="rounded-lg border border-accent px-4 py-3 text-sm font-semibold text-accent"
        >
          {done === "test" ? "복사했어요" : "테스트 공유"}
        </button>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted">
        결과 공유는 내 결과를, 테스트 공유는 친구가 직접 해 볼 수 있는 링크를 보내요.
      </p>
      <p className="mt-4">
        <Link href="/test/" className="text-sm text-muted underline underline-offset-4 hover:text-ink">
          테스트 다시 하기
        </Link>
      </p>
      <p role="status" className="sr-only">
        {done === "result" ? "결과 링크를 복사했어요" : done === "test" ? "테스트 링크를 복사했어요" : ""}
      </p>
    </div>
  );
}
