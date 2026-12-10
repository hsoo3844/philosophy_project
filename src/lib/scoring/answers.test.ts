import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import { resultCandidates } from "@/lib/content/data";
import { LEGACY_ORDER_V3 } from "./legacy-order-v3";
import { LEGACY_ORDER_V4 } from "./legacy-order-v4";
import { expectedPercents, rankPeople } from "./people";
import { scoreTest } from "./score";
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

describe("짧은 결과 링크(5판, 29문항)", () => {
  it("모든 문항 답 + 한글 닉네임이 짧은 부호로, 되돌리면 같은 값", () => {
    const hash = resultHash(test, all, "민지");
    expect(hash.startsWith("#r=5")).toBe(true);
    expect(hash.length).toBeLessThanOrEqual(28); // 예전 형식은 약 150자
    expect(parseResultHash(test, hash)).toEqual({ answers: all, nickname: "민지" });
  });

  it("선택지 4개 모두(a~d)를 문항마다 되돌린다", () => {
    for (let k = 0; k < 4; k++) {
      const answers = Object.fromEntries(test.questions.map((q, i) => [q.id, q.options[(i + k) % 4].id]));
      expect(parseResultHash(test, resultHash(test, answers))?.answers).toEqual(answers);
    }
  });

  it("일부만 답한 부호는 읽지 않는다(정상 링크는 늘 모든 문항에 답함)", () => {
    const partial = { t1: "t1a", t3: "t3d" };
    const hash = resultHash(test, partial);
    expect(parseResultHash(test, hash)).toBeNull();
    expect(hasAnswerCode(hash)).toBe(true); // → '다시 계산할 수 없어요'
    const allButFirst = Object.fromEntries(Object.entries(all).slice(1)); // 마지막(t29)만 빠진 답은 옛 28문항 세트라 읽힌다(아래 호환 절)
    expect(parseResultHash(test, resultHash(test, allButFirst))).toBeNull();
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

  it("5판이라도 확인값이 다르면(테스트 문항이 바뀜) 거부한다", () => {
    const code = encodeCompact(test, all);
    const changed = { questions: [...test.questions].reverse() };
    expect(decodeCompact(changed, code)).toBeNull();
    expect(decodeCompact(test, `5${code[1] === "0" ? "1" : "0"}${code.slice(2)}`)).toBeNull();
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

// ── 옛 링크 호환: 3판(섞기 전 순서)·4판(섞은 뒤 순서)은 29번째 문항(t29)을 더하기 전 28문항 세트로 읽는다(2026-12-04) ──
const content = loadContent();
const { schools } = content;
const candidates = resultCandidates(content, false);
const LEGACY_IDS = Object.keys(LEGACY_ORDER_V4);
/** 29번째 문항을 더하기 전 테스트(28문항, 그때 화면 순서). */
const test28 = { ...test, questions: LEGACY_IDS.map((id) => test.questions.find((q) => q.id === id)!) };
let seed = 7;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const randomFor = (t: typeof test) => Object.fromEntries(t.questions.map((q) => [q.id, q.options[Math.floor(rnd() * q.options.length)].id]));
/** 결과 화면이 보여 주는 값 전부: 계열 점수·비율·근거 답·평균선·닮은 순서. */
const outcome = (t: typeof test, a: Record<string, string>) => {
  const r = scoreTest(t, schools, a);
  return { r, avg: expectedPercents(t, schools, r), people: rankPeople(r, t, schools, candidates) };
};

describe("옛 링크 호환(3판·4판 = 28문항 세트)", () => {
  it("4판 순서표 = 28문항의 지금 화면 순서(문항을 더해도 앞 28문항은 그대로), 3판 순서표는 섞기 전(a,b,c,d)", () => {
    expect(LEGACY_IDS).toEqual(test.questions.slice(0, 28).map((q) => q.id));
    for (const q of test28.questions) {
      expect(q.options.map((o) => o.id)).toEqual([...LEGACY_ORDER_V4[q.id]]);
      expect([...LEGACY_ORDER_V3[q.id]]).toEqual(q.options.map((o) => o.id).sort());
    }
    expect(test.questions.length).toBe(29);
  });

  it("29번째 문항을 더하기 전(main 28문항) 배포 코드로 만든 실제 3·4판 링크 → 같은 철학자·같은 닮음 점수", () => {
    // 2026-12-04 main(28문항)의 answers.ts·test.json으로 만든 값. top·sim은 그때 결과 화면의 1위와 닮음 점수.
    const fixtures = [
      { v4: "4oFOPNrt14crF8", v3: "3F1KhX67G1s7os", top: "sigmund-freud", sim: 88, nick: null },
      { v4: "4oFFxj0AbmehAd.66-87KeA", v3: "3F1bxKez6xhiT9", top: "zhuangzi", sim: 81, nick: "민지" },
      { v4: "4oFQGlmAy3KdKk", v3: "3F1QFoNIgx1WWa", top: "sigmund-freud", sim: 77, nick: null },
      { v4: "4oFU4jRVjyoawZ.66-87KeA", v3: "3F1Eh1Oc72bqnb", top: "seneca", sim: 86, nick: "민지" },
    ];
    for (const f of fixtures) {
      const a4 = parseResultHash(test, `#r=${f.v4}`);
      const a3 = parseResultHash(test, `#r=${f.v3}`);
      expect(a4?.nickname).toBe(f.nick);
      expect(a3?.answers).toEqual(a4?.answers);
      expect(Object.keys(a4!.answers).sort()).toEqual([...LEGACY_IDS].sort()); // t29 답 없음
      expect(outcome(test, a4!.answers).people[0]).toEqual({ id: f.top, similarity: f.sim });
    }
  });

  it("무작위 28문항 답 1,000개: 3·4판 링크를 29문항 테스트로 읽은 결과 == 28문항 테스트로 계산한 결과(점수·비율·근거·평균선·닮은 순서 모두)", () => {
    for (let i = 0; i < 1000; i++) {
      const a = randomFor(test28);
      for (const code of [encodeCompact(test28, a, null, "3"), encodeCompact(test28, a, null, "4")]) {
        const read = decodeCompact(test, code)!.answers;
        expect(read).toEqual(a);
        expect(outcome(test, read)).toEqual(outcome(test28, a));
      }
    }
  }, 20_000); // 다른 빌드·브라우저와 겹치면 기본 5초를 넘음(12/8)

  it("28문항 답의 결과를 다시 링크로 만들면 4판(옛 세트로 읽힘), 29문항 답이면 5판", () => {
    const a = randomFor(test28);
    expect(resultHash(test, a, "민지").startsWith("#r=4")).toBe(true);
    expect(parseResultHash(test, resultHash(test, a, "민지"))).toEqual({ answers: a, nickname: "민지" });
    expect(encodeCompact(test, a)).toBe(encodeCompact(test28, a, null, "4"));
    const full = randomFor(test);
    expect(resultHash(test, full).startsWith("#r=5")).toBe(true);
    expect(parseResultHash(test, resultHash(test, full))?.answers).toEqual(full);
  });

  it("t29만 빠진 5판·일부만 답한 4판은 거부", () => {
    const a = randomFor(test28);
    expect(decodeCompact(test, encodeCompact(test, a, null, "5"))).toBeNull();
    const missing = { ...a };
    delete missing.t1;
    expect(decodeCompact(test, encodeCompact(test28, missing, null, "4"))).toBeNull();
  });

  it("잘린 3·4판 링크는 모두 거부", () => {
    const a = randomFor(test28);
    for (const code of [encodeCompact(test28, a, null, "3"), encodeCompact(test28, a, null, "4")]) {
      for (let cut = 1; cut < code.length; cut++) expect(decodeCompact(test, code.slice(0, cut)), code.slice(0, cut)).toBeNull();
    }
  });

  it("섞기 전 배포에서 손으로 만든 3판 부호(자리 = a,b,c,d)를 같은 선지로 읽는다", () => {
    let h = 5381;
    for (const id of LEGACY_IDS) for (const x of [id, ...LEGACY_ORDER_V3[id]]) for (const ch of x) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
    const v = h % (62 * 62);
    const code = `3${B62[Math.floor(v / 62)] + B62[v % 62]}${packDigits(LEGACY_IDS.map(() => 2), 5)}`;
    expect(decodeCompact(test, code)!.answers).toEqual(Object.fromEntries(LEGACY_IDS.map((id) => [id, `${id}b`])));
  });

  it("예전 형식 #a=: 28문항 모두(옛 링크) 또는 29문항 모두면 읽고, 결과는 28문항 때와 같다", () => {
    const a = randomFor(test28);
    const read = parseResultHash(test, `#a=${encodeAnswers(test, a)}`)!.answers;
    expect(read).toEqual(a);
    expect(outcome(test, read)).toEqual(outcome(test28, a));
    const partial = Object.fromEntries(Object.entries(a).slice(1));
    expect(parseResultHash(test, `#a=${encodeAnswers(test, partial)}`)).toBeNull();
  });
});
