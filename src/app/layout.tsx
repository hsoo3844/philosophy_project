import type { Metadata } from "next";
import Link from "next/link";
import { Analytics } from "@/components/Analytics";
import { LogoMark } from "@/components/LogoMark";
import { PencilDefs } from "@/components/avatar/PencilDefs";
import { SiteMenu } from "@/components/SiteMenu";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getContent, visibleTopics } from "@/lib/content/data";
import { SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} · ${SITE_TAGLINE}`,
    template: `%s · ${SITE_NAME}`,
  },
  description: "일상의 질문에 대한 철학자들의 관점을 나란히 비교합니다",
  // 링크 미리보기: 기본은 사이트 카드, 결과·철학자 페이지는 그 사람 카드(public/og/, npm run og로 생성)
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: SITE_NAME,
    images: ["/og/default.jpg"],
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // data-theme은 아래 스크립트가 그리기 전에 붙이므로 서버 HTML과 달라도 경고하지 않는다.
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-dvh antialiased">
        <PencilDefs />
        <header className="border-b border-line">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-1.5 sm:py-3">
            <Link href="/" className="flex min-h-11 items-center gap-2">
              <LogoMark className="h-5 w-5 text-accent" />
              <span className="font-semibold">{SITE_NAME}</span>
              <span className="hidden text-xs text-muted sm:inline">
                {SITE_TAGLINE}
              </span>
            </Link>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <SiteMenu
                topics={visibleTopics(getContent()).map((t) => ({
                  id: t.id,
                  name: t.name,
                }))}
              />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-3xl px-4 py-6 sm:py-10">{children}</main>
        <footer className="border-t border-line">
          <p className="mx-auto max-w-3xl px-4 py-6 text-xs leading-relaxed text-muted">
            카드는 AI가 원어에서 옮기고 초안을 쓰며, 운영자가 읽고 승인합니다. 원문과 책·위치를 함께 적어 누구나
            확인할 수 있게 했습니다.{" "}
            <Link
              href="/philosophers/"
              className="underline underline-offset-4 hover:text-ink"
            >
              철학자
            </Link>{" "}
            ·{" "}
            <Link
              href="/about/"
              className="underline underline-offset-4 hover:text-ink"
            >
              소개·번역 원칙
            </Link>{" "}
            ·{" "}
            <Link
              href="/privacy/"
              className="underline underline-offset-4 hover:text-ink"
            >
              개인정보처리방침
            </Link>
          </p>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
