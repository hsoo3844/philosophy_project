"use client";

import { useExplain, whyButtonId } from "@/components/explain/ExplainContext";
import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { WhyButton } from "@/components/explain/WhyButton";
import { josa } from "@/lib/ko/josa";
import type { School } from "@/lib/content/schema";
import type { ThinkingStyle } from "@/lib/scoring/style";

type Props = { style: ThinkingStyle; schools: School[]; me: string; percents: Record<string, number> };

/**
 * '생각 스타일'(재미 요소). 결과의 결론(가장 닮은 철학자) 바로 아래 근거로 둔다(외부 디자인 리뷰 2026-12-03:
 * 결과 정의는 '가장 닮은 철학자'(사용자 결정 12/2)인데 스타일이 맨 위 가장 큰 결론이었다).
 * 보이는 것: 별명 + 한 줄(어느 생각의 결이 두드러지는지) + "왜 이 스타일?". 나머지는 '이 스타일 자세히'에 접는다.
 * 바깥은 흰 면(surface)+선. 연파랑은 "왜?" 근거 상자 전용.
 */
export function StyleBlock({ style, schools, me, percents }: Props) {
  // '자세히'도 "왜?" 설명들과 한 번에 하나만 열린다(감사 2차 12/3). Esc로 닫으면 이 버튼으로 포커스가 돌아온다.
  const { openId, toggle } = useExplain();
  const open = openId === "style-detail";
  const byId = new Map(schools.map((s) => [s.id, s]));
  const main = byId.get(style.main)!;
  const extra = style.extra ? byId.get(style.extra)! : null;

  return (
    <section aria-labelledby="style-title" className="rounded-2xl border border-line bg-surface p-5">
      <p className="text-xs font-semibold text-muted">{me}의 생각 스타일</p>
      <h2 id="style-title" className="mt-1 text-xl font-semibold leading-snug">
        {main.persona}
      </h2>
      <p className="mt-1 text-sm">
        <strong className="font-semibold">{main.name}</strong> 쪽이 가장 두드러져요
        {extra && (
          <>
            {" "}
            · <strong className="font-semibold">{extra.name}</strong> 한 스푼
          </>
        )}
      </p>

      <div className="mt-1 flex flex-wrap items-center gap-x-5">
        <button
          type="button"
          id={whyButtonId("style-detail")}
          aria-expanded={open}
          aria-controls="style-detail"
          onClick={() => toggle("style-detail")}
          className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent"
        >
          이 스타일 자세히
          <span aria-hidden className="text-[0.7em]">
            {open ? "▲" : "▼"}
          </span>
        </button>
        <WhyButton panelId="why-style" kind="style">
          왜 이 스타일?
        </WhyButton>
      </div>
      <ExplainPanel id="why-style">
        <p>
          {`‘${main.name}’에서 평균적인 답은 ${style.baseline[main.id]}%인데, ${josa(me, "은")} ${percents[main.id]}%예요(+${style.gap[main.id]}%p).`}{" "}
          생각의 결 {schools.length}가지 가운데 평균보다 가장 많이 높아요.
          {extra && ` ‘${extra.name}’도 +${style.gap[extra.id]}%p로 두드러져 '한 스푼'으로 넣었어요.`} 아래 &lsquo;나와 닮은 철학자&rsquo; 막대도 같은
          순서예요.
        </p>
        {style.because.length > 0 && (
          <ul className="mt-2 space-y-1">
            {style.because.map((c) => (
              <li key={c.questionId}>
                &lsquo;{c.optionText}&rsquo; <span className="tabular-nums">+{c.points}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-muted">별명과 설명은 재미로 붙인 것이에요. 사람을 한 단어로 정할 수는 없어요.</p>
      </ExplainPanel>

      <div
        id="style-detail"
        role="region"
        aria-labelledby={whyButtonId("style-detail")}
        hidden={!open}
        className="mt-3 border-t border-line pt-4"
      >
        <h3 className="text-sm font-semibold">이렇게 생각하는 편이에요</h3>
        <ul className="mt-2 space-y-1.5 leading-relaxed">
          {main.thinking.map((t) => (
            <li key={t} className="flex gap-2">
              <span aria-hidden className="text-muted">
                ✓
              </span>
              {t}
            </li>
          ))}
          {extra && (
            <li className="flex gap-2 text-muted">
              <span aria-hidden>+</span>
              {extra.name} 한 스푼: {extra.thinking[0]}
            </li>
          )}
        </ul>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-line p-4">
            <p className="text-xs font-semibold text-muted">이럴 때 빛나요</p>
            <p className="mt-1 text-sm leading-relaxed">{main.strength}</p>
          </div>
          <div className="rounded-xl border border-line p-4">
            <p className="text-xs font-semibold text-draft">이럴 땐 조심</p>
            <p className="mt-1 text-sm leading-relaxed">{main.watchOut}</p>
          </div>
        </div>

        <p className="mt-4 text-xs font-semibold text-muted">뿌리: {main.roots}</p>
        <p className="mt-1 text-sm leading-relaxed">{main.about}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          생각하는 방식이 닮았다는 뜻이지, 그 학파에 속한다는 뜻은 아니에요.
        </p>
      </div>
    </section>
  );
}
