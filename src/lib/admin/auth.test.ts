import { describe, expect, it } from "vitest";
import { checkBasicAuth, safeEqual } from "./auth";

const basic = (u: string, p: string) => `Basic ${btoa(`${u}:${p}`)}`;

describe("어드민 기본 인증", () => {
  it("아이디·비밀번호가 모두 맞을 때만 통과", () => {
    expect(checkBasicAuth(basic("admin", "pw:with:colon"), "admin", "pw:with:colon")).toBe(true);
    expect(checkBasicAuth(basic("admin", "wrong"), "admin", "pw")).toBe(false);
    expect(checkBasicAuth(basic("root", "pw"), "admin", "pw")).toBe(false);
  });
  it("헤더가 없거나 깨졌거나, 비밀값이 설정되지 않았으면 거부", () => {
    expect(checkBasicAuth(null, "admin", "pw")).toBe(false);
    expect(checkBasicAuth("Bearer x", "admin", "pw")).toBe(false);
    expect(checkBasicAuth("Basic !!!", "admin", "pw")).toBe(false);
    expect(checkBasicAuth(basic("admin", ""), "admin", "")).toBe(false);
    expect(checkBasicAuth(basic("admin", "pw"), undefined, undefined)).toBe(false);
  });
  it("길이가 달라도 비교", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abcd")).toBe(false);
    expect(safeEqual("", "a")).toBe(false);
  });
});
