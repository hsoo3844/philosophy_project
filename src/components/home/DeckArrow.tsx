/**
 * 넘기기 화살표(홈 카드 넘기기에서 가져와 문장 추천과 같이 쓴다, 12/9). 둥근 흰 단추 + ‹ ›, 마우스를 올리면 파랑(상호작용).
 * 위치(left·right)와 터치 기기에서 숨길지는 쓰는 곳이 className으로 정한다. size: 카드 넘기기는 원래대로 40px, 문장 추천은 누르는 영역 44px.
 * 끝에 닿아 누를 수 없으면(disabled) 보이지 않는다.
 */
export function DeckArrow({
  dir,
  label,
  onClick,
  disabled,
  size = "size-10",
  className,
}: {
  dir: -1 | 1;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  size?: "size-10" | "size-11";
  className: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`absolute top-1/2 z-10 grid ${size} -translate-y-1/2 place-items-center rounded-full border border-line bg-surface/90 text-lg text-ink shadow-md backdrop-blur transition hover:border-accent hover:text-accent disabled:pointer-events-none disabled:opacity-0 ${className}`}
    >
      <span aria-hidden>{dir < 0 ? "‹" : "›"}</span>
    </button>
  );
}
