/**
 * 생각의 결 7색의 밝은 테마 값(2026-12-03 시각 보강). 사이트는 globals.css의 --school-<id>* 토큰을 쓰고,
 * CSS를 읽을 수 없는 이미지 스크립트(카드 '원문 한 장'·링크 미리보기·SNS 캐러셀)는 이 값을 쓴다.
 * 두 곳이 어긋나지 않게 school-colors.test.ts가 globals.css와 값을 맞춰 본다.
 * fg: 글자·점(밝은 면·옅은 색 위 AA) / soft: 옅은 바탕 / line: 테두리·초상 고리.
 */
export const SCHOOL_COLORS: Record<string, { fg: string; soft: string; line: string }> = {
  stoic: { fg: "#3f6c6c", soft: "#e5f4f3", line: "#a5c5c5" },
  epicurean: { fg: "#8b4a70", soft: "#feeaf4", line: "#e0acc8" },
  existential: { fg: "#944b40", soft: "#ffeae6", line: "#e7ada3" },
  pessimist: { fg: "#715391", soft: "#f4ecff", line: "#c8b3e3" },
  taoist: { fg: "#566d27", soft: "#ecf4e1", line: "#b3c695" },
  buddhist: { fg: "#815c0a", soft: "#faefdd", line: "#d6b98a" },
  community: { fg: "#00755a", soft: "#e0f6ed", line: "#90cdb7" },
};

/** 없는 결 id면 회색(사이트 line·muted와 같은 값). */
export const schoolColor = (id: string) => SCHOOL_COLORS[id] ?? { fg: "#5f5a52", soft: "#f7f4ee", line: "#e7e1d6" };
