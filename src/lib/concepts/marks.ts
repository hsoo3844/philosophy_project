/**
 * 개념 풀이 표시 위치 계산(브라우저에서도 쓰는 순수 함수만, fs·콘텐츠 로더를 가져오지 않는다).
 * 카드 상세에서 읽는 순서(어떤 사람이었나 → 무슨 말인가 → 이 요약이 놓친 것)대로 처음 나온 곳 한 군데만 누를 수 있게 한다.
 */
export const CONCEPT_FIELDS = ["background", "explanation", "limits"] as const;
export type ConceptField = (typeof CONCEPT_FIELDS)[number];
export type ConceptMark = { field: ConceptField; start: number; end: number };

type Texts = Record<ConceptField, string>;

/** match 글자 가운데 카드 본문에 가장 먼저 나오는 곳(같은 자리면 긴 쪽). 없으면 null. */
export function findMark(card: Texts, match: readonly string[]): ConceptMark | null {
  for (const field of CONCEPT_FIELDS) {
    let best: ConceptMark | null = null;
    for (const m of match) {
      const start = card[field].indexOf(m);
      if (start < 0) continue;
      const end = start + m.length;
      if (!best || start < best.start || (start === best.start && end > best.end)) best = { field, start, end };
    }
    if (best) return best;
  }
  return null;
}

/** 두 표시가 같은 글에서 겹치는지. */
export const overlaps = (a: ConceptMark, b: ConceptMark) => a.field === b.field && a.start < b.end && b.start < a.end;

export type Segment = { text: string; key?: string };

/** 글을 표시 앞뒤로 자른다(표시끼리 겹치지 않는다고 가정, 앞에서부터). */
export function splitMarked(text: string, marks: readonly { start: number; end: number; key: string }[]): Segment[] {
  const out: Segment[] = [];
  let at = 0;
  for (const m of [...marks].sort((a, b) => a.start - b.start)) {
    if (m.start < at || m.end > text.length) continue;
    if (m.start > at) out.push({ text: text.slice(at, m.start) });
    out.push({ text: text.slice(m.start, m.end), key: m.key });
    at = m.end;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}

/** 풀이 창에 보낼 개념 하나(질문 JSON·쟁점 페이지 공통). */
export type ConceptView = {
  id: string;
  term: string;
  original: { text: string; lang: string };
  /** 철학자 이름. */
  who: string;
  philosopher: string;
  note?: string;
  definition: string;
  example: string;
  /** '책, 위치' 한 줄. */
  source: string;
  draft: boolean;
  mark: ConceptMark;
  related: { id: string; href: string; hook: string; name: string }[];
};
