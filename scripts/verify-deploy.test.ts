import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildIdInHtml, mismatches, pagesToVerify } from "./verify-deploy-lib";

function fakeOut(pages: string[]): string {
  const dir = mkdtempSync(path.join(tmpdir(), "verify-out-"));
  for (const p of pages) {
    mkdirSync(path.join(dir, p), { recursive: true });
    writeFileSync(path.join(dir, p, "index.html"), "<html></html>");
  }
  return dir;
}

describe("배포 뒤 확인(A2)", () => {
  it("HTML 속 빌드 ID를 찾는다(스크립트 문자열 안 따옴표 이스케이프 포함)", () => {
    expect(buildIdInHtml(String.raw`self.__next_f.push([1,"0:{\"P\":null,\"b\":\"tkU1EB_niqHGymdfRUFMt\"}"])`)).toBe(
      "tkU1EB_niqHGymdfRUFMt",
    );
    expect(buildIdInHtml(`{"b":"abcDEF123_-xyz"}`)).toBe("abcDEF123_-xyz");
    expect(buildIdInHtml("<html>없음</html>")).toBeNull();
  });

  it("주요 주소 5개: 원하는 질문·결과가 있으면 그것, 없으면 이름순 첫 페이지", () => {
    const out = fakeOut(["q/anxiety-anger", "q/work-late", "result/plato", "result/seneca"]);
    expect(pagesToVerify(out)).toEqual(["/", "/q/work-late/", "/test/", "/result/seneca/", "/feedback/"]);
    expect(pagesToVerify(out, { q: "없는-질문", result: "없는-사람" })).toEqual([
      "/",
      "/q/anxiety-anger/",
      "/test/",
      "/result/plato/",
      "/feedback/",
    ]);
  });

  it("200이 아니거나 빌드 ID가 다른 주소만 실패로 적는다", () => {
    const r = mismatches(
      [
        { url: "a", status: 200, buildId: "X" },
        { url: "b", status: 404, buildId: null },
        { url: "c", status: 200, buildId: "Y" },
        { url: "d", status: 0, buildId: null, error: "timeout" },
      ],
      "X",
    );
    expect(r).toEqual(["b — 응답 404", "c — 빌드 ID Y ≠ 기대 X", "d — 요청 실패: timeout"]);
  });
});
