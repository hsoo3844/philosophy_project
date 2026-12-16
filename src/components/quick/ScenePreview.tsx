"use client";

import { useEffect, useMemo, useState } from "react";
import { walk, walkerState, type Swipe } from "@/lib/quick/flow";
import { buildLook } from "@/lib/quick/look";
import { actionText, type QuickTest } from "@/lib/quick/schema";
import { RoadCharacter } from "./RoadCharacter";

/** 그 카드에 닿는 가장 짧은 길(답 순서). 없으면 null. */
export function pathTo(quick: QuickTest, cardId: string): Swipe[] | null {
  let layer: Swipe[][] = [[]];
  for (let depth = 0; depth < 20 && layer.length; depth++) {
    const nextLayer: Swipe[][] = [];
    for (const p of layer) {
      const { next } = walk(quick, p);
      if (!next) continue;
      if (next.card.id === cardId) return p;
      nextLayer.push([...p, "yes"], [...p, "no"]);
    }
    // 같은 카드에 닿는 길이 많아도 한 단계에 수천 개를 넘지 않게
    layer = nextLayer.slice(0, 4096);
  }
  return null;
}

/**
 * 개발용 장면 컷 미리보기(`/test/quick/?scene=q1-yes`, SHOW_ENDING_SHORTCUTS일 때만): 그 카드에 닿는 길로 상태를 만들고
 * 그 답의 장면 컷만 실제 화면과 같은 칸·크기로 되풀이한다. 장면 담당이 파일 하나를 고친 뒤 바로 보는 용도(docs/content/quick-scenes.md).
 */
export function ScenePreview({
  quick,
  schools,
  scene,
}: {
  quick: QuickTest;
  schools: { id: string; persona: string }[];
  scene: string;
}) {
  const cardId = scene.split("-")[0];
  const side = scene.split("-")[1] as Swipe;
  const prefix = useMemo(() => pathTo(quick, cardId), [quick, cardId]);
  const order = useMemo(() => schools.map((s) => s.id), [schools]);
  const [run, setRun] = useState(0);
  const [stepped, setStepped] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setStepped(true), 400);
    return () => window.clearTimeout(t);
  }, [run]);
  if (!prefix || (side !== "yes" && side !== "no"))
    return <p className="mt-6">장면을 찾지 못했어요: {scene}</p>;
  const after = [...prefix, side];
  const state = walkerState(quick, schools, after);
  const look = buildLook(state, order).look;
  const card = walk(quick, prefix).next!.card;
  return (
    <div data-scene-preview={scene}>
      <div className="relative -mx-4 h-[34rem] overflow-hidden border-y border-line bg-bg sm:mx-0 sm:rounded-2xl sm:border">
        <p className="absolute inset-x-4 top-[5rem] text-center text-[17px] leading-[1.35] font-medium text-ink [word-break:keep-all]">
          {card[side].story}
        </p>
        <RoadCharacter
          key={run}
          state={state}
          look={look}
          pose={state.marks.at(-1)?.pose}
          steps={stepped ? after.length : prefix.length}
          className="absolute bottom-0 left-1/2 h-[11.5rem] -translate-x-1/2"
        />
      </div>
      <p className="mt-3 text-sm">
        <b>
          {cardId} · {side === "yes" ? "오른쪽" : "왼쪽"} &lsquo;{actionText(card[side].action)}&rsquo;
        </b>{" "}
        {card.text} · 몸짓 <code>{card[side].pose}</code>
      </p>
      <button
        type="button"
        className="btn-secondary mt-3"
        onClick={() => {
          setStepped(false);
          setRun((n) => n + 1);
        }}
      >
        다시 보기
      </button>
    </div>
  );
}
