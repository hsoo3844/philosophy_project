import { describe, expect, it } from "vitest";
import data from "../../../content/school-verdict.json";
import schools from "../../../content/schools.json";
import quick from "../../../content/quick-test.json";
import { BANNED, VERDICT_MAX, endingVerdict, schoolVerdict, verdictProblems } from "./verdict";

const schoolIds = schools.map((s) => s.id);
const endingIds = quick.endings.map((e) => e.id);

describe("결과 단정 문장(content/school-verdict.json)", () => {
  it("콘텐츠 검사 통과: 결 7개 모두, 따옴표 밖 문장은 '다.'로 끝남, 금지 표현 없음, 40자 이하", () => {
    expect(verdictProblems(data, schoolIds, endingIds)).toEqual([]);
    expect(data.schools).toHaveLength(schoolIds.length);
  });

  it("문장마다 직접 다시 확인: 끝·금지어·길이", () => {
    const all = [...data.schools, ...data.endings].flatMap((v) => [v.verdict, ...v.scenes, v.twoSides]);
    for (const t of all) {
      expect(t.endsWith("다.")).toBe(true);
      expect(t.length).toBeLessThanOrEqual(VERDICT_MAX);
      for (const b of BANNED) expect(t).not.toContain(b);
    }
  });

  it("정의 문장은 그 결의 별명(persona)으로 시작한다", () => {
    for (const s of schools) expect(schoolVerdict(s.id)!.verdict.startsWith(`${s.persona}은 `)).toBe(true);
  });

  it("검사가 틀린 문장을 잡는다", () => {
    const bad = structuredClone(data);
    bad.schools[0].scenes[0] = "화를 참는 편이다";
    bad.schools[1].verdict = "소박형은 작은 기쁨을 즐길 수 있다.";
    bad.schools.pop();
    const errs = verdictProblems(bad, schoolIds, endingIds);
    expect(errs.some((e) => e.includes("'다.'로 끝나지 않음"))).toBe(true);
    expect(errs.some((e) => e.includes("'수 있다'"))).toBe(true);
    expect(errs.some((e) => e.includes("결 community 없음"))).toBe(true);
  });

  it("결말 덮어쓰기: h-rainbow만 자기 문장, 나머지는 1위 결", () => {
    expect(endingVerdict("h-rainbow", "stoic")!.headline).toBe("일곱 결이 고른 사람");
    expect(endingVerdict("mix-stoic", "stoic")).toBe(schoolVerdict("stoic"));
  });
});
