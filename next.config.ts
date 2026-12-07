import fs from "node:fs";
import type { NextConfig } from "next";

/**
 * '그 말, 진짜?'(/myths/, page.myths.tsx) 라우트를 만들지. 보여 줄 항목이 하나도 없으면 페이지 자체를 만들지 않는다
 * (정적 내보내기는 항목 주소 /myths/<id>/가 하나도 없으면 빌드가 실패하고, 빈 목록 페이지가 배포에 새면 안 돼서).
 * 미리보기 빌드·개발 서버는 늘, 배포 빌드는 content/myths.json에 approved가 있을 때만(build:e2e는 예시 포함).
 * 화면의 기준은 src/lib/content/myths-data.ts의 publishedMyths와 같다(check:built가 둘이 맞는지 본다).
 */
function mythsRoute(env = process.env) {
  if (env.SHOW_DRAFTS === "1" || env.NODE_ENV === "development") return true;
  const files = ["content/myths.json", ...(env.GROWTH_EXAMPLES === "1" ? ["content/_examples/myths.json"] : [])];
  return files.some(
    (f) => fs.existsSync(f) && (JSON.parse(fs.readFileSync(f, "utf8")) as { status?: string }[]).some((m) => m.status === "approved"),
  );
}

// 정적 내보내기: `npm run build`가 out/ 폴더에 HTML을 만든다.
// 호스팅(Cloudflare Pages / Vercel)이 정해지지 않아 서버 기능은 쓰지 않는다.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  // 어드민 페이지(src/app/admin/page.admin.tsx)는 어드민 빌드(ADMIN_SITE=1)에서만 라우트가 된다.
  // 본 빌드에는 /admin/ 파일 자체가 없어 /%61dmin/ 같은 주소도 404(감사 2차 12/3: 빈 어드민 셸이 200으로 나갔다).
  // 초안 화면(page.drafts.tsx, 예: /chat/)은 미리보기 빌드(SHOW_DRAFTS=1)와 개발 서버에서만 라우트가 된다(2026-12-04).
  pageExtensions: [
    ...(process.env.ADMIN_SITE === "1" ? ["admin.tsx"] : []),
    ...(process.env.SHOW_DRAFTS === "1" || process.env.NODE_ENV === "development" ? ["drafts.tsx"] : []),
    ...(mythsRoute() ? ["myths.tsx"] : []),
    "tsx",
    "ts",
    "jsx",
    "js",
  ],
};

export default nextConfig;
