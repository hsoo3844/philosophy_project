"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { langName } from "@/components/card/CardDetail";
import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { WhyButton } from "@/components/explain/WhyButton";
import { QuestionModal } from "@/components/question/QuestionModal";
import { dailyIndex, kstDateKey } from "@/lib/content/daily";
import type { DailyItem } from "@/lib/content/daily-payload";

// 날짜는 브라우저에서만 안다(정적 사이트). 서버 HTML은 자리 표시(null) → 하이드레이션 뒤 오늘 날짜로.
// 1분마다 다시 읽어 자정을 넘기면 바뀐다(값이 같으면 다시 그리지 않음).
function subscribeDay(onChange: () => void) {
  const t = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(t);
}
const todayKey = () => kstDateKey(new Date());
const noDate = () => null;

let listPromise: Promise<DailyItem[]> | null = null;
function loadList() {
  listPromise ??= fetch("/data/daily.json")
    .then((r) => (r.ok ? (r.json() as Promise<DailyItem[]>) : Promise.reject(new Error(String(r.status)))))
    .catch((e) => {
      listPromise = null;
      throw e;
    });
  return listPromise;
}

const COPYRIGHT_NOTE: Record<DailyItem["copyright"], string> = {
  expired: "저작권이 끝난 원전이라 번역본을 옮기지 않고 원어에서 직접 옮겼어요.",
  protected: "저작권이 있는 저작물이라 한 문장만 인용했어요.",
  check: "저작권 보호 기간을 확인하고 있어요.",
};

/**
 * 홈 '오늘의 한 문장'(사용자 결정 2026-12-03). 공개 카드의 원문 발췌 하나를 한국 날짜로 골라 모두에게 같게 보인다.
 * 높이를 고정해 자리 표시 → 문장으로 바뀔 때 아래 카드가 밀리지 않게 한다.
 */
export function DailySentence() {
  const key = useSyncExternalStore(subscribeDay, todayKey, noDate);
  const [list, setList] = useState<DailyItem[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    loadList().then(
      (l) => alive && setList(l),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, []);

  const item = key && list ? (list[dailyIndex(list.length, key)] ?? null) : null;
  // 받기에 실패하면 자리를 비워 두지 않고 접는다(홈의 다른 내용은 그대로).
  if (failed && !item) return null;

  return (
    <section aria-labelledby="daily-title" className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id="daily-title" className="text-xs font-semibold text-accent">
          오늘의 한 문장
        </h2>
        <WhyButton panelId="daily-why" kind="daily">
          왜 이 문장?
        </WhyButton>
      </div>
      <ExplainPanel id="daily-why">
        한국 시간 오늘 날짜로 공개된 카드 {list?.length ?? ""}장 가운데 하나를 골랐어요. 오늘은 누구에게나 같은 문장이고,
        내일 바뀌어요. 인기순이나 공감 수로 고르지 않아요.
      </ExplainPanel>

      {/* 높이 고정: 59장 중 가장 긴 문장 높이(320~375px에서 200px, 640px 이상 137px를 재서 정함). 자리 표시와 같은 칸을 써서 아래가 밀리지 않는다. 카드가 늘면 다시 잴 것. */}
      <div className="mt-3 min-h-[12.5rem] sm:min-h-[8.75rem]" aria-busy={!item}>
        {item ? (
          <figure>
            <blockquote className="text-base font-semibold leading-relaxed [text-wrap:pretty] sm:text-lg">
              &ldquo;{item.excerpt.ko}&rdquo;
            </blockquote>
            <figcaption className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
              {/* 인용 수준: 발췌는 원문을 그대로 옮긴 것(카드의 굵은 한 줄 라벨과 다름) */}
              <span className="whitespace-nowrap rounded-full border border-line px-2 py-0.5 text-xs">원문 그대로 옮김</span>
              <span>
                {item.philosopher} · {item.source.book}, {item.source.location}
              </span>
            </figcaption>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4">
              <WhyButton panelId="daily-original" kind="daily" card={item.id}>
                원어로 보기 · 놓친 것
              </WhyButton>
              <QuestionModal
                questionId={item.question}
                href={`/q/${item.question}/`}
                title={item.questionTitle}
                triggerClassName="inline-flex min-h-11 items-center text-sm font-semibold text-accent underline-offset-4 hover:underline"
                trigger={
                  <>
                    이 질문 보기<span className="sr-only">: {item.questionTitle}</span>
                    <span aria-hidden>&nbsp;→</span>
                  </>
                }
              />
            </div>
            <ExplainPanel id="daily-original">
              <p lang={item.excerpt.lang} className="text-base">
                {item.excerpt.original}
              </p>
              <p className="mt-1 text-xs text-muted">
                {langName(item.excerpt.lang)} 원문. {COPYRIGHT_NOTE[item.copyright]}
              </p>
              <p className="mt-2 text-xs font-semibold text-muted">이 요약이 놓친 것</p>
              <p className="mt-0.5">{item.limits}</p>
            </ExplainPanel>
          </figure>
        ) : (
          <div role="status" aria-label="오늘의 문장을 불러오는 중" className="space-y-2">
            <div className="h-6 w-11/12 animate-pulse rounded bg-accent-soft motion-reduce:animate-none" />
            <div className="h-6 w-3/4 animate-pulse rounded bg-accent-soft motion-reduce:animate-none" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-line motion-reduce:animate-none" />
          </div>
        )}
      </div>
    </section>
  );
}
