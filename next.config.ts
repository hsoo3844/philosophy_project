import type { NextConfig } from "next";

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
    "tsx",
    "ts",
    "jsx",
    "js",
  ],
};

export default nextConfig;
