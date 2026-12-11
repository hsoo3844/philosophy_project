import { HATCH_GAP, HATCH_W, sketchId, type SketchKind } from "@/lib/quick/style";

/**
 * 연필 소묘 필터·해칭 칠(SKETCH, src/lib/quick/style.ts). <defs> 안에 한 번 넣는다(QuickDefs, 결말 그림은 자기 svg에 접두사 lp).
 *
 * 필터 한 번에(정적인 그림 묶음 단위로만 건다, 움직이는 요소마다 걸지 않음):
 * 노이즈는 feTurbulence(seed 고정). 미리 만든 노이즈 그림(feImage + feTile)도 시험했지만 Chrome이 래스터 타일 경계에서
 * 노이즈를 어긋나게 깔아 선이 끊겨 보여서 뺐다(12/11). 비용은 필터를 거는 곳·다시 그리는 횟수로 줄인다(DepthScene 주석).
 * 1. 흔들린 선: 낮은 주파수 노이즈(seed 고정)로 선을 살짝 밀어(feDisplacementMap) 손으로 그은 듯 구불하게.
 * 2. 덧그린 선: 흔들린 선을 살짝 어긋나게 옮겨 35% 불투명도로 겹침(두 번 그은 연필 자국).
 * 3. 흑연 결(캐릭터·장면 컷·결말 그림만): 고운 노이즈 + 낮은 주파수 얼룩을 섞은 무늬만큼 종이색(--bg)을 선 위에 얹는다(atop: 선 모양·가림은 그대로, 농담만).
 *    회색 면은 문지른 듯 얼룩지고, 선은 종이 결에 걸린 흑연처럼 군데군데 옅어진다. 다크에서는 --bg가 어두워 같은 원리로 맞음.
 * 시간에 따라 바뀌는 값이 없다(끓는 선 효과 없음) → 동작 줄이기에서도 따로 끌 것이 없다.
 */
const PARAMS: Record<
  SketchKind,
  { f: number; oct: number; d: number; o: number; wobble2?: boolean; grain?: { g: number; k: number; base: number } }
> = {
  // f: 흔들림 노이즈 주파수(그림 단위), oct: 옥타브 수, d: 밀어내는 폭, o: 덧그린 선의 어긋남,
  // wobble2: 덧그린 선도 따로 흔들기(더 손그림 같지만 흔들림 계산이 두 번이라, 걷는 동안 거의 다시 안 그려지는 캐릭터·결말 그림만),
  // grain(흑연 결): g 결 주파수, k 결의 세기, base 선 전체가 옅어지는 정도.
  // 길 배경·소품은 가는 선이라 결이 거의 안 보이고, 소품은 걷는 동안 자주 다시 그려져(래스터) 비용만 커서 결 없이(12/11 측정).
  scene: { f: 0.022, oct: 1, d: 2.4, o: 0.9 },
  prop: { f: 0.028, oct: 1, d: 5.5, o: 2.2 },
  fig: { f: 0.07, oct: 2, d: 0.85, o: 0.35, wobble2: true, grain: { g: 1.3, k: 1.7, base: 0.08 } },
};

export function SketchFilters({ prefix = "qs", kinds = ["scene", "prop", "fig"] }: { prefix?: string; kinds?: SketchKind[] }) {
  return (
    <>
      {kinds.map((k) => {
        const p = PARAMS[k];
        return (
          <filter
            key={k}
            id={sketchId(k, prefix)}
            x="-4%"
            y="-4%"
            width="108%"
            height="108%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence type="fractalNoise" baseFrequency={p.f} numOctaves={p.oct} seed={3} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={p.d} xChannelSelector="R" yChannelSelector="G" result="a" />
            {/* 덧그린 선: 흔들린 선을 조금 어긋나게 35%로 한 번 더(두 번째 흔들림 계산 대신 옮기기만 해 가볍게) */}
            {p.wobble2 ? (
              <feDisplacementMap in="SourceGraphic" in2="n" scale={p.d * 1.8} xChannelSelector="B" yChannelSelector="A" result="b" />
            ) : (
              <feOffset in="a" dx={p.o} dy={p.o * 0.6} result="b" />
            )}
            <feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.35 0" result="b2" />
            <feMerge result="lines">
              <feMergeNode in="b2" />
              <feMergeNode in="a" />
            </feMerge>
            {p.grain && (
              <>
                <feTurbulence type="fractalNoise" baseFrequency={p.grain.g} numOctaves={2} seed={4} result="g" />
                {/* 노이즈 값(0.5 안팎)을 알파로: 흑연 결(고운 노이즈, 진폭 큼) + 얼룩(흔들림 노이즈, 진폭 작음) + 바탕 옅어짐 */}
                <feColorMatrix
                  in="g"
                  type="matrix"
                  values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${p.grain.k} 0 0 0 ${(0.5 * -p.grain.k + p.grain.base).toFixed(3)}`}
                  result="ga"
                />
                <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.2 0 0 0 -0.6" result="na" />
                <feComposite in="ga" in2="na" operator="arithmetic" k2={1} k3={1} result="mask" />
                <feFlood style={{ floodColor: "var(--bg)" }} result="paper" />
                <feComposite in="paper" in2="mask" operator="in" result="speck" />
                <feComposite in="speck" in2="lines" operator="atop" />
              </>
            )}
          </filter>
        );
      })}
    </>
  );
}

/** 해칭 칠(toneFill): 한 방향 빗금 · 교차 빗금. 색은 본문색(--ink), 진하기는 쓰는 쪽 fillOpacity. */
export function SketchHatches({ prefix = "qs" }: { prefix?: string }) {
  const g = HATCH_GAP;
  return (
    <>
      <pattern id={`${prefix}-hatch`} width={g} height={g} patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <path d={`M0 0 V${g}`} stroke="var(--ink)" strokeWidth={HATCH_W} />
      </pattern>
      <pattern id={`${prefix}-cross`} width={g} height={g} patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <path d={`M0 0 V${g} M0 0 H${g}`} stroke="var(--ink)" strokeWidth={HATCH_W} />
      </pattern>
    </>
  );
}
