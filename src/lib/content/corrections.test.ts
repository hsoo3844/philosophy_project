import { describe, expect, it } from "vitest";
import { cardCorrections, correctionsSchema, type Correction } from "./corrections";
import { correctionTarget, loadCorrections, validateCorrections, visibleCorrections } from "./corrections-data";
import { loadContent } from "./load";

const c = loadContent();
const approved = c.cards.find((x) => x.status === "approved")!;
const draft = c.cards.find((x) => x.status !== "approved");
const fix = (over: Partial<Correction> & Pick<Correction, "target">): Correction => ({
  date: "2026-12-03",
  kinds: ["original"],
  summary: "원문에 빠진 글자를 넣었습니다.",
  reason: "verification",
  ...over,
});

describe("정정 기록", () => {
  it("content/corrections.json이 스키마·콘텐츠 검사를 통과한다", () => {
    const list = loadCorrections();
    expect(list.length).toBeGreaterThan(0);
    expect(validateCorrections(c, list)).toEqual([]);
  });

  it("스키마: 모르는 '무엇을'·이유, 긴 요약, 내부 필드(PR 번호 등)는 거부", () => {
    const ok = fix({ target: { type: "card", id: approved.id } });
    expect(correctionsSchema.safeParse([ok]).success).toBe(true);
    expect(correctionsSchema.safeParse([{ ...ok, kinds: ["typo"] }]).success).toBe(false);
    expect(correctionsSchema.safeParse([{ ...ok, reason: "pr" }]).success).toBe(false);
    expect(correctionsSchema.safeParse([{ ...ok, summary: "가".repeat(161) }]).success).toBe(false);
    expect(correctionsSchema.safeParse([{ ...ok, pr: 73 }]).success).toBe(false);
  });

  it("검사: 없는 대상·앞날 날짜·겹친 항목은 오류", () => {
    const errors = validateCorrections(
      c,
      [
        fix({ target: { type: "card", id: "no-such-card" } }),
        fix({ target: { type: "philosopher", id: "kant" }, date: "2099-01-01" }),
        fix({ target: { type: "philosopher", id: "kant" }, kinds: ["original", "original"] }),
      ],
      "2026-12-03",
    );
    expect(errors).toHaveLength(3);
  });

  it("공개 대상만 보이고 최신순(같은 날은 파일 순서)", () => {
    const list = [
      fix({ target: { type: "card", id: approved.id }, date: "2026-12-01", summary: "a" }),
      ...(draft ? [fix({ target: { type: "card", id: draft.id }, summary: "초안" })] : []),
      fix({ target: { type: "card", id: approved.id }, date: "2026-12-03", summary: "b" }),
      fix({ target: { type: "question", id: approved.question }, date: "2026-12-03", summary: "c" }),
    ];
    expect(visibleCorrections(c, list, false).map((x) => x.summary)).toEqual(["b", "c", "a"]);
    if (draft) expect(visibleCorrections(c, list, true).map((x) => x.summary)).toContain("초안");
  });

  it("카드별로 모으고(대상 빼고), 대상 링크는 카드 딥링크", () => {
    const x = fix({ target: { type: "card", id: approved.id } });
    expect(cardCorrections([x], [approved.id])).toEqual({ [approved.id]: [{ date: x.date, kinds: x.kinds, summary: x.summary, reason: x.reason }] });
    expect(cardCorrections([x], ["other"])).toEqual({});
    expect(correctionTarget(c, x).href).toBe(`/q/${approved.question}/#${approved.id}`);
    expect(correctionTarget(c, fix({ target: { type: "philosopher", id: "kant" } }))).toEqual({ href: "/philosophers/kant/", label: "칸트 페이지" });
  });
});
