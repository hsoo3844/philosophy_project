"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { preload } from "react-dom";
import { langName } from "@/components/card/CardDetail";
import { useExplain } from "@/components/explain/ExplainContext";
import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { WhyButton } from "@/components/explain/WhyButton";
import { QuestionModal } from "@/components/question/QuestionModal";
import { dailyIndex, kstDateKey } from "@/lib/content/daily";
import type { BuiltDaily, DailyItem } from "@/lib/content/daily-payload";

// 오늘 날짜는 브라우저에서만 안다(정적 사이트). 서버 HTML과 하이드레이션은 빌드한 날(KST)의 문장(built) →
// 방문 날짜가 다르면 하이드레이션 뒤 그날 문장으로 바꾼다(예약 배포가 늦거나 실패해도).
// 1분마다 다시 읽어 자정을 넘기면 바뀐다(값이 같으면 다시 그리지 않음).
function subscribeDay(onChange: () => void) {
  const t = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(t);
}
const todayKey = () => kstDateKey(new Date());

const DAILY_URL = "/data/daily.json";
let listPromise: Promise<DailyItem[]> | null = null;
export function loadList() {
  listPromise ??= fetch(DAILY_URL)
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
 * 이 문장이 홈의 LCP(첫 화면 가장 큰 글)라 빌드한 날의 문장을 HTML에 미리 그린다(성능, 2026-12-04).
 * 문장 칸의 최소 높이를 맞춰 날짜가 달라 바꿀 때도 아래 카드가 밀리지 않게 한다. 모바일은 접힌 형태(문장 2줄 + 라벨·출처 + 더 보기).
 */
export function DailySentence({ built }: { built: BuiltDaily }) {
  // 날짜가 다르거나 자정을 넘기면 쓸 목록: <head> preload로 JS와 함께 받아 두어 바로 바꾼다(fetch와 같은 모드: crossOrigin anonymous).
  // 문장은 이미 HTML에 있으니 낮은 우선순위(첫 그림을 늦추지 않게).
  preload(DAILY_URL, { as: "fetch", crossOrigin: "anonymous", fetchPriority: "low" });
  const key = useSyncExternalStore(subscribeDay, todayKey, () => built.day);
  const figure = useRef<HTMLElement>(null);
  const [list, setList] = useState<DailyItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [more, setMore] = useState(false);
  const { openId, close } = useExplain();

  useEffect(() => {
    let alive = true;
    const show = (l: DailyItem[]) => {
      if (!alive) return;
      // 바뀌기 직전의 문장에서 연 '이 질문' 팝업이 있으면, 내용이 갈리지 않게 닫힌 뒤에 바꾼다.
      const dialog = figure.current?.querySelector("dialog[open]");
      if (dialog) dialog.addEventListener("close", () => show(l), { once: true });
      else {
        setList(l);
        setFailed(false);
      }
    };
    loadList().then(show, () => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [key]); // 날짜가 바뀌었는데 앞서 받기에 실패했으면 다시 받는다

  // 빌드한 날이면 HTML의 문장 그대로. 다른 날이면 목록에서 고르고, 받는 동안만 HTML의 문장을 둔다.
  const fromList = key !== built.day && list !== null;
  const item = fromList ? (list[dailyIndex(list.length, key)] ?? null) : key !== built.day && failed ? null : built.item;
  // 다른 날인데 받기에 실패하면 옛 문장을 '오늘의 한 문장'으로 두지 않고 접는다(홈의 다른 내용은 그대로).
  if (!item) return null;

  // 모바일(640px 미만)은 접힌 형태가 기본(메인 담당 결정 2026-12-03: 카드가 홈의 중심, 첫 화면에 카드가 보이게).
  // 접힘 = 문장 2줄 + 인용 수준 라벨·'철학자 · 책'(설명 가능성 원칙: 라벨과 출처는 접어도 보인다, 디자인 리뷰 12/3).
  // 640px 이상은 늘 펼친 형태라 이 값과 상관없다.
  const folded = !more;
  const onlyOpen = folded ? "hidden sm:flex" : "flex";
  const toggleMore = () => {
    if (more && openId?.startsWith("daily")) close(); // 접을 때 열어 둔 설명도 닫는다
    setMore(!more);
  };

  // 높이: 어느 날 문장이든 같은 틀(문장 2줄 칸 + 출처 한 줄 + (640px 이상) 링크 줄)이라 바뀔 때 아래가 밀리지 않는다.
  // 문장 칸은 2줄 높이가 최소(한 줄짜리 문장인 날만 한 줄이 빈다), 접힌 출처는 한 줄로 자른다.
  return (
    <section aria-labelledby="daily-title" data-day={fromList || key === built.day ? key : built.day} className="rounded-2xl border border-line bg-surface px-4 py-2 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-x-3">
        <h2 id="daily-title" className="text-xs font-semibold text-muted">
          오늘의 한 문장
        </h2>
        <button
          type="button"
          onClick={toggleMore}
          aria-expanded={more}
          aria-controls="daily-body"
          className="btn-quiet -my-2.5 sm:hidden"
        >
          <span className="btn-quiet-face">
            {more ? "접기" : "더 보기"}
            <span className="sr-only">: 오늘의 한 문장 원어·이 질문</span>
            <span aria-hidden className="btn-quiet-mark text-[0.625rem]">
              {more ? "▲" : "▼"}
            </span>
          </span>
        </button>
      </div>

      <figure ref={figure} id="daily-body" className="mt-1.5 sm:mt-3">
        {/* 문장 칸은 2줄 높이가 최소, 문장은 칸 아래쪽에 붙인다(한 줄짜리 날은 빈 줄이 제목 쪽에 생겨 출처와 떨어지지 않게) */}
        <blockquote className="flex min-h-[2.9rem] flex-col justify-end text-base font-semibold leading-[1.45] [text-wrap:pretty] sm:min-h-[3.25rem] sm:text-lg">
          {/* 따옴표까지 글자 노드 하나로: 문장이 바뀔 때 닫는 따옴표만 옆으로 옮겨 다니지 않게(레이아웃 흔들림) */}
          <span className={folded ? "line-clamp-2 sm:line-clamp-none" : undefined}>{`\u201C${item.excerpt.ko}\u201D`}</span>
        </blockquote>
        {/* key: 날짜가 달라 바뀔 때 출처 줄은 새로 그린다(같은 글자 노드가 줄바꿈 자리를 옮겨 다니면 레이아웃 흔들림이 크게 잡힘).
            문장 칸은 같은 노드를 둬 LCP가 다시 잡히지 않게 한다 */}
        <figcaption key={item.id} className="mt-1.5 flex min-h-[1.375rem] items-center gap-x-2 text-xs text-muted">
          {/* 이 문장은 카드의 원문 발췌(번역)라는 사실만 표시한다(외부 감사 2차: 번역하며 문장 모양을 바꾼 발췌도 있어 '그대로'·'직접 인용'이라 단정하지 않음).
              카드 굵은 한 줄의 인용 수준 라벨(직접 인용·의역·해석)과 같은 칩 모양 */}
          <span className="shrink-0 whitespace-nowrap rounded-full border border-line px-2 py-0.5 text-xs text-muted">
            원문 발췌<span className="sr-only">: 카드에 실린 원문 발췌를 우리말로 옮긴 것입니다</span>
          </span>
          <span className={folded ? "min-w-0 truncate sm:whitespace-normal" : "min-w-0"}>
            {/* 철학자 이름 앞 결 색 점 + 결 색 이름(정체성 표시, 2026-12-03 시각 보강) */}
            <span data-school={item.school || undefined} className="font-semibold text-sc">
              <span aria-hidden className="mr-1 inline-block size-1.5 rounded-full bg-sc align-middle" />
              {item.philosopher}
            </span>{" "}
            · {item.source.book}
            <span className={folded ? "hidden sm:inline" : undefined}>, {item.source.location}</span>
          </span>
        </figcaption>
        <div className={`${onlyOpen} mt-1 flex-wrap items-center justify-between gap-x-4`}>
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <WhyButton panelId="daily-original" kind="daily" card={item.id}>
              원어로 보기 · 놓친 것
            </WhyButton>
            <WhyButton panelId="daily-why" kind="daily">
              왜 이 문장?
            </WhyButton>
          </span>
          <QuestionModal
            questionId={item.question}
            href={`/q/${item.question}/`}
            title={item.questionTitle}
            restoreKey={`daily:${item.question}`}
            triggerClassName="btn-quiet"
            trigger={
              <span className="btn-quiet-face">
                이 질문 보기<span className="sr-only">: {item.questionTitle}</span>
                <span aria-hidden className="btn-quiet-mark">
                  ›
                </span>
              </span>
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
          <p className="mt-2 text-xs font-semibold text-muted">이 카드 요약이 놓친 것</p>
          <p className="mt-0.5">{item.limits}</p>
        </ExplainPanel>
        <ExplainPanel id="daily-why">
          한국 시간 오늘 날짜로 공개된 카드 {fromList ? list.length : built.count}장 가운데 하나를 골랐어요. 오늘은 누구에게나
          같은 문장이고, 내일 바뀌어요. 인기순이나 공감 수로 고르지 않아요.
        </ExplainPanel>
      </figure>
    </section>
  );
}
