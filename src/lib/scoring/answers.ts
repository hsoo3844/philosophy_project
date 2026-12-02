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

/**
 * 결과 링크 주소의 해시 부분. resultHash(test, answers, "민지") → "#a=t1a.t2c.t3d&n=%EB%AF%BC%EC%A7%80"
 * 해시는 서버·통계로 전송되지 않는다. 닉네임은 링크를 받은 사람에게도 보인다.
 */
export function resultHash(test: Test, answers: Answers, nickname?: string | null) {
  const params = new URLSearchParams({ a: encodeAnswers(test, answers) });
  const n = cleanNickname(nickname);
  if (n) params.set("n", n);
  // 선택지 id의 점(.)은 그대로 두어 주소를 읽기 쉽게 한다.
  return `#${params.toString()}`;
}

/** location.hash에서 `a` 값을 꺼낸다. */
export function answersParam(hash: string) {
  return new URLSearchParams(hash.replace(/^#/, "")).get("a");
}

/** location.hash에서 닉네임을 꺼낸다. */
export function nicknameParam(hash: string) {
  return cleanNickname(new URLSearchParams(hash.replace(/^#/, "")).get("n"));
}
