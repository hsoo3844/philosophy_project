/**
 * 1단계 테스트 위쪽 띠: 연필선 길과 작은 인물(장식, 스크린리더에서 숨김).
 * 카드를 넘길 때마다 풍경 전체가 한 걸음(STEP px) 왼쪽으로 흐르고, 인물은 제자리에서 한 걸음 걷는다(팔다리 흔들기, key로 다시 시작).
 * 풍경은 인생 단계마다 다르다(놀이터 → 학교 → 빌딩 → 집 두 채 → 갈림길 표지판 → 산·큰 나무 → 해 지는 지평선).
 * 이미지 파일 없이 SVG 선만, 움직임은 transform만(globals.css `.quick-*`). 동작 줄이기면 전역 규칙이 움직임을 끈다.
 */
export const STEP = 84;
const H = 84;
const GROUND = 70;
const FIG_X = 64;
const END_W = 360;

type Props = {
  /** 단계마다 카드 수. */
  stageSizes: number[];
  /** 지금까지 넘긴 카드 수(0 = 출발 전). */
  steps: number;
  /** 인물의 단계(나이). 끝나면 마지막 단계. */
  stage: number;
};

const line = { fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function Tree({ x, s = 1 }: { x: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${GROUND}) scale(${s})`} {...line}>
      <path d="M0 0 L0 -16 M0 -10 L-4 -14 M0 -12 L3 -16" />
      <path d="M-9 -18 q-4 -10 5 -13 q4 -8 11 -2 q8 1 5 10 q3 7 -5 8 q-6 4 -11 0 q-7 0 -5 -3z" />
    </g>
  );
}

function Child({ x0 }: { x0: number }) {
  return (
    <g {...line}>
      {/* 미끄럼틀 */}
      <path d={`M${x0 + 30} ${GROUND} L${x0 + 30} ${GROUND - 26} L${x0 + 38} ${GROUND - 26} L${x0 + 66} ${GROUND}`} />
      <path d={`M${x0 + 26} ${GROUND} L${x0 + 26} ${GROUND - 26} M${x0 + 26} ${GROUND - 8} L${x0 + 30} ${GROUND - 8} M${x0 + 26} ${GROUND - 17} L${x0 + 30} ${GROUND - 17}`} />
      {/* 그네 */}
      <path d={`M${x0 + 96} ${GROUND} L${x0 + 104} ${GROUND - 30} L${x0 + 128} ${GROUND - 30} L${x0 + 136} ${GROUND}`} />
      <path d={`M${x0 + 112} ${GROUND - 30} L${x0 + 112} ${GROUND - 10} M${x0 + 120} ${GROUND - 30} L${x0 + 120} ${GROUND - 10} M${x0 + 109} ${GROUND - 10} L${x0 + 123} ${GROUND - 10}`} />
      <circle cx={x0 + 150} cy={18} r={6} />
    </g>
  );
}

function School({ x0 }: { x0: number }) {
  const x = x0 + 40;
  return (
    <g {...line}>
      <path d={`M${x} ${GROUND} L${x} ${GROUND - 32} L${x + 90} ${GROUND - 32} L${x + 90} ${GROUND}`} />
      <path d={`M${x - 4} ${GROUND - 32} L${x + 45} ${GROUND - 48} L${x + 94} ${GROUND - 32}`} />
      <circle cx={x + 45} cy={GROUND - 39} r={4} />
      {[10, 26, 56, 72].map((d) => (
        <rect key={d} x={x + d} y={GROUND - 24} width={8} height={8} rx={1} />
      ))}
      <path d={`M${x + 38} ${GROUND} L${x + 38} ${GROUND - 14} L${x + 52} ${GROUND - 14} L${x + 52} ${GROUND}`} />
      {/* 깃대 */}
      <path d={`M${x + 120} ${GROUND} L${x + 120} ${GROUND - 50} M${x + 120} ${GROUND - 50} q8 3 14 0 l0 9 q-6 3 -14 0`} />
      <Tree x={x0 + 215} s={0.9} />
    </g>
  );
}

function Work({ x0 }: { x0: number }) {
  const towers = [
    [x0 + 24, 40, 26],
    [x0 + 54, 56, 30],
    [x0 + 90, 34, 24],
    [x0 + 150, 48, 28],
  ] as const;
  return (
    <g {...line}>
      {towers.map(([x, h, w]) => (
        <g key={x}>
          <path d={`M${x} ${GROUND} L${x} ${GROUND - h} L${x + w} ${GROUND - h} L${x + w} ${GROUND}`} />
          {Array.from({ length: Math.floor((h - 8) / 10) }, (_, r) => (
            <path key={r} d={`M${x + 5} ${GROUND - h + 8 + r * 10} l4 0 M${x + w - 9} ${GROUND - h + 8 + r * 10} l4 0`} />
          ))}
        </g>
      ))}
      {/* 버스 정류장 */}
      <path d={`M${x0 + 212} ${GROUND} L${x0 + 212} ${GROUND - 30} M${x0 + 205} ${GROUND - 30} L${x0 + 219} ${GROUND - 30} L${x0 + 219} ${GROUND - 22} L${x0 + 205} ${GROUND - 22} Z`} />
    </g>
  );
}

function House({ x, w = 34 }: { x: number; w?: number }) {
  return (
    <g>
      <path d={`M${x} ${GROUND} L${x} ${GROUND - 22} L${x + w} ${GROUND - 22} L${x + w} ${GROUND}`} />
      <path d={`M${x - 4} ${GROUND - 22} L${x + w / 2} ${GROUND - 38} L${x + w + 4} ${GROUND - 22}`} />
      <path d={`M${x + w / 2 - 4} ${GROUND} l0 -11 l8 0 l0 11`} />
      <rect x={x + 4} y={GROUND - 18} width={6} height={6} rx={1} />
    </g>
  );
}

function Love({ x0 }: { x0: number }) {
  return (
    <g {...line}>
      <House x={x0 + 30} />
      <House x={x0 + 84} w={28} />
      {/* 벤치 */}
      <path d={`M${x0 + 160} ${GROUND - 9} l30 0 M${x0 + 160} ${GROUND - 16} l30 0 M${x0 + 164} ${GROUND} l0 -9 M${x0 + 186} ${GROUND} l0 -9`} />
      {/* 가로등 */}
      <path d={`M${x0 + 220} ${GROUND} L${x0 + 220} ${GROUND - 44} q0 -4 6 -4 l4 0`} />
      <path d={`M${x0 + 228} ${GROUND - 48} l4 6 l-8 0z`} />
    </g>
  );
}

function Crossroad({ x0 }: { x0: number }) {
  return (
    <g {...line}>
      {/* 갈라지는 길 */}
      <path d={`M${x0 + 40} ${GROUND} q30 -10 70 -26`} strokeDasharray="3 4" />
      {/* 표지판: 두 방향 */}
      <path d={`M${x0 + 60} ${GROUND} L${x0 + 60} ${GROUND - 40}`} />
      <path d={`M${x0 + 60} ${GROUND - 38} l22 0 l5 4 l-5 4 l-22 0z`} />
      <path d={`M${x0 + 60} ${GROUND - 26} l-22 0 l-5 4 l5 4 l22 0z`} />
      {/* 비구름 */}
      <path d={`M${x0 + 110} 22 q-2 -9 8 -9 q4 -7 12 -2 q9 -1 8 8 q4 6 -4 7 l-20 0 q-6 0 -4 -4z`} />
      <path d={`M${x0 + 116} 31 l-2 5 M${x0 + 124} 31 l-2 5 M${x0 + 132} 31 l-2 5`} />
      <path d={`M${x0 + 140} ${GROUND} q6 -10 14 -4 q6 0 4 4`} />
    </g>
  );
}

function Old({ x0 }: { x0: number }) {
  return (
    <g {...line}>
      <path d={`M${x0} ${GROUND - 12} L${x0 + 30} ${GROUND - 40} L${x0 + 52} ${GROUND - 24} L${x0 + 80} ${GROUND - 50} L${x0 + 120} ${GROUND - 14}`} />
      <path d={`M${x0 + 70} ${GROUND - 41} l10 -9 l9 8`} strokeDasharray="2 3" />
      <Tree x={x0 + 140} s={1.25} />
      <path d={`M${x0 + 92} ${GROUND - 9} l24 0 M${x0 + 95} ${GROUND} l0 -9 M${x0 + 113} ${GROUND} l0 -9`} />
    </g>
  );
}

function Ending({ x0 }: { x0: number }) {
  return (
    <g {...line}>
      <path d={`M${x0 + 30} ${GROUND - 4} L${x0 + END_W} ${GROUND - 4}`} strokeDasharray="1 5" />
      <path d={`M${x0 + 110} ${GROUND - 4} a22 22 0 0 1 44 0`} />
      <path d={`M${x0 + 132} ${GROUND - 34} l0 -6 M${x0 + 106} ${GROUND - 22} l-5 -3 M${x0 + 158} ${GROUND - 22} l5 -3`} />
      <path d={`M${x0 + 190} 20 q4 -4 7 0 q3 -4 7 0 M${x0 + 214} 30 q3 -3 6 0 q3 -3 6 0`} />
    </g>
  );
}

const SCENES = [Child, School, Work, Love, Crossroad, Old];

/** 작은 연필선 인물. 단계가 지날수록 키가 크고, 노년엔 지팡이를 짚는다. */
function Walker({ stage, steps, last }: { stage: number; steps: number; last: number }) {
  const scale = [0.68, 0.84][stage] ?? 1;
  const old = stage === last;
  return (
    <svg className="absolute bottom-0" style={{ left: FIG_X - 20 }} width={40} height={H} viewBox={`-20 0 40 ${H}`} aria-hidden>
      {/* key: 걸음마다 다시 그려 걷기 애니메이션을 처음부터(넘기기 전엔 서 있음) */}
      <g key={steps} className={steps > 0 ? "quick-walk" : undefined} transform={`translate(0 ${GROUND}) scale(${scale})`} {...line} strokeWidth={1.6}>
        <g className="quick-body">
          <circle cx={old ? 2 : 0} cy={-31} r={5} />
          <path d={old ? "M1.5 -26 L0 -13" : "M0 -26 L0 -13"} />
          <path className="quick-limb quick-swing-b" d="M0 -23 L-4 -14" />
          <path className="quick-limb quick-swing-a" d="M0 -23 L4 -14" />
          {old && <path d="M6 -16 L8 0" />}
        </g>
        <path className="quick-limb quick-swing-a" d="M0 -13 L-3 0" />
        <path className="quick-limb quick-swing-b" d="M0 -13 L3 0" />
      </g>
    </svg>
  );
}

export function WalkStrip({ stageSizes, steps, stage }: Props) {
  const starts = stageSizes.reduce<number[]>((acc, n, i) => [...acc, (acc[i - 1] ?? FIG_X) + (stageSizes[i - 1] ?? 0) * STEP], []);
  const total = stageSizes.reduce((a, b) => a + b, 0);
  const width = FIG_X + total * STEP + END_W;
  // 손으로 그린 듯 살짝 굽은 땅선
  const ground = Array.from({ length: Math.ceil(width / 40) }, (_, i) => `q20 ${i % 2 ? 1.2 : -1.2} 40 0`).join(" ");
  return (
    <div className="relative h-[84px] overflow-hidden rounded-xl border border-line bg-surface text-muted" aria-hidden>
      <svg
        className="quick-land absolute bottom-0 left-0"
        width={width}
        height={H}
        viewBox={`0 0 ${width} ${H}`}
        style={{ transform: `translate3d(${-steps * STEP}px, 0, 0)` }}
      >
        <path d={`M0 ${GROUND} ${ground}`} {...line} />
        {SCENES.slice(0, stageSizes.length).map((Scene, i) => (
          <Scene key={i} x0={starts[i]} />
        ))}
        <Ending x0={FIG_X + total * STEP} />
      </svg>
      <Walker stage={stage} steps={steps} last={stageSizes.length - 1} />
    </div>
  );
}
