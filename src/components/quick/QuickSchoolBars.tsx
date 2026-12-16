import type { QuickResult } from "@/lib/quick/flow";
import { SUBHEAD } from "./subhead";

type Props = {
  result: Pick<QuickResult, "lifts" | "ranked">;
  schools: { id: string; persona: string }[];
  /** 바깥 여백(결말 화면 '이유' 펼침 안에서는 좁게, 12/16). */
  className?: string;
};

/** 막대 길이(%): 가장 낮은 결 6% ~ 가장 높은 결 100%. 모두 같으면 모두 100%. */
export function barWidths(lifts: Record<string, number>, ids: string[]) {
  const vals = ids.map((id) => lifts[id] ?? 0);
  const max = Math.max(...vals);
  const min = Math.min(...vals);
  return Object.fromEntries(
    ids.map((id) => [
      id,
      max === min ? 100 : Math.round(6 + (94 * ((lifts[id] ?? 0) - min)) / (max - min)),
    ]),
  );
}

const sizeWord = (w: number) => (w >= 67 ? "큼" : w >= 34 ? "중간" : "작음");

/**
 * 이지선다 결말의 '생각의 결' 막대(사용자 12/11 "막대 차트로 적용해"): 결말 판정에 쓴 값 그대로(결마다 lift =
 * 넘긴 카드로 더한 점수 − 무작위로 넘겼을 때의 기대 점수). 순서 = 결말의 결 순위(ranked, 1위 = 결말의 1위 결).
 * 숫자는 보이지 않고 길이로만(가장 낮은 결이 짧은 끝, 가장 높은 결이 꽉 참). 흑백: 1위만 본문색, 나머지는 흐리게.
 * 철학자 페이지 성향 막대(ProfileBars)와 같은 높이·둥근 막대·바탕 선(--line). 화면 읽기: 목록 + 순위·상대 크기 글.
 */
export function QuickSchoolBars({ result, schools, className = "mt-6" }: Props) {
  const ids = result.ranked;
  const width = barWidths(result.lifts, ids);
  const name = (id: string) => schools.find((s) => s.id === id)?.persona ?? id;
  return (
    <section className={className} aria-labelledby="quick-bars-title">
      <h3 id="quick-bars-title" className={SUBHEAD}>
        생각의 결
      </h3>
      <ol className="mt-2 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2" data-quick-bars>
        {ids.map((id, i) => (
          <li key={id} className="contents" data-bar={id} data-width={width[id]}>
            <span
              className={`text-sm whitespace-nowrap ${i === 0 ? "font-semibold text-ink" : "text-muted"}`}
            >
              {name(id)}
              <span className="sr-only">
                {" "}
                · {i + 1}위, {i === 0 ? "가장 큼" : `상대 크기 ${sizeWord(width[id])}`}
              </span>
            </span>
            <span className="h-1.5 rounded-full bg-line" aria-hidden>
              <span
                className={`block h-1.5 rounded-full ${i === 0 ? "bg-ink" : "bg-muted opacity-50"}`}
                style={{ width: `${width[id]}%` }}
              />
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
