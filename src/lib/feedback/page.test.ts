import { describe, expect, it } from "vitest";
import { areaOfPath, bodyPrompt, isValidPage, normalizePath, pageLabel } from "./page";

describe("의견 화면 값", () => {
  it("경로만 남기고 #·? 뒤(테스트 답·닉네임)는 버린다", () => {
    expect(normalizePath("/result/seneca/#a=abc&n=홍길동")).toBe("/result/seneca/");
    expect(normalizePath("/q/anxiety-control/?x=1")).toBe("/q/anxiety-control/");
  });

  it("다른 사이트 주소·이상한 값은 받지 않는다", () => {
    expect(normalizePath("https://evil.example/")).toBeNull();
    expect(normalizePath("//evil.example/")).toBeNull();
    expect(normalizePath("/<script>")).toBeNull();
    expect(normalizePath("/" + "a".repeat(300))).toBeNull();
    expect(normalizePath(42)).toBeNull();
  });

  it("고르지 않음·영역·경로만 유효하다", () => {
    expect(isValidPage("")).toBe(true);
    expect(isValidPage("area:test")).toBe(true);
    expect(isValidPage("area:idea")).toBe(true);
    expect(isValidPage("area:nope")).toBe(false);
    expect(isValidPage("area:toString")).toBe(false);
    expect(isValidPage("/test/")).toBe(true);
    expect(isValidPage("/result/x/#a=1")).toBe(false);
    expect(isValidPage(null)).toBe(false);
  });

  it("사람이 읽는 이름", () => {
    expect(pageLabel("")).toBe("고르지 않음");
    expect(pageLabel("area:result")).toBe("테스트 결과");
    expect(pageLabel("area:idea")).toBe("새 질문 제안");
    expect(pageLabel("/result/seneca/")).toBe("테스트 결과 (/result/seneca/)");
    expect(pageLabel("/")).toBe("홈 (/)");
  });

  it("'새 질문 제안'을 고르면 글 상자 안내만 바뀐다", () => {
    expect(bodyPrompt("area:idea")).toBe("어떤 고민을 철학자들에게 묻고 싶나요?");
    expect(bodyPrompt("")).toBeNull();
    expect(bodyPrompt("area:test")).toBeNull();
    expect(bodyPrompt("area:toString")).toBeNull();
    // 경로에서 들어온 값은 '새 질문 제안'이 되지 않는다
    expect(areaOfPath("/feedback/")).toBe("etc");
  });
});
