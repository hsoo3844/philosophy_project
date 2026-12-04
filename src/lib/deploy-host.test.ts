import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isPreviewDeployment, isReadOnlyDeployment } from "./deploy-host";

describe("미리보기 주소 구분", () => {
  it("develop·drafts 별칭·배포 해시 주소는 미리보기, 본 주소·로컬·다른 사이트는 아니다", () => {
    expect(isPreviewDeployment("https://develop.philosophy-project.pages.dev/api/empathy")).toBe(true);
    expect(isPreviewDeployment("https://drafts.philosophy-project.pages.dev/api/empathy")).toBe(true);
    expect(isPreviewDeployment("https://3f2a1b4c.philosophy-project.pages.dev/api/feedback")).toBe(true);
    expect(isPreviewDeployment("https://philosophy-project.pages.dev/api/empathy")).toBe(false);
    expect(isPreviewDeployment("http://localhost:8788/api/empathy")).toBe(false);
    expect(isPreviewDeployment("https://evilphilosophy-project.pages.dev/")).toBe(false);
    expect(isPreviewDeployment("https://philosophy-admin.pages.dev/")).toBe(false);
  });

  it("staging 주소는 staging D1 표시가 있을 때만 쓰고, 다른 미리보기는 늘 읽기 전용", () => {
    const staging = "https://develop.philosophy-project.pages.dev/api/count";
    expect(isReadOnlyDeployment(staging, "staging")).toBe(false);
    expect(isReadOnlyDeployment(staging, undefined)).toBe(true);
    expect(isReadOnlyDeployment(staging, "production")).toBe(true);
    expect(isReadOnlyDeployment("https://drafts.philosophy-project.pages.dev/api/count", "staging")).toBe(true);
    expect(isReadOnlyDeployment("https://3f2a1b4c.philosophy-project.pages.dev/api/count", "staging")).toBe(true);
    expect(isReadOnlyDeployment("https://develop.drafts.philosophy-project.pages.dev/api/count", "staging")).toBe(true);
    expect(isReadOnlyDeployment("https://philosophy-project.pages.dev/api/count")).toBe(false);
    expect(isReadOnlyDeployment("http://localhost:8788/api/count")).toBe(false);
  });
});

describe("wrangler.toml의 D1 분리", () => {
  const toml = readFileSync(join(__dirname, "..", "..", "wrangler.toml"), "utf8")
    .split("\n")
    .filter((line) => !line.startsWith("#"))
    .join("\n");
  const start = toml.search(/^\[+env\.preview/m);
  const production = toml.slice(0, start);
  const previewAll = toml.slice(start);
  const ids = (s: string) => [...s.matchAll(/^database_id\s*=\s*"([^"]+)"/gm)].map((m) => m[1]);

  it("preview 환경은 본 D1이 아닌 staging D1 하나만 바인딩한다", () => {
    expect(start).toBeGreaterThan(0);
    expect(ids(production)).toHaveLength(1);
    expect(ids(previewAll)).toHaveLength(1);
    expect(ids(previewAll)[0]).not.toBe(ids(production)[0]);
    expect(previewAll).toMatch(/^database_name\s*=\s*"philosophy-empathy-staging"/m);
  });

  it("D1_ENV=staging 표시는 preview에만 있다", () => {
    expect(previewAll).toMatch(/^D1_ENV\s*=\s*"staging"/m);
    expect(production).not.toContain("D1_ENV");
    expect(toml).not.toContain("[env.production");
  });
});
