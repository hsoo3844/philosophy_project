/**
 * 생각의 결(사상 계열) 라벨(2026-12-03 시각 보강). 결마다 고유 색(globals.css --school-*)의 옅은 바탕 + 진한 글자.
 * 누를 수 있는 것이 아니라 정체성 표시라 파랑(accent)·밑줄·화살표를 쓰지 않는다(docs/design.md 2장).
 * 색만으로 뜻을 전하지 않도록 결 이름 글자가 늘 들어 있다. 색 점은 장식(aria-hidden).
 * as: 감싸는 태그(기본 span). 문장 속이 아니라 단독 라벨로 쓸 때 p 등.
 */
export function SchoolChip({
  id,
  children,
  as: Tag = "span",
  className = "",
}: {
  id: string;
  children: React.ReactNode;
  as?: "span" | "p";
  className?: string;
}) {
  return (
    <Tag
      data-school={id}
      className={`inline-flex w-fit items-center gap-1.5 rounded-full bg-sc-soft px-2.5 py-0.5 text-xs font-semibold text-sc ${className}`}
    >
      <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-sc" />
      {children}
    </Tag>
  );
}
