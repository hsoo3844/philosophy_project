import { expect, test } from "@playwright/test";

// 임시(CI 확인용, 곧 지움): shard 하나가 실패하면 'check'가 실패해 자동 병합이 막히는지 본다.
test("CI 가드 확인용 실패", () => {
  expect(1).toBe(2);
});
