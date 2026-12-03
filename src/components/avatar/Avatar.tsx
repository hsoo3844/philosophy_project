import portraits from "../../../content/portraits.json";

/**
 * 철학자 초상(사용자 결정 2026-12-02: 카툰 말고 실사 2D 소묘).
 * 저작권이 끝났거나 자유 라이선스인 초상(위키미디어 공용)을 연필 소묘로 바꿔 public/portraits/<id>.webp에 둔다.
 * 쓸 수 있는 초상이 없는 사람은 같은 연필 질감의 상반신 실루엣(silhouette.webp).
 * 둘 다 scripts/portraits/sketch.py가 같은 기준(얼굴 크기·종이 배경·선 굵기)으로 만든다. 출처는 content/portraits.json → 소개 페이지.
 */
export function hasPortrait(id: string) {
  return id in portraits;
}

export const SILHOUETTE_PATH = "/portraits/silhouette.webp";

/** 초상이 없으면 실루엣 경로. 공유 이미지·링크 미리보기도 이 경로의 파일을 읽는다. */
export function portraitPath(id: string) {
  return hasPortrait(id) ? `/portraits/${id}.webp` : SILHOUETTE_PATH;
}

/** labelled: 이름 글자가 옆에 없을 때만 true(스크린리더가 'OO 초상'으로 읽음). 기본은 장식으로 숨긴다. */
export function Avatar({ id, name, size = 96, labelled = false }: { id: string; name: string; size?: number; labelled?: boolean }) {
  return (
    // 원형 자리표시(bg-line): 지연 로딩 동안에도 원 자리가 보이고, 크기를 고정해 레이아웃이 밀리지 않는다(CLS 0).
    // .portrait(globals.css): 어두운 테마에서 종이색 원을 조금 어둡게 + 얇은 테두리.
    <span
      className="portrait inline-block aspect-square shrink-0 overflow-hidden rounded-full bg-line align-middle"
      style={{ width: size, height: size }}
    >
      {/* 정적 내보내기라 next/image 최적화를 쓸 수 없고, 이미 작은 webp(약 5KB)라 그대로 쓴다. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={portraitPath(id)}
        width={size}
        height={size}
        alt={labelled ? `${name} ${hasPortrait(id) ? "초상(연필 소묘)" : "실루엣(쓸 수 있는 초상 없음)"}` : ""}
        loading="lazy"
        decoding="async"
        className="block h-full w-full object-cover"
      />
    </span>
  );
}
