import { LEGACY_ORDER_V3 } from "./legacy-order-v3";
import { LEGACY_ORDER_V4 } from "./legacy-order-v4";
import type { Test } from "@/lib/content/schema";
import type { Answers } from "./score";

/**
 * 결과 링크의 `#a=` 값(해시). 해시는 서버·GA로 전송되지 않아 답이 밖으로 나가지 않는다.
 * 고른 선택지 id를 문항 순서대로 점(.)으로 잇는다. 예: `t1a.t2c.t3d`.
 * 선택지 id는 테스트 전체에서 겹치지 않으므로 문항 id 없이도 되돌릴 수 있다.
 */
export function encodeAnswers(test: Test, answers: Answers): string {
  return test.questions
    .filter((q) => answers[q.id])
    .map((q) => answers[q.id])
    .join(".");
}

/**
 * `#a=` 값을 답으로 되돌린다. 모르는 선택지, 한 문항에 두 답, 빈 값이면 null(결과를 만들지 않는다).
 * requireAll: 모든 문항에 답이 있어야만 읽는다(옛 링크 판별용, parseResultHash 참고).
 */
export function decodeAnswers(test: Test, value: string | null | undefined, requireAll = false): Answers | null {
  if (!value) return null;
  const answers: Answers = {};
  for (const optionId of value.split(".")) {
    const q = test.questions.find((x) => x.options.some((o) => o.id === optionId));
    if (!q || answers[q.id]) return null;
    answers[q.id] = optionId;
  }
  if (requireAll && Object.keys(answers).length !== test.questions.length) return null;
  return Object.keys(answers).length > 0 ? answers : null;
}

/** 모든 문항에 답했는지. 결과 화면은 다 답한 경우만 정식 결과로 보여준다. */
export function isComplete(test: Test, answers: Answers) {
  return test.questions.every((q) => answers[q.id]);
}

/** 닉네임 최대 글자 수. */
export const NICKNAME_MAX = 12;

/** 닉네임 정리: 앞뒤 공백·제어 문자를 지우고 12자까지. 비면 null. */
export function cleanNickname(value: string | null | undefined): string | null {
  const v =(value ?? "").replace(/[\u0000-\u001f\u007f]/g, "").trim();
  return v ? Array.from(v).slice(0, NICKNAME_MAX).join("") : null;
}

// ── 짧은 결과 링크(사용자 요청 2026-12-02: "링크 결과 복사하면 url이 너무 길다") ──
// 형식: #r=<판>(1자)<테스트 확인용>(2자)<답 부호>[.<닉네임 부호>]
//  · 답 부호: 문항마다 0(답 안 함)·1~4(고른 선택지 순서)를 5진수로 이어 62진수로 적는다. 28문항이면 약 11자.
//  · 판: 1(25문항 × 선택지 4개)·2(25문항 × 선택지 5개)는 옛 문항 세트다. 3판(2026-12-03, 선지 4개로 전면 재작성)부터
//    문항이 전부 바뀌어 1·2판 링크는 다시 계산할 수 없다 → 읽지 않는다(결과 화면이 '다시 계산할 수 없어요' 안내).
//  · 4판(2026-12-04): 선지 화면 순서를 한 번 섞어 고정했다(scripts/shuffle-test-options.ts). 부호는 '선지의 자리'라
//    3판 링크는 섞기 전 순서표(legacy-order-v3.ts)로 읽어 같은 선지 id → 같은 결과가 되게 하고, 새 링크는 4판(새 순서).
//  · 5판(2026-12-04): 29번째 문항(t29)을 더했다. 3·4판은 더하기 전 28문항 세트(legacy-order-v4.ts의 문항)로 계속 읽는다.
//    t29 답이 없는 채로 점수를 내는데, 점수·닮은 사람 계산은 답한 문항만 보므로(score.ts, people.ts의 expectedTotals)
//    더하기 전과 결과가 같다. 그런 결과를 다시 링크로 만들 때도 4판으로 적는다(versionFor).
//  · 테스트 확인용 2자: 문항·선택지 id로 만든 해시. 나중에 문항이 바뀌면 옛 링크를 엉뚱한 답으로 읽지 않고 거부한다.
//  · 닉네임 부호: UTF-8을 base64url로(한글 2자 = 8자). 퍼센트 인코딩(%EB%AF%BC…)보다 훨씬 짧다.
// 해시는 서버·통계로 전송되지 않는다. 닉네임은 링크를 받은 사람에게도 보인다.

const B62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const LINK_VERSION = "5";
/** 지금 읽을 수 있는 판과 진법. 선택지 수 + 1(답 안 함). */
const RADIX: Record<string, number> = { "3": 5, "4": 5, "5": 5 };

type TestQuestion = Test["questions"][number];
/** 판마다 부호의 '자리'가 가리키는 선지 id 순서. 5판 = 지금 화면 순서, 4판 = 섞은 뒤 28문항 순서, 3판 = 섞기 전 순서. */
const currentOrder = (q: TestQuestion): readonly string[] => q.options.map((o) => o.id);
const ORDER: Record<string, (q: TestQuestion) => readonly string[]> = {
  "3": (q) => LEGACY_ORDER_V3[q.id] ?? q.options.map((o) => o.id).sort(),
  "4": (q) => LEGACY_ORDER_V4[q.id] ?? currentOrder(q),
  "5": currentOrder,
};

/** 29번째 문항을 더하기 전 28문항 id(3·4판의 문항 세트). */
const LEGACY_QUESTION_IDS: readonly string[] = Object.keys(LEGACY_ORDER_V4);

/**
 * 판마다 부호가 담은 문항 세트. 3·4판 = 28문항(지금 테스트에서 그 문항만, 그 순서로), 5판 = 지금 전 문항.
 * 옛 문항이 하나라도 없으면 null(그 판은 읽을 수 없음).
 */
function questionSet(test: Test, version: string): Test | null {
  if (version !== "3" && version !== "4") return test;
  const qs = LEGACY_QUESTION_IDS.map((id) => test.questions.find((q) => q.id === id));
  return qs.every(Boolean) ? { ...test, questions: qs as TestQuestion[] } : null;
}

/** 답한 문항이 정확히 이 문항 세트인지. */
const answersExactly = (ids: readonly string[], answers: Answers) =>
  Object.keys(answers).length === ids.length && ids.every((id) => answers[id]);

/**
 * 이 답을 어느 판으로 적을지. 지금 문항 모두에 답함 → 5판. 29번째 문항을 더하기 전 28문항만 답함(옛 3·4판 링크로 연 결과) → 4판.
 * 5판으로 적으면 t29 자리가 비어 '모두 답함' 검사에서 거부되므로, 그 결과를 다시 공유·이동할 때도 옛 세트로 읽히게 한다.
 */
function versionFor(test: Test, answers: Answers): string {
  if (answersExactly(test.questions.map((q) => q.id), answers)) return LINK_VERSION;
  if (questionSet(test, "4") && answersExactly(LEGACY_QUESTION_IDS, answers)) return "4";
  return LINK_VERSION;
}

function toB62(n: bigint): string {
  if (n === BigInt(0)) return "0";
  let out = "";
  const base = BigInt(62);
  while (n > BigInt(0)) {
    out = B62[Number(n % base)] + out;
    n /= base;
  }
  return out;
}

function fromB62(text: string): bigint | null {
  let n = BigInt(0);
  for (const ch of text) {
    const d = B62.indexOf(ch);
    if (d < 0) return null;
    n = n * BigInt(62) + BigInt(d);
  }
  return n;
}

/** 테스트 구성(문항·선택지 id와 순서) 확인용 2자. order: 그 판의 선지 순서(기본 = 지금 화면 순서). */
export function testSignature(test: Test, order: (q: TestQuestion) => readonly string[] = currentOrder): string {
  let h = 5381;
  for (const q of test.questions) for (const id of [q.id, ...order(q)]) {
    for (const ch of id) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
  }
  const v = h % (62 * 62);
  return B62[Math.floor(v / 62)] + B62[v % 62];
}

function b64url(text: string) {
  const bytes = new TextEncoder().encode(text);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function unb64url(code: string): string | null {
  try {
    const bin = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

/** 모든 문항에 답했을 때 답 부호(62진수)의 최소·최대 길이. 모두 첫 선택지 ~ 모두 마지막 선택지. */
function codeLengthRange(test: Test, version: string): [number, number] {
  const radix = BigInt(RADIX[version]);
  let lo = BigInt(0);
  let hi = BigInt(0);
  for (let i = test.questions.length - 1; i >= 0; i--) {
    lo = lo * radix + BigInt(1);
    hi = hi * radix + BigInt(test.questions[i].options.length);
  }
  return [toB62(lo).length, toB62(hi).length];
}

/**
 * 답(+닉네임)을 짧은 부호로. version 기본 = 답한 문항에 맞는 판(versionFor: 지금 전 문항이면 5판, 옛 28문항이면 4판).
 * 테스트에서 옛 판 링크를 만들 때만 직접 준다.
 */
export function encodeCompact(
  fullTest: Test,
  answers: Answers,
  nickname?: string | null,
  version: string = versionFor(fullTest, answers),
): string {
  const test = questionSet(fullTest, version);
  if (!test) throw new Error(`${version}판 문항 세트가 없다`);
  let n = BigInt(0);
  const radix = BigInt(RADIX[version]);
  if (test.questions.some((q) => q.options.length >= Number(radix))) throw new Error("선택지가 링크 진법보다 많다");
  const order = ORDER[version];
  for (let i = test.questions.length - 1; i >= 0; i--) {
    const q = test.questions[i];
    const idx = order(q).indexOf(answers[q.id]);
    n = n * radix + BigInt(idx + 1); // 답 안 함 = 0
  }
  const nick = cleanNickname(nickname);
  return `${version}${testSignature(test, order)}${toB62(n)}${nick ? `.${b64url(nick)}` : ""}`;
}

/** 짧은 부호를 답·닉네임으로. 판·테스트 확인용이 안 맞거나, 깨졌거나, 모든 문항의 답이 아니면(잘린 링크) null. */
export function decodeCompact(fullTest: Test, code: string): { answers: Answers; nickname: string | null } | null {
  const [body, nickCode] = code.split(".");
  const version = body?.[0];
  if (!body || !(version in RADIX)) return null;
  // 3·4판은 29번째 문항을 더하기 전 28문항으로 읽는다(그 결과는 t29 답 없이 계산되고, 더하기 전과 같다).
  const test = questionSet(fullTest, version);
  if (!test) return null;
  const order = ORDER[version];
  if (body.slice(1, 3) !== testSignature(test, order)) return null;
  // 정상 링크는 그 판의 모든 문항에 답한다(테스트는 끝까지 답해야 결과로 간다). 답 부호 길이가 '모두 답함'의 범위 밖이면
  // 잘린 링크다(감사 4차: 앞부분만 남은 링크가 일부 문항으로 엉뚱한 결과를 냈다).
  const digits = body.slice(3);
  const [minLen, maxLen] = codeLengthRange(test, version);
  if (digits.length < minLen || digits.length > maxLen) return null;
  let n = fromB62(digits);
  if (n === null) return null;
  const answers: Answers = {};
  const radix = BigInt(RADIX[version]);
  for (const q of test.questions) {
    const d = Number(n % radix);
    n /= radix;
    if (d > 0) {
      const id = order(q)[d - 1];
      if (!id || !q.options.some((o) => o.id === id)) return null;
      answers[q.id] = id;
    }
  }
  if (n !== BigInt(0) || Object.keys(answers).length !== test.questions.length) return null;
  const nickname = nickCode ? cleanNickname(unb64url(nickCode)) : null;
  return { answers, nickname };
}

/** 결과 링크 주소의 해시 부분(짧은 형식). resultHash(test, answers, "민지") → "#r=5Ab3x9Kq…"(옛 28문항 답이면 4판) */
export function resultHash(test: Test, answers: Answers, nickname?: string | null) {
  return `#r=${encodeCompact(test, answers, nickname)}`;
}

/**
 * location.hash에서 답·닉네임을 꺼낸다. 짧은 형식(#r=)과 예전 형식(#a=…&n=…) 모두 읽는다.
 * 예전 형식은 문항 id(t1a…)만 담고 테스트 확인값이 없다. 3판에서 같은 id가 다른 문항을 가리키므로,
 * 지금 문항 모두, 또는 29번째 문항을 더하기 전 28문항 모두에 답한 링크만 읽는다(그 밖은 옛 세트·잘림 → 풀 수 없는 링크).
 */
export function parseResultHash(test: Test, hash: string): { answers: Answers; nickname: string | null } | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const r = params.get("r");
  if (r) return decodeCompact(test, r);
  const read = decodeAnswers(test, params.get("a"));
  const answers =
    read && (answersExactly(test.questions.map((q) => q.id), read) || answersExactly(LEGACY_QUESTION_IDS, read)) ? read : null;
  return answers ? { answers, nickname: cleanNickname(params.get("n")) } : null;
}

/**
 * 주소 해시에 답 코드가 들어 있는지(값이 비어 있지 않은 r= 또는 a=).
 * parseResultHash가 null인데 이것이 true면 '답이 없는 링크'가 아니라 '풀 수 없는 링크'(테스트가 바뀜·잘림)다.
 */
export function hasAnswerCode(hash: string): boolean {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  return Boolean(params.get("r") || params.get("a"));
}
