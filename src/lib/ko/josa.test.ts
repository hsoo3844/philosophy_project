import { describe, expect, it } from "vitest";
import { subjectParticle } from "@/lib/home-me";
import { josa, josaOnly } from "./josa";

describe("josa", () => {
  it("받침 없으면 는/가/를/와", () => {
    expect(josa("에픽테토스", "은")).toBe("에픽테토스는");
    expect(josa("붓다", "이")).toBe("붓다가");
    expect(josa("장자", "을")).toBe("장자를");
    expect(josa("니체", "과")).toBe("니체와");
  });

  it("받침 있으면 은/이/을/과", () => {
    expect(josa("프롬", "은")).toBe("프롬은");
    expect(josa("쇼펜하우어", "이")).toBe("쇼펜하우어가");
    expect(josa("마르크스", "을")).toBe("마르크스를");
    expect(josa("아리스토텔레스", "과")).toBe("아리스토텔레스와");
    expect(josa("카뮈", "은")).toBe("카뮈는");
    expect(josa("밀", "은")).toBe("밀은");
  });

  it("이래요: 받침 있으면 '이래', 없으면 '래'", () => {
    expect(josa("플라톤", "이래")).toBe("플라톤이래");
    expect(josa("루소", "이래")).toBe("루소래");
  });

  it("끝의 따옴표·문장부호는 건너뛰고 본다", () => {
    expect(josaOnly("가만히 지켜본다’", "을")).toBe("를");
    expect(josaOnly("함께한 시간", "을")).toBe("을");
  });

  it("이었어요/였어요, 닉네임 없을 때 '나'(감사 2차 12/3: '것였어요'·'나과'·'나은')", () => {
    expect(josaOnly("일단 맛있는 걸 먹는 것", "이었")).toBe("이었");
    expect(josaOnly("생각을 딴 데로 돌린다", "이었")).toBe("였");
    expect(josa("나", "과")).toBe("나와");
    expect(josa("나", "은")).toBe("나는");
    expect(josa("하늘님", "과")).toBe("하늘님과");
  });

  it("닫는 괄호 앞 글자로 본다(감사 3차 12/3: 홈 띠 '정약용(다산)가')", () => {
    expect(josaOnly("정약용(다산)", "이")).toBe("이");
    expect(subjectParticle("정약용(다산)")).toBe("이");
    expect(subjectParticle("칸트")).toBe("가");
  });
});
