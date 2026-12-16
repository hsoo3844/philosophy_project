"use client";

import { useMemo } from "react";
import { walkerState, type Swipe } from "@/lib/quick/flow";
import { walkerLook } from "@/lib/quick/look";
import type { QuickTest } from "@/lib/quick/schema";
import { RoadCharacter } from "./RoadCharacter";
import { oddsText } from "./QuickEnding";

type Props = {
  quick: QuickTest;
  schools: { id: string; persona: string }[];
  odds: Record<string, number>;
  /** 결말마다 닿는 길 하나(대표 캐릭터 썸네일용). */
  samples: Record<string, Swipe[]>;
  onOpen: (id: string) => void;
};

/**
 * 개발용 결말 바로가기 목록(사용자 12/8 "확인해봐야되니깐"): 일반(섞인·뚜렷한·짙은)·히든으로 나누고 제목·조건 요약·무작위 비율.
 * 누르면 그 결말에 실제로 닿는 길 하나로 결과 화면을 그대로 연다(주소 #ending=<id>). 공개 전에 SHOW_ENDING_SHORTCUTS로 숨긴다.
 */
export function EndingList({ quick, schools, odds, samples, onOpen }: Props) {
  // 결말마다 대표 캐릭터(그 결말에 닿는 길 끝 모습). 목록을 열 때 한 번 계산(62개, 수 ms)
  const walkers = useMemo(() => {
    const order = schools.map((s) => s.id);
    return Object.fromEntries(
      Object.entries(samples).map(([id, path]) => {
        const state = walkerState(quick, schools, path);
        return [id, { state, look: walkerLook(state, order) }];
      }),
    );
  }, [quick, schools, samples]);
  const name = (id: string) => schools.find((s) => s.id === id)?.persona ?? id;
  const cond = (id: string) => {
    const [tier, a, b] = id.split(/-(?=[a-z])/);
    if (tier === "mix") return `섞임 · ${name(a)} 조금`;
    if (tier === "deep") return `짙음 · ${name(a)} 쪽만`;
    if (tier === "lean") return `${name(a)} + ${name(b)}`;
    return quick.hidden.find((h) => h.id === id)?.note ?? "";
  };
  const groups: [string, string[]][] = [
    ["히든 결말", quick.hidden.map((h) => h.id)],
    [
      "짙은 삶(한쪽으로 쏠림)",
      quick.endings.filter((e) => e.id.startsWith("deep-")).map((e) => e.id),
    ],
    [
      "뚜렷한 삶(1위 + 2위 결)",
      quick.endings.filter((e) => e.id.startsWith("lean-")).map((e) => e.id),
    ],
    [
      "섞인 삶(흔함)",
      quick.endings.filter((e) => e.id.startsWith("mix-")).map((e) => e.id),
    ],
  ];
  const title = (id: string) =>
    quick.endings.find((e) => e.id === id)?.title ?? id;
  return (
    <div className="mt-3 space-y-4" id="ending-list">
      <p className="text-xs text-muted">
        결말 {quick.endings.length}개 · 비율은 모든 길(2^15)을 센 값 · 그림은 그
        결말에 닿는 길 하나의 끝 모습.
      </p>
      {groups.map(([label, ids]) => (
        <section key={label}>
          <h3 className="text-sm font-semibold">
            {label}{" "}
            <span className="font-normal text-muted">{ids.length}개</span>
          </h3>
          <ul className="mt-1 divide-y divide-line rounded-xl border border-line bg-surface">
            {ids.map((id) => (
              <li key={id}>
                <a
                  href={`#ending=${id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpen(id);
                  }}
                  className="flex items-center gap-2 px-3 py-2 hover:text-accent"
                >
                  {walkers[id] && (
                    <RoadCharacter
                      state={walkers[id].state}
                      look={walkers[id].look}
                      className="h-11 w-16 shrink-0 overflow-hidden"
                    />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{title(id)}</span>
                    <span className="block text-xs text-muted">{cond(id)}</span>
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-muted">
                    {oddsText(odds[id] ?? 0)}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
