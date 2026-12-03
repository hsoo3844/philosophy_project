"use client";

import { useEffect, useState } from "react";
import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { WhyButton } from "@/components/explain/WhyButton";
import { track } from "@/lib/analytics/events";
import type { EmpathyCounts, EmpathyKind } from "@/lib/empathy/handler";

/** 버튼 문구. 바꿀 때는 여기만 고친다. */
export const EMPATHY_LABELS: Record<EmpathyKind, string> = { near: "나랑 비슷해", far: "나랑 달라" };

/** 공감 기능을 켤지. Cloudflare에 D1을 연결한 배포에서만 NEXT_PUBLIC_EMPATHY=1로 빌드한다. */
export const empathyEnabled = process.env.NEXT_PUBLIC_EMPATHY === "1";

const storageKey = (card: string) => `empathy:v1:${card}`;

function readMine(card: string): EmpathyKind | null {
  try {
    const v = localStorage.getItem(storageKey(card));
    return v === "near" || v === "far" ? v : null;
  } catch {
    return null;
  }
}

/** 카드 상세 맨 아래 공감 버튼. 브라우저당 카드 하나에 한 번만 누를 수 있다. */
export function EmpathyButtons({ card }: { card: string }) {
  const [counts, setCounts] = useState<EmpathyCounts | null>(null);
  const [mine, setMine] = useState<EmpathyKind | null>(null);
  const [error, setError] = useState<null | "retry" | "limited">(null);

  useEffect(() => {
    let alive = true;
    // localStorage는 브라우저에만 있어 마운트 뒤에 읽는다.
    queueMicrotask(() => alive && setMine(readMine(card)));
    fetch(`/api/empathy?card=${encodeURIComponent(card)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((c: EmpathyCounts | null) => alive && setCounts(c))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [card]);

  async function press(kind: EmpathyKind) {
    if (mine) return;
    setMine(kind);
    setError(null);
    try {
      const r = await fetch("/api/empathy", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ card, kind }),
      });
      if (r.status === 429) {
        setMine(null);
        setError("limited");
        return;
      }
      if (!r.ok) throw new Error(String(r.status));
      setCounts(await r.json());
      localStorage.setItem(storageKey(card), kind);
      track("empathy", { card, kind });
    } catch {
      setMine(null);
      setError("retry");
    }
  }

  const panelId = `${card}-empathy`;
  // 0이면 숫자를 숨기고 문구만(디자인 리뷰 12/3: '0 · 0'은 빈 서비스처럼 보임). 누른 뒤에는 둘 다 보인다.
  const showCount = (kind: EmpathyKind) => counts !== null && (mine !== null || counts[kind] > 0);
  const anyCount = showCount("near") || showCount("far");
  return (
    <div className="mt-5">
      <div className="flex gap-2" role="group" aria-label="이 생각, 나와 비교하면">
        {(Object.keys(EMPATHY_LABELS) as EmpathyKind[]).map((kind) => (
          <button
            key={kind}
            type="button"
            aria-pressed={mine === kind}
            disabled={mine !== null && mine !== kind}
            onClick={() => press(kind)}
            className="flex-1 rounded-lg border border-line px-3 py-2 text-sm aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent disabled:opacity-50"
          >
            {EMPATHY_LABELS[kind]}
            {showCount(kind) && <span className="ml-1.5 tabular-nums text-muted">{counts![kind]}</span>}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-draft">
          {error === "limited"
            ? "오늘 이 인터넷 연결에서 이 카드에 누른 횟수가 많아 더 셀 수 없어요. 내일 다시 눌러 주세요."
            : "저장하지 못했어요. 잠시 뒤 다시 눌러 주세요."}
        </p>
      )}
      <div className="mt-2" hidden={!anyCount}>
        <WhyButton panelId={panelId} kind="empathy" card={card}>
          이 숫자는?
        </WhyButton>
        <ExplainPanel id={panelId}>
          이 카드를 읽은 사람들이 &lsquo;{EMPATHY_LABELS.near}&rsquo; 또는 &lsquo;{EMPATHY_LABELS.far}&rsquo;를 누른
          횟수입니다. 한 브라우저에서 카드 하나에 한 번만 셉니다. 한 인터넷 연결에서는 같은 카드를 하루 50번까지만 셉니다.
          누가 눌렀는지는 저장하지 않고, 카드 순서를 정하는 데도 쓰지 않습니다.
        </ExplainPanel>
      </div>
    </div>
  );
}
