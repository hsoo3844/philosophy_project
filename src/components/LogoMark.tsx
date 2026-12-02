/** 갈림길 마크: 한 길이 두 갈래로 나뉜다. 색은 글자색을 따른다(docs/design.md 5장). */
export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <path
        d="M12 21v-8M12 13 6 3.5M12 13l6-9.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
