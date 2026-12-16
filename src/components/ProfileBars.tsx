import type { School } from "@/lib/content/schema";

type Props = {
  /** 막대 이름에 결 id·이름만 쓴다(이지선다 결말은 둘만 가짐). */
  schools: Pick<School, "id" | "persona">[];
  /** 결별 %(철학자 막대는 Philosopher.bars: 테스트를 성향대로 답했을 때의 기대 비율). */
  profile: Record<string, number>;
  label: string;
  /** 함께 견줄 값(%, 예: 내 테스트 비율). 있으면 막대 두 줄로 나란히 그린다. */
  compare?: { label: string; percents: Record<string, number>; baseline?: Record<string, number> };
};

/**
 * 계열별 성향 막대. 철학자 페이지에서는 한 줄, 결과 화면에서는 '나 vs 철학자' 두 줄.
 * 둘 다 0인 계열은 뺀다(화면을 짧게).
 */
export function ProfileBars({ schools, profile, label, compare }: Props) {
  const base = compare?.baseline;
  const rows = schools
    .map((s, i) => ({ s, i, mine: compare?.percents[s.id] ?? 0, theirs: profile[s.id] ?? 0 }))
    .filter((r) => r.mine > 0 || r.theirs > 0)
    // 결과 화면(평균선이 있을 때): '나 vs 철학자' 막대·생각 스타일과 같은 기준 = 내가 평균보다 두드러진 순, 같으면 계열 순서.
    // 철학자 페이지 등: 큰 순.
    .sort((a, b) =>
      base
        ? b.mine - (base[b.s.id] ?? 0) - (a.mine - (base[a.s.id] ?? 0)) || a.i - b.i
        : b.theirs + b.mine - (a.theirs + a.mine),
    );

  return (
    <div>
      {compare && (
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-hidden>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-3 rounded-sm bg-accent" /> {compare.label}
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-3 rounded-sm bg-muted" /> {label}
          </span>
          {compare.baseline && (
            <span className="flex items-center gap-1">
              <span className="inline-block h-3 w-0.5 bg-ink" /> 평균적인 답
            </span>
          )}
          {compare.baseline && <span>· 내가 평균보다 두드러진 순</span>}
        </p>
      )}
      <ul className="mt-2 space-y-2.5">
        {rows.map(({ s, mine, theirs }) => (
          // data-school: 결 이름 앞 점(장식)과, 비교 없는 한 줄(철학자 페이지)의 막대를 결 색으로(2026-12-03 시각 보강).
          // 비교(결과 화면)에서는 범례와 맞도록 나 = 파랑, 그 사람 = 회색 그대로.
          <li key={s.id} data-school={s.id}>
            <div className="flex justify-between text-sm">
              <span className="flex items-center gap-1.5">
                <span aria-hidden className="size-2 shrink-0 rounded-full bg-sc" />
                {s.persona}
              </span>
              <span className="tabular-nums text-muted">
                {compare ? `${mine}% · ${theirs}%` : `${theirs}%`}
              </span>
            </div>
            {compare && (
              <div className="relative mt-1 h-1.5 rounded-full bg-line" aria-hidden>
                <div className="h-1.5 rounded-full bg-accent" style={{ width: `${mine}%` }} />
                {compare.baseline && (
                  <div
                    className="absolute -top-0.5 h-2.5 w-0.5 bg-ink"
                    style={{ left: `${compare.baseline[s.id] ?? 0}%` }}
                  />
                )}
              </div>
            )}
            <div className="mt-1 h-1.5 rounded-full bg-line" aria-hidden>
              <div className={`h-1.5 rounded-full ${compare ? "bg-muted" : "bg-sc"}`} style={{ width: `${theirs}%` }} />
            </div>
            <span className="sr-only">
              {compare
                ? `${compare.label} ${mine}%${compare.baseline ? `(평균적인 답 ${compare.baseline[s.id] ?? 0}%)` : ""}, ${label} ${theirs}%`
                : `${label} ${theirs}%`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
