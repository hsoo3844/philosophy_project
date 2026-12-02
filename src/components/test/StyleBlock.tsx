"use client";

import { ExplainPanel } from "@/components/explain/ExplainPanel";
import { WhyButton } from "@/components/explain/WhyButton";
import { josaOnly } from "@/lib/ko/josa";
import type { School } from "@/lib/content/schema";
import type { ThinkingStyle } from "@/lib/scoring/style";

type Props = { style: ThinkingStyle; schools: School[]; me: string; percents: Record<string, number> };

/**
 * 결과 맨 위 '생각 스타일'(재미 요소). 별명 → 이렇게 생각하는 편 → 빛나는 때·조심할 때 → 이 계열은 어떤 사상인지.
 * 근거(어떤 답 때문에 두드러졌는지)는 "왜 이 스타일?" 하나에만 접어 둔다.
 */
export function StyleBlock({ style, schools, me, percents }: Props) {
  const byId = new Map(schools.map((s) => [s.id, s]));
  const main = byId.get(style.main)!;
  const extra = style.extra ? byId.get(style.extra)! : null;

  return (
    <section aria-labelledby="style-title" className="rounded-2xl bg-accent-soft p-6">
      <p className="text-sm text-muted">{me}의 생각 스타일</p>
      <h1 id="style-title" className="mt-1 text-3xl font-semibold leading-tight">
        {main.persona}
      </h1>
      <p className="mt-2 text-sm">
        <strong className="font-semibold text-accent">{main.name}</strong> 쪽이 가장 두드러져요
        {extra && (
          <>
            {" "}
            · <strong className="font-semibold">{extra.name}</strong> 한 스푼
          </>
        )}
      </p>

      <h2 className="mt-5 text-sm font-semibold">이렇게 생각하는 편이에요</h2>
      <ul className="mt-2 space-y-1.5 leading-relaxed">
        {main.thinking.map((t) => (
          <li key={t} className="flex gap-2">
            <span aria-hidden className="text-accent">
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

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-surface p-4">
          <p className="text-xs font-semibold text-accent">이럴 때 빛나요</p>
          <p className="mt-1 text-sm leading-relaxed">{main.strength}</p>
        </div>
        <div className="rounded-xl bg-surface p-4">
          <p className="text-xs font-semibold text-draft">이럴 땐 조심</p>
          <p className="mt-1 text-sm leading-relaxed">{main.watchOut}</p>
        </div>
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <p className="text-xs font-semibold text-muted">{main.name}{josaOnly(main.name, "은")} 어떤 사상?</p>
        <p className="mt-1 text-sm leading-relaxed">{main.about}</p>
      </div>

      <div className="mt-4">
        <WhyButton panelId="why-style" kind="style">
          왜 이 스타일?
        </WhyButton>
        <ExplainPanel id="why-style">
          <p>
            평균적인 답은 {main.name} {style.baseline[main.id]}%인데, {me}은 {percents[main.id]}%예요(+{style.gap[main.id]}%p).
            7개 계열 가운데 평균보다 가장 많이 높아요.
            {extra && ` ${extra.name}도 +${style.gap[extra.id]}%p로 두드러져 '한 스푼'으로 넣었어요.`}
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
      </div>
    </section>
  );
}
