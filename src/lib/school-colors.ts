/**
 * 생각의 결 7색의 밝은 테마 값(2026-12-03 시각 보강). 사이트는 globals.css의 --school-<id>* 토큰을 쓰고,
 * CSS를 읽을 수 없는 이미지 스크립트(카드 '원문 한 장'·링크 미리보기·SNS 캐러셀)는 이 값을 쓴다.
 * 두 곳이 어긋나지 않게 school-colors.test.ts가 globals.css와 값을 맞춰 본다.
 * fg: 글자·점(밝은 면·옅은 색 위 AA) / soft: 옅은 바탕 / line: 테두리·초상 고리.
 */
export const SCHOOL_COLORS: Record<string, { fg: string; soft: string; line: string }> = {
  stoic: { fg: "#5b6767", soft: "#eff1f1", line: "#b8c0c0" },
  epicurean: { fg: "#685c63", soft: "#f1eff0", line: "#c1b9bd" },
  existential: { fg: "#685e5c", soft: "#f0eeee", line: "#c0b9b8" },
  pessimist: { fg: "#645e6a", soft: "#f0eff1", line: "#bebac2" },
  taoist: { fg: "#63675b", soft: "#f1f1f0", line: "#bdc0b8" },
  buddhist: { fg: "#66625a", soft: "#f1f0ef", line: "#c0bdb8" },
  community: { fg: "#5d6966", soft: "#f0f1f1", line: "#bbc2c0" },
};

/** 없는 결 id면 회색(사이트 line·muted와 같은 값). */
export const schoolColor = (id: string) => SCHOOL_COLORS[id] ?? { fg: "#5e5a54", soft: "#f5f4f3", line: "#e3e1df" };
