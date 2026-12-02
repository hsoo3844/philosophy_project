/**
 * 연필 소묘 캐릭터가 함께 쓰는 빗금 무늬와 '손으로 그은 선' 필터. 레이아웃에 한 번만 넣는다(id 중복 방지, 가볍게).
 */
export function PencilDefs() {
  return (
    <svg width="0" height="0" aria-hidden style={{ position: "absolute" }}>
      <defs>
        {[
          ["pencil-dark", 2.6, 1.1],
          ["pencil-mid", 3.6, 0.9],
          ["pencil-light", 5, 0.7],
        ].map(([id, gap, w]) => (
          <pattern
            key={id as string}
            id={id as string}
            width={gap as number}
            height={gap as number}
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(38)"
          >
            <rect width={gap as number} height={gap as number} fill="#F7F4EC" />
            <line x1="0" y1="0" x2="0" y2={gap as number} stroke="#4A4A4A" strokeWidth={w as number} />
          </pattern>
        ))}
        <filter id="pencil-line" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="3" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.8" />
        </filter>
      </defs>
    </svg>
  );
}
