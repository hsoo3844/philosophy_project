import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import schools from "../../../content/schools.json";
import { SCHOOL_COLORS } from "./school-colors";

describe("공유 이미지 결 색", () => {
  // 밝은 테마(:root 첫 블록) 값만 본다: 어두운 테마 블록은 그 뒤에 나온다.
  const css = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
  const light = css.slice(css.indexOf(":root"), css.indexOf("}", css.indexOf("--school-")));

  it("모든 생각의 결에 색이 있다", () => {
    for (const s of schools as { id: string }[]) expect(SCHOOL_COLORS[s.id], s.id).toBeDefined();
  });

  it("globals.css 밝은 테마 값과 같다", () => {
    for (const [id, c] of Object.entries(SCHOOL_COLORS)) {
      expect(light).toContain(`--school-${id}: ${c.sc};`);
      expect(light).toContain(`--school-${id}-soft: ${c.soft};`);
      expect(light).toContain(`--school-${id}-line: ${c.line};`);
    }
  });
});
