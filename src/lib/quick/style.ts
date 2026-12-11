/**
 * 이지선다 그림 표현(12/11 사용자 "관련 이미지들(전환, 배경 등) 전부 연필 소묘법으로 표현하면 어떨까").
 * SKETCH = true면 모든 그림(길 배경·소품·캐릭터·장면 컷·결말 그림)에 연필 소묘 필터(SketchDefs)와 해칭 칠을 쓴다.
 * 마음에 안 들면 false 한 줄로 예전 깔끔한 선화로 돌아간다(그림 파일은 그대로, 필터·칠만 빠짐).
 */
export const SKETCH = true;

/**
 * 필터 종류: 쓰는 곳의 좌표 단위가 달라(필터 수치는 그 그림의 사용자 좌표 기준) 셋으로 나눈다.
 * - scene: 길 배경 svg(1단위 = 1 CSS px)
 * - prop: 길가 소품(viewBox = 월드 크기 × 100, 화면에선 대개 1단위 ≈ 0.3~1 px)
 * - fig: 캐릭터·장면 컷·결말 그림(viewBox 120~136 폭, 1단위 ≈ 2.3~3.5 px)
 */
export type SketchKind = "scene" | "prop" | "fig";

/** 문서에 한 번 놓는 필터 id(QuickDefs). 결말 그림은 자기 svg 안에 따로(접두사 lp). */
export const sketchId = (kind: SketchKind, prefix = "qs") => `${prefix}-${kind}`;

/** 그림 묶음(<g>)에 붙이는 filter 속성. SKETCH가 꺼져 있으면 아무것도 안 붙인다. */
export const sketch = (kind: SketchKind, prefix = "qs") =>
  SKETCH ? { filter: `url(#${sketchId(kind, prefix)})` } : {};

/** 해칭 칠의 빗금 간격·굵기(그림 좌표). 덮는 비율: 한 방향 ≈ 굵기/간격, 교차 ≈ 1 − (1 − 그 비율)². */
export const HATCH_GAP = 1.15;
export const HATCH_W = 0.38;
const COVER = HATCH_W / HATCH_GAP;
const COVER2 = 1 - (1 - COVER) ** 2;

/**
 * 회색 단색 칠(lead) 대신 쓰는 해칭 칠: 옅은 톤은 한 방향 빗금, 진한 톤(o ≥ 0.3)은 교차 빗금.
 * 빗금은 면의 일부만 덮으므로 불투명도를 그만큼 올려 원래 톤과 비슷한 밝기로 맞춘다.
 */
export const toneFill = (o: number, prefix = "qs") => {
  if (!SKETCH) return { fill: "currentColor", fillOpacity: o };
  const cross = o >= 0.3;
  return {
    fill: `url(#${prefix}-${cross ? "cross" : "hatch"})`,
    fillOpacity: Number(Math.min(1, o / (cross ? COVER2 : COVER)).toFixed(2)),
  };
};
