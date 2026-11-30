/** 카드 상세 하단 '이 요약이 놓친 것'. 요약이 단순화한 지점을 접지 않고 보여준다. */
export function LimitsNote({ children }: { children: React.ReactNode }) {
  return (
    <aside aria-label="이 요약이 놓친 것" className="rounded-lg border border-dashed border-line p-3">
      <p className="text-xs font-semibold text-muted">이 요약이 놓친 것</p>
      <p className="mt-1 text-sm leading-relaxed">{children}</p>
    </aside>
  );
}
