import { describe, expect, it } from "vitest";
import { tryWebShare } from "./web-share";

describe("공유 창 결과", () => {
  it("공유하면 shared", async () => {
    expect(await tryWebShare(async () => {})).toBe("shared");
  });

  it("창을 그냥 닫으면(AbortError) cancelled — 복사로 넘어가지 않는다", async () => {
    expect(await tryWebShare(() => Promise.reject(new DOMException("닫음", "AbortError")))).toBe("cancelled");
  });

  it("막히거나 다른 오류면 unavailable — 복사로 대신한다", async () => {
    expect(await tryWebShare(() => Promise.reject(new DOMException("권한", "NotAllowedError")))).toBe("unavailable");
    expect(await tryWebShare(() => Promise.reject(new TypeError("x")))).toBe("unavailable");
  });
});
