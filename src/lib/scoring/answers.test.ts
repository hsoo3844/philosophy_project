import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import {
  cleanNickname,
  decodeAnswers,
  decodeCompact,
  encodeAnswers,
  encodeCompact,
  isComplete,
  parseResultHash,
  resultHash,
} from "./answers";

const { test } = loadContent();
const all = Object.fromEntries(test.questions.map((q, i) => [q.id, q.options[(i * 3) % 4].id]));

describe("짧은 결과 링크", () => {
  it("25문항 답 + 한글 닉네임이 짧은 부호로, 되돌리면 같은 값", () => {
    const hash = resultHash(test, all, "민지");
    expect(hash.length).toBeLessThanOrEqual(26); // 예전 형식은 약 150자
    expect(parseResultHash(test, hash)).toEqual({ answers: all, nickname: "민지" });
  });

  it("일부만 답했거나 닉네임이 없어도 되돌린다", () => {
    const partial = { t1: "t1a", t3: "t3d" };
    expect(parseResultHash(test, resultHash(test, partial))).toEqual({ answers: partial, nickname: null });
  });

  it("예전 형식(#a=…&n=…) 링크도 계속 열린다", () => {
    const old = `#a=${encodeAnswers(test, all)}&n=${encodeURIComponent("민지")}`;
    expect(parseResultHash(test, old)).toEqual({ answers: all, nickname: "민지" });
  });

  it("테스트 문항이 바뀌면 옛 짧은 링크를 엉뚱한 답으로 읽지 않고 거부한다", () => {
    const code = encodeCompact(test, all);
    const changed = { questions: [...test.questions].reverse() };
    expect(decodeCompact(changed, code)).toBeNull();
  });

  it("깨진 부호·빈 값은 null", () => {
    expect(parseResultHash(test, "")).toBeNull();
    expect(parseResultHash(test, "#r=")).toBeNull();
    expect(parseResultHash(test, "#r=9zzzz")).toBeNull();
    expect(parseResultHash(test, `#r=${encodeCompact(test, all)}!`)).toBeNull();
  });
});

describe("답 인코딩(예전 형식)", () => {
  it("문항 순서대로 잇고, 되돌리면 같은 답", () => {
    const answers = { t3: "t3d", t1: "t1a", t2: "t2c" };
    const encoded = encodeAnswers(test, answers);
    expect(encoded).toBe("t1a.t2c.t3d");
    expect(decodeAnswers(test, encoded)).toEqual(answers);
  });

  it("닉네임은 12자까지, 제어 문자는 지운다", () => {
    expect(cleanNickname("가나다라마바사아자차카타파하")).toBe("가나다라마바사아자차카타");
    expect(cleanNickname("민\u0000지\n")).toBe("민지");
    expect(cleanNickname("   ")).toBeNull();
  });

  it("잘못된 값은 null", () => {
    expect(decodeAnswers(test, null)).toBeNull();
    expect(decodeAnswers(test, "")).toBeNull();
    expect(decodeAnswers(test, "t1a.zzz")).toBeNull();
    expect(decodeAnswers(test, "t1a.t1b")).toBeNull();
    expect(decodeAnswers(test, "t1a..t2a")).toBeNull();
  });

  it("모든 문항에 답했는지", () => {
    expect(isComplete(test, all)).toBe(true);
    const missingOne = { ...all };
    delete missingOne[test.questions[0].id];
    expect(isComplete(test, missingOne)).toBe(false);
  });
});
