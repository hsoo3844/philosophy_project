import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import { answersParam, decodeAnswers, encodeAnswers, isComplete, resultHash } from "./answers";

const { test } = loadContent();

describe("결과 링크 답 인코딩", () => {
  it("문항 순서대로 잇고, 되돌리면 같은 답", () => {
    const answers = { t3: "t3d", t1: "t1a", t2: "t2c" };
    const encoded = encodeAnswers(test, answers);
    expect(encoded).toBe("t1a.t2c.t3d");
    expect(decodeAnswers(test, encoded)).toEqual(answers);
  });

  it("해시로 주고받는다(서버·GA로 안 나감)", () => {
    const answers = { t1: "t1a", t2: "t2c", t3: "t3d" };
    const hash = resultHash(test, answers);
    expect(hash).toBe("#a=t1a.t2c.t3d");
    expect(decodeAnswers(test, answersParam(hash))).toEqual(answers);
    expect(answersParam("")).toBeNull();
  });

  it("잘못된 값은 null", () => {
    expect(decodeAnswers(test, null)).toBeNull();
    expect(decodeAnswers(test, "")).toBeNull();
    expect(decodeAnswers(test, "t1a.zzz")).toBeNull();
    expect(decodeAnswers(test, "t1a.t1b")).toBeNull();
    expect(decodeAnswers(test, "t1a..t2a")).toBeNull();
  });

  it("모든 문항에 답했는지", () => {
    const all = Object.fromEntries(test.questions.map((q) => [q.id, q.options[0].id]));
    expect(isComplete(test, all)).toBe(true);
    const missingOne = { ...all };
    delete missingOne[test.questions[0].id];
    expect(isComplete(test, missingOne)).toBe(false);
  });
});
