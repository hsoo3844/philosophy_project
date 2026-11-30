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

/** 결과 링크 주소의 해시 부분. resultHash(test, answers) → "#a=t1a.t2c.t3d" */
export function resultHash(test: Test, answers: Answers) {
  return `#a=${encodeAnswers(test, answers)}`;
}

/** location.hash에서 `a` 값을 꺼낸다. */
export function answersParam(hash: string) {
  return new URLSearchParams(hash.replace(/^#/, "")).get("a");
}
