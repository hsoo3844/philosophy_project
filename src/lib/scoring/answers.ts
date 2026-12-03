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

/** `#a=` 값을 답으로 되돌린다. 모르는 선택지, 한 문항에 두 답, 빈 값이면 null(결과를 만들지 않는다). */
export function decodeAnswers(test: Test, value: string | null | undefined): Answers | null {
  if (!value) return null;
  const answers: Answers = {};
  for (const optionId of value.split(".")) {
    const q = test.questions.find((x) => x.options.some((o) => o.id === optionId));
    if (!q || answers[q.id]) return null;
    answers[q.id] = optionId;
  }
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
//  · 답 부호: 문항마다 0(답 안 함)·1~5(고른 선택지 순서)를 6진수로 이어 62진수로 적는다. 25문항이면 약 11자.
//    (1판은 선택지 4개라 5진수였다. 선택지 a~d는 그대로라 1판 링크도 계속 읽는다.)
//  · 테스트 확인용 2자: 문항·선택지 id로 만든 해시. 나중에 문항이 바뀌면 옛 링크를 엉뚱한 답으로 읽지 않고 거부한다.
//  · 닉네임 부호: UTF-8을 base64url로(한글 2자 = 8자). 퍼센트 인코딩(%EB%AF%BC…)보다 훨씬 짧다.
// 해시는 서버·통계로 전송되지 않는다. 닉네임은 링크를 받은 사람에게도 보인다.

const B62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const LINK_VERSION = "2";
const RADIX: Record<string, number> = { "1": 5, "2": 6 };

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

/** 테스트 구성(문항·선택지 id와 순서) 확인용 2자. */
export function testSignature(test: Test): string {
  let h = 5381;
  for (const q of test.questions) for (const id of [q.id, ...q.options.map((o) => o.id)]) {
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

/** 답(+닉네임)을 짧은 부호로. */
export function encodeCompact(test: Test, answers: Answers, nickname?: string | null): string {
  let n = BigInt(0);
  const radix = BigInt(RADIX[LINK_VERSION]);
  for (let i = test.questions.length - 1; i >= 0; i--) {
    const q = test.questions[i];
    const idx = q.options.findIndex((o) => o.id === answers[q.id]);
    n = n * radix + BigInt(idx + 1); // 답 안 함 = 0
  }
  const nick = cleanNickname(nickname);
  return `${LINK_VERSION}${testSignature(test)}${toB62(n)}${nick ? `.${b64url(nick)}` : ""}`;
}

/** 짧은 부호를 답·닉네임으로. 판·테스트 확인용이 안 맞거나 깨졌으면 null. */
export function decodeCompact(test: Test, code: string): { answers: Answers; nickname: string | null } | null {
  const [body, nickCode] = code.split(".");
  const version = body?.[0];
  if (!body || !(version in RADIX)) return null;
  // 2판은 테스트 확인용을 맞춰 본다. 1판은 그때의 확인용을 알 수 없지만, 선택지 a~d가 그대로라 읽을 수 있다.
  if (version === LINK_VERSION && body.slice(1, 3) !== testSignature(test)) return null;
  let n = fromB62(body.slice(3));
  if (n === null || body.length < 4) return null;
  const answers: Answers = {};
  const radix = BigInt(RADIX[version]);
  for (const q of test.questions) {
    const d = Number(n % radix);
    n /= radix;
    if (d > 0) {
      const option = q.options[d - 1];
      if (!option) return null;
      answers[q.id] = option.id;
    }
  }
  if (n !== BigInt(0) || Object.keys(answers).length === 0) return null;
  const nickname = nickCode ? cleanNickname(unb64url(nickCode)) : null;
  return { answers, nickname };
}

/** 결과 링크 주소의 해시 부분(짧은 형식). resultHash(test, answers, "민지") → "#r=1Ab3x9Kq…" */
export function resultHash(test: Test, answers: Answers, nickname?: string | null) {
  return `#r=${encodeCompact(test, answers, nickname)}`;
}

/** location.hash에서 답·닉네임을 꺼낸다. 짧은 형식(#r=)과 예전 형식(#a=…&n=…) 모두 읽는다. */
export function parseResultHash(test: Test, hash: string): { answers: Answers; nickname: string | null } | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const r = params.get("r");
  if (r) return decodeCompact(test, r);
  const answers = decodeAnswers(test, params.get("a"));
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
