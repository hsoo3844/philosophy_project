import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { previewHeaders } from "./mark-preview-lib";

describe("미리보기 헤더", () => {
  const original = readFileSync(join(__dirname, "..", "public", "_headers"), "utf8");
  const out = previewHeaders(original);

  it("'/*' 묶음은 하나로 두고 검색 제외와 바깥 스크립트 차단을 더한다", () => {
    expect(out.match(/^\/\*$/gm)).toHaveLength(1);
    expect(out).toContain("X-Robots-Tag: noindex, nofollow");
    expect(out).toMatch(/Content-Security-Policy:[^\n]*frame-ancestors 'none'[^\n]*script-src 'self' 'unsafe-inline'/);
    expect(out).toContain("X-Frame-Options: DENY");
  });

  it("고칠 자리가 없으면 조용히 넘어가지 않는다", () => {
    expect(() => previewHeaders("# 빈 파일\n")).toThrow();
  });
});
