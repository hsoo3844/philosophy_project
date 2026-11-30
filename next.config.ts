import type { NextConfig } from "next";

// 정적 내보내기: `npm run build`가 out/ 폴더에 HTML을 만든다.
// 호스팅(Cloudflare Pages / Vercel)이 정해지지 않아 서버 기능은 쓰지 않는다.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
