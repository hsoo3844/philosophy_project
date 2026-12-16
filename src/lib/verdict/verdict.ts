import { z } from "zod";
import data from "../../../content/school-verdict.json";

/**
 * 결과 두 화면의 단정 블록(사용자 12/16 "누군가 내 불명확한 성향을 파악해서 명시적으로 알려주고 단정짓는걸 좋아함"):
 * '당신은 ○○형이다'(○○형 = schools.json persona 그대로) 아래 한 문장 정의 · 장면 3줄 · 주변에서 자주 듣는 말 · 겉과 속.
 * 근거는 '그 결이 1위로 나온 계산'(이유 펼침)이라 결 단위로 쓴다. 문장은 schools.json about·thinking·strength·watchOut 범위 안.
 * 이지선다 결말 가운데 결 단위 문장이 어색한 것(h-rainbow: 일곱 결이 거의 같음)만 결말 id로 덮어쓴다.
 * 이 모듈은 화면(클라이언트)이 바로 쓰므로 zod 검사는 check-content·단위 테스트에서만 한다.
 */
export const VERDICT_MAX = 40;
export const HEARD_MAX = 30;

const sentence = z.string().min(1).max(VERDICT_MAX);
const body = {
  verdict: sentence,
  scenes: z.array(sentence).length(3),
  heard: z.array(z.string().min(1).max(HEARD_MAX)).min(1).max(2),
  twoSides: sentence,
};
export const verdictFileSchema = z.strictObject({
  schools: z.array(z.strictObject({ school: z.string().min(1), ...body })),
  endings: z.array(
    z.strictObject({
      ending: z.string().min(1),
      /** '당신은 ○○이다'의 ○○(결 별명 대신). 이 결말은 결 하나로 부를 수 없을 때만. */
      headline: z.string().min(1).max(16).optional(),
      ...body,
    }),
  ),
});
export type VerdictFile = z.infer<typeof verdictFileSchema>;
export type Verdict = { verdict: string; scenes: string[]; heard: string[]; twoSides: string; headline?: string };

const file = data as VerdictFile;

/** 결 id → 단정 블록. 없으면 null(콘텐츠 검사가 결 7개 모두 있는지 본다). */
export function schoolVerdict(school: string): Verdict | null {
  return file.schools.find((s) => s.school === school) ?? null;
}

/** 이지선다 결말: 결말 id 덮어쓰기가 있으면 그것, 없으면 1위 결. */
export function endingVerdict(ending: string, school: string): Verdict | null {
  return file.endings.find((e) => e.ending === ending) ?? schoolVerdict(school);
}

/** 금지 표현: 여지 두기·수사·교훈조·질문·'~요'체·가운뎃점 나열. 따옴표 안(자주 듣는 말)은 검사하지 않는다. */
export const BANNED = ["수 있다", "수도", "지도", "경향", "편이다", "것 같", "?", "·", "당신만의", "여정", "특별한", "진정한", "언제나", "결국엔", "마치", "처럼"];

/** 콘텐츠 검사: 결 7개 모두·결말 id 있음·문장 끝 '다.'·금지 표현·길이. */
export function verdictProblems(raw: unknown, schoolIds: string[], endingIds: string[]): string[] {
  const parsed = verdictFileSchema.safeParse(raw);
  if (!parsed.success) return [`school-verdict.json: ${parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`];
  const f = parsed.data;
  const errors: string[] = [];
  for (const id of schoolIds) if (!f.schools.some((s) => s.school === id)) errors.push(`단정 문장: 결 ${id} 없음`);
  for (const s of f.schools) if (!schoolIds.includes(s.school)) errors.push(`단정 문장: 없는 결 ${s.school}`);
  for (const e of f.endings) if (!endingIds.includes(e.ending)) errors.push(`단정 문장: 없는 결말 ${e.ending}`);
  const all = [...f.schools.map((s) => ({ id: s.school, v: s as Verdict })), ...f.endings.map((e) => ({ id: e.ending, v: e as Verdict }))];
  for (const { id, v } of all) {
    for (const t of [v.verdict, ...v.scenes, v.twoSides]) {
      if (!t.endsWith("다.")) errors.push(`단정 문장 ${id}: '다.'로 끝나지 않음: ${t}`);
      for (const b of BANNED) if (t.includes(b)) errors.push(`단정 문장 ${id}: 금지 표현 '${b}': ${t}`);
      if (/요\.$|니다\.$/.test(t)) errors.push(`단정 문장 ${id}: 한다체가 아님: ${t}`);
    }
    if (!v.twoSides.startsWith("겉으론 ") || !v.twoSides.includes(", 속으론 ")) errors.push(`단정 문장 ${id}: 겉과 속 틀('겉으론 ~, 속으론 ~') 아님`);
    for (const h of v.heard) if (h.includes("·") || /[“”"]/.test(h)) errors.push(`단정 문장 ${id}: 자주 듣는 말은 따옴표 없이 말만: ${h}`);
    if (v.headline && /형$/.test(v.headline)) errors.push(`단정 문장 ${id}: headline에 새 '○○형'을 만들지 않는다`);
  }
  return errors;
}
