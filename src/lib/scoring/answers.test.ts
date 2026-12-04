import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import {
  cleanNickname,
  decodeAnswers,
  decodeCompact,
  encodeAnswers,
  encodeCompact,
  hasAnswerCode,
  isComplete,
  parseResultHash,
  resultHash,
} from "./answers";

const { test } = loadContent();
const all = Object.fromEntries(test.questions.map((q, i) => [q.id, q.options[(i * 3) % 4].id]));

const B62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
/** 문항마다 고른 선택지 번호(1부터)를 radix진수로 이어 62진수로(옛 판 링크 만들기용). */
function packDigits(digits: number[], radix: number) {
  let n = BigInt(0);
  for (let i = digits.length - 1; i >= 0; i--) n = n * BigInt(radix) + BigInt(digits[i]);
  let code = "";
  while (n > BigInt(0)) {
    code = B62[Number(n % BigInt(62))] + code;
    n /= BigInt(62);
  }
  return code;
}

describe("짧은 결과 링크(3판)", () => {
  it("모든 문항 답 + 한글 닉네임이 짧은 부호로, 되돌리면 같은 값", () => {
    const hash = resultHash(test, all, "민지");
    expect(hash.startsWith("#r=3")).toBe(true);
    expect(hash.length).toBeLessThanOrEqual(28); // 예전 형식은 약 150자
    expect(parseResultHash(test, hash)).toEqual({ answers: all, nickname: "민지" });
  });

  it("선택지 4개 모두(a~d)를 문항마다 되돌린다", () => {
    for (let k = 0; k < 4; k++) {
      const answers = Object.fromEntries(test.questions.map((q, i) => [q.id, q.options[(i + k) % 4].id]));
      expect(parseResultHash(test, resultHash(test, answers))?.answers).toEqual(answers);
    }
  });

  it("일부만 답한 3판 부호는 읽지 않는다(정상 링크는 늘 모든 문항에 답함)", () => {
    const partial = { t1: "t1a", t3: "t3d" };
    const hash = resultHash(test, partial);
    expect(parseResultHash(test, hash)).toBeNull();
    expect(hasAnswerCode(hash)).toBe(true); // → '다시 계산할 수 없어요'
    const allButLast = Object.fromEntries(Object.entries(all).slice(0, -1));
    expect(parseResultHash(test, resultHash(test, allButLast))).toBeNull();
  });

  it("잘린 링크는 길이와 상관없이 모두 거부한다(감사 4차: '#r=3F1fgKR'이 8문항 결과를 냈다)", () => {
    for (const nick of [null, "관세음"]) {
      for (const answers of [all, Object.fromEntries(test.questions.map((q) => [q.id, q.options[3].id])), Object.fromEntries(test.questions.map((q) => [q.id, q.options[0].id]))]) {
        const full = resultHash(test, answers, nick);
        const body = full.split(".")[0];
        // '#r=' 뒤를 한 글자씩 잘라 본다: 판만, 확인값 일부, 답 부호 일부
        for (let cut = 4; cut < body.length; cut++) {
          const hash = body.slice(0, cut);
          expect(parseResultHash(test, hash), hash).toBeNull();
          expect(hasAnswerCode(hash)).toBe(true);
        }
        expect(parseResultHash(test, full)?.answers).toEqual(answers);
      }
    }
    expect(parseResultHash(test, "#r=3F1fgKR")).toBeNull();
  });

  it("답 부호가 길면(덧붙은 글자) 거부한다", () => {
    const body = resultHash(test, all).slice(3);
    expect(decodeCompact(test, `${body}0`)).toBeNull();
    expect(decodeCompact(test, `${body}00`)).toBeNull();
  });

  it("옛 문항 세트의 1판(5진수)·2판(6진수) 링크는 다시 계산하지 않는다(null) — 답 코드는 있어서 '다시 계산할 수 없어요' 안내", () => {
    const digits = test.questions.map((_, i) => (i % 4) + 1);
    const v1 = `#r=1zz${packDigits(digits, 5)}`;
    const v2 = `#r=2${encodeCompact(test, all).slice(1, 3)}${packDigits(digits, 6)}`;
    for (const hash of [v1, v2, "#r=2ZZWWRKIOfiDm5"]) {
      expect(parseResultHash(test, hash)).toBeNull();
      expect(hasAnswerCode(hash)).toBe(true);
    }
  });

  it("3판이라도 확인값이 다르면(테스트 문항이 바뀜) 거부한다", () => {
    const code = encodeCompact(test, all);
    const changed = { questions: [...test.questions].reverse() };
    expect(decodeCompact(changed, code)).toBeNull();
    expect(decodeCompact(test, `3${code[1] === "0" ? "1" : "0"}${code.slice(2)}`)).toBeNull();
  });

  it("깨진 부호·빈 값은 null", () => {
    expect(parseResultHash(test, "")).toBeNull();
    expect(parseResultHash(test, "#r=")).toBeNull();
    expect(parseResultHash(test, "#r=9zzzz")).toBeNull();
    expect(parseResultHash(test, `#r=${encodeCompact(test, all)}!`)).toBeNull();
  });
});

describe("예전 형식(#a=…&n=…) 링크", () => {
  it("지금 문항 수만큼 모두 답한 링크는 읽는다", () => {
    const old = `#a=${encodeAnswers(test, all)}&n=${encodeURIComponent("민지")}`;
    expect(parseResultHash(test, old)).toEqual({ answers: all, nickname: "민지" });
  });

  it("문항 수가 다르면(옛 25문항 세트·일부만) 읽지 않는다 — 같은 id가 다른 문항을 가리키므로", () => {
    expect(parseResultHash(test, "#a=t1a.t2a.t3d&n=x")).toBeNull();
    const old25 = test.questions.slice(0, 25).map((q) => q.options[0].id).join(".");
    if (test.questions.length !== 25) expect(parseResultHash(test, `#a=${old25}`)).toBeNull();
    expect(parseResultHash(test, "#a=t1e")).toBeNull();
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

describe("hasAnswerCode", () => {
  it("r= 또는 a=가 있으면 true(풀 수 있든 없든), 없으면 false", () => {
    expect(hasAnswerCode("#r=2ZZWWRKIOfiDm5")).toBe(true);
    expect(hasAnswerCode("#a=t1a.t2b&n=x")).toBe(true);
    expect(hasAnswerCode("")).toBe(false);
    expect(hasAnswerCode("#r=")).toBe(false);
    expect(hasAnswerCode("#utm_source=x")).toBe(false);
  });

  it("확인값이 안 맞는 2판 링크는 풀리지 않지만 답 코드는 있다(감사 2차 12/3)", () => {
    const c = loadContent();
    expect(parseResultHash(c.test, "#r=2ZZWWRKIOfiDm5")).toBeNull();
    expect(hasAnswerCode("#r=2ZZWWRKIOfiDm5")).toBe(true);
  });
});
