import portraits from "../../../content/portraits.json";

/**
 * 철학자 초상(사용자 결정 2026-12-02: 카툰 말고 실사 2D 소묘).
 * 저작권이 끝났거나 자유 라이선스인 초상(위키미디어 공용)을 연필 소묘로 바꿔 public/portraits/에 둔다.
 * 쓸 수 있는 초상이 없는 사람은 연필 실루엣. 출처는 content/portraits.json → 소개 페이지 '이미지 출처'.
 */
export function hasPortrait(id: string) {
  return id in portraits;
}

export function portraitPath(id: string) {
  return `/portraits/${id}.jpg`;
}

/** 쓸 수 있는 초상이 없을 때: 연필 빗금으로 칠한 머리·어깨 실루엣(PencilDefs의 무늬). */
export function Silhouette({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden className="portrait shrink-0 overflow-hidden rounded-full">
      <rect width="120" height="120" fill="#F3EFE6" />
      <g fill="url(#pencil-mid)" stroke="#4A4A4A" strokeWidth="1.2" filter="url(#pencil-line)">
        <ellipse cx="60" cy="52" rx="22" ry="26" />
        <path d="M18 120c3-24 20-36 42-36s39 12 42 36z" />
      </g>
    </svg>
  );
}

/** labelled: 이름 글자가 옆에 없을 때만 true(스크린리더가 'OO 초상'으로 읽음). 기본은 장식으로 숨긴다. */
export function Avatar({ id, name, size = 96, labelled = false }: { id: string; name: string; size?: number; labelled?: boolean }) {
  if (!hasPortrait(id)) return <Silhouette size={size} />;
  return (
    // 정적 내보내기라 next/image 최적화를 쓸 수 없고, 이미 작은 JPEG(약 15KB)라 그대로 쓴다.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={portraitPath(id)}
      width={size}
      height={size}
      alt={labelled ? `${name} 초상(연필 소묘)` : ""}
      loading="lazy"
      className="portrait shrink-0 rounded-full object-cover"
      style={{ width: size, height: size }}
    />
  );
}
