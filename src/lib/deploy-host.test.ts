import { describe, expect, it } from "vitest";
import { isPreviewDeployment } from "./deploy-host";

describe("미리보기 주소 구분", () => {
  it("drafts 별칭·배포 해시 주소는 미리보기, 본 주소·로컬·다른 사이트는 아니다", () => {
    expect(isPreviewDeployment("https://drafts.philosophy-project.pages.dev/api/empathy")).toBe(true);
    expect(isPreviewDeployment("https://3f2a1b4c.philosophy-project.pages.dev/api/feedback")).toBe(true);
    expect(isPreviewDeployment("https://philosophy-project.pages.dev/api/empathy")).toBe(false);
    expect(isPreviewDeployment("http://localhost:8788/api/empathy")).toBe(false);
    expect(isPreviewDeployment("https://evilphilosophy-project.pages.dev/")).toBe(false);
    expect(isPreviewDeployment("https://philosophy-admin.pages.dev/")).toBe(false);
  });
});
