import { Avatar } from "@/components/avatar/Avatar";
import { QuoteTypeLabel } from "@/components/explain/QuoteTypeLabel";
import type { Card } from "@/lib/content/schema";

export type CardAxis = {
  name: string;
  people: { id: string; name: string }[];
  /** 갈래의 대표 카드(그 갈래 철학자 순서대로 첫 공개 카드). 공개 카드가 없으면 null. */
  lead: { hook: string; by: string; quote: Card["quoteType"] } | null;
};

export type CardFaceData = {
  topicName: string;
  /** 대주제 안에서 몇 번째 질문인지(1부터). */
  index: number;
  title: string;
  /** 갈래에 선 철학자 수, 그중 공개 카드가 있는 수. */
  total: number;
  open: number;
  axes: CardAxis[];
};

/**
 * 홈 질문 카드의 겉면. 서버에서 JSX를 만들어 넘기면 같은 내용이 HTML과 RSC 데이터에 두 번 실려,
 * 데이터만 넘기고 여기(브라우저 컴포넌트 트리)에서 그린다(홈 HTML 절약, 2026-12-03).
 * - 갈래(왼쪽·오른쪽 칸): 관점 이름 + 그 편 철학자(사용자 요청 2026-12-02)
 * - 철학자 한 줄(사용자 결정 2026-12-03): 갈래마다 대표 카드의 굵은 한 줄 + 인용 수준 라벨. 최대 2줄, 넘치면 말줄임
 */
export function QuestionCardFace({
  topicName,
  title,
  total,
  open,
  axes,
  me,
  schoolOf,
}: CardFaceData & {
  /** 철학자 id → 결 id. 초상에 결 색 고리(장식, 2026-12-03 시각 보강). */
  schoolOf?: Record<string, string>;
  /** 테스트를 마친 사람의 닮은 철학자(#me). 그 초상에 파란 테두리(어느 편에 섰는지 찾기 쉽게). */
  me?: string;
}) {
  // 갈래 3개 이상인 카드는 촘촘하게: 이 몇 장이 덱의 줄 높이(가장 긴 카드)를 정해 다른 카드 안에 빈칸이 생겼다(12/3).
  // 갈래 칸 글자·초상을 조금 줄이고, 철학자 한 줄은 1줄 말줄임(전문은 팝업). '최대 2줄' 규칙 안.
  const dense = axes.length >= 3;
  return (
    <>
      {/* 대주제 안 번호('질문 n')는 뺐다: 홈 순서가 고민 순(priority)이라 번호와 보이는 순서가 어긋난다(12/3). 위치는 아래 'n / N' */}
      <span className="blur-side-soft flex items-center justify-between border-b border-line bg-bg/60 px-5 py-2.5 text-xs font-semibold text-muted">
        <span>{topicName}</span>
      </span>
      <span className="flex flex-1 flex-col px-5 pb-5 pt-4">
        <span className="blur-side-soft text-xl font-bold leading-snug tracking-tight [text-wrap:pretty]">{title}</span>

        <span
          role="list"
          aria-label="갈래"
          className="blur-side mt-4 grid divide-x divide-line rounded-2xl border border-line"
          style={{ gridTemplateColumns: `repeat(${axes.length}, minmax(0, 1fr))` }}
        >
          {axes.map((axis) => (
            <span
              role="listitem"
              key={axis.name}
              className={`flex flex-col items-center text-center ${dense ? "px-1 py-2.5" : "px-2 py-3"}`}
            >
              <span className={`font-semibold [text-wrap:balance] ${dense ? "text-[0.8125rem] leading-tight" : "text-sm leading-snug"}`}>
                {axis.name}
              </span>
              <span className={`flex -space-x-2 ${dense ? "mt-1.5" : "mt-2"}`} aria-hidden>
                {axis.people.map((p) => (
                  <span
                    key={p.id}
                    data-school={schoolOf?.[p.id]}
                    className={`rounded-full ring-2 ${p.id === me ? "ring-accent" : "ring-surface"}`}
                  >
                    <Avatar id={p.id} name={p.name} size={dense ? 26 : 30} />
                  </span>
                ))}
              </span>
              <span className={`mt-1 leading-snug text-muted ${dense ? "text-[0.6875rem]" : "text-xs"}`}>
                {axis.people.map((p) => p.name).join(" · ")}
                {axis.people.some((p) => p.id === me) && <span className="sr-only"> (나와 닮은 철학자 포함)</span>}
              </span>
            </span>
          ))}
        </span>

        {/* 철학자 한 줄은 갈래 바로 아래. 카드가 덱의 가장 긴 카드 높이로 늘어나면 남는 높이는 이 줄과 하단 사이(하단 mt-auto)에 들어간다
            (12/7 다듬기: 예전엔 갈래와 이 줄 사이가 비어 카드 가운데에 구멍처럼 보였다) */}
        <span role="list" aria-label="철학자 한 줄" className="blur-side space-y-1.5 pt-3">
          {axes.map(
            (axis) =>
              axis.lead && (
                <span key={axis.name} role="listitem" className="flex items-start gap-2 text-sm leading-snug">
                  <span className="mt-px shrink-0">
                    <QuoteTypeLabel type={axis.lead.quote} short />
                  </span>
                  <span className={`min-w-0 ${dense ? "line-clamp-1" : "line-clamp-2"}`}>
                    <span className="text-muted">{axis.lead.by}</span> &ldquo;{axis.lead.hook}&rdquo;
                  </span>
                </span>
              ),
          )}
        </span>

        <span className="blur-side mt-auto flex items-center justify-between pt-4 text-xs text-muted">
          {/* 사용자용 문구(외부 감사 2026-12-03: '공개된 카드 n/m장'은 운영 용어) */}
          <span className="tabular-nums">
            {open < total ? `철학자 ${total}명 · ${total - open}명은 준비 중` : `철학자 ${total}명`}
          </span>
          <span className="font-semibold text-accent">눌러서 보기 →</span>
        </span>
      </span>
    </>
  );
}
