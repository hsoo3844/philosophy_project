import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import schools from "../../content/schools.json";
import { T } from "../../scripts/card-sheet";
import { SCHOOL_COLORS } from "./school-colors";

/** 이미지 스크립트용 결 색이 사이트 토큰(globals.css 밝은 테마 :root)과 같은지. */
describe("결 색: school-colors.ts = globals.css", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  const root = css.slice(css.indexOf(":root {"), css.indexOf("}", css.indexOf(":root {")));
  const token = (name: string) => root.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6});`, "i"))?.[1].toLowerCase();

  it("결 7개 모두 색이 있다", () => {
    expect(Object.keys(SCHOOL_COLORS).sort()).toEqual(schools.map((s) => s.id).sort());
  });

  for (const [id, c] of Object.entries(SCHOOL_COLORS)) {
    it(id, () => {
      expect(token(`school-${id}`)).toBe(c.fg);
      expect(token(`school-${id}-soft`)).toBe(c.soft);
      expect(token(`school-${id}-line`)).toBe(c.line);
    });
  }

  it("이미지 스크립트 기본 색(card-sheet T) = 밝은 테마 토큰", () => {
    expect([T.bg, T.surface, T.ink, T.muted, T.line, T.accent, T.soft]).toEqual(
      ["bg", "surface", "ink", "muted", "line", "accent", "accent-soft"].map(token),
    );
  });
});
