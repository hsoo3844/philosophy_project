import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FILE_H, FILE_W, iconSvg, logoFileSvg, logoInline } from "./logo";

describe("로고 파일", () => {
  it("public/logo.svg·src/app/icon.svg가 src/lib/logo.ts와 같다(npm run logo)", () => {
    expect(readFileSync("public/logo.svg", "utf8")).toBe(logoFileSvg());
    expect(readFileSync("src/app/icon.svg", "utf8")).toBe(iconSvg());
  });
  it("머리글 마크의 자리(width·height)가 파일 비율과 맞는다(CLS 방지)", () => {
    const tsx = readFileSync("src/components/LogoMark.tsx", "utf8");
    const [w, h] = [/width=\{(\d+)\}/, /height=\{(\d+)\}/].map((r) => Number(tsx.match(r)![1]));
    expect(Math.abs(w / h - FILE_W / FILE_H)).toBeLessThan(0.02);
  });
  it("크기를 준 인라인 로고는 원본 비율", () => {
    expect(logoInline(514)).toContain('width="820" height="514"');
  });
});
