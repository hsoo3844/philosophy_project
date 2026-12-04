import { expect, it } from "vitest";

// 임시(CI 확인용, 곧 지움): 검사가 실패하면 자동 병합 단계가 실행되지 않는지 본다.
it("CI 가드 확인용 실패", () => {
  expect(1).toBe(2);
});
