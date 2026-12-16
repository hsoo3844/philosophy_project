import type { Metadata } from "next";
import Link from "next/link";
import { Analytics } from "@/components/Analytics";
import { LogoMark } from "@/components/LogoMark";
import { PageTimeByPath } from "@/components/PageTime";
import { PencilDefs } from "@/components/avatar/PencilDefs";
import { SiteTabs, SiteTabsSpacer } from "@/components/SiteTabs";
import { ThemeToggle } from "@/components/ThemeToggle";
import { VerifyBar } from "@/components/verify/VerifyBar";
import { FeedbackLink } from "@/components/feedback/FeedbackLink";
import { feedbackEnabled } from "@/components/feedback/FeedbackForm";
import { JsonLd } from "@/components/JsonLd";
import { getContent, visibleTopics } from "@/lib/content/data";
import { loadMyths, publishedMyths } from "@/lib/content/myths-data";
import { websiteLd } from "@/lib/seo/jsonld";
import { INSTAGRAM, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const content = getContent();
const showMyths = publishedMyths(loadMyths()).length > 0;
const SITE_DESCRIPTION = `일·관계·불안·죽음 같은 일상의 질문 ${visibleTopics(content).flatMap((t) => t.questions).length}개에 철학자들이 어떻게 답했는지 원문 출처와 함께 나란히 비교하고, 성향 테스트로 나와 닮은 철학자를 찾아봅니다.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} · ${SITE_TAGLINE}`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  // 링크 미리보기: 기본은 사이트 카드, 결과·철학자 페이지는 그 사람 카드(public/og/, npm run og로 생성)
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: SITE_NAME,
    title: `${SITE_NAME} · ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    images: [{ url: "/og/default.jpg", width: 1200, height: 630, alt: `${SITE_NAME} · ${SITE_TAGLINE}` }],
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
        <JsonLd data={websiteLd(SITE_DESCRIPTION)} />
        <header className="border-b border-line">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-1.5 sm:py-3">
            <Link href="/" className="flex min-h-11 items-center gap-2">
              <LogoMark className="h-8 w-auto" />
              <span className="font-semibold">{SITE_NAME}</span>
              <span className="hidden text-xs text-muted sm:inline">
                {SITE_TAGLINE}
              </span>
            </Link>
            {/* ☰ 메뉴는 없앰(12/16 사용자 결정): 항목 9개 중 8개가 탭·홈·꼬리말에 있었고, 남은 '의견 보내기'는 꼬리말로 */}
            <ThemeToggle />
          </div>
          {/* 늘 보이는 탭 5개(사용자 12/7): 모바일은 아래 고정 바, 640px 이상은 이 자리(머리글 아래 줄) */}
          <SiteTabs showMyths={showMyths} />
        </header>
        <main className="mx-auto max-w-3xl px-4 py-6 sm:py-10">{children}</main>
        <footer className="border-t border-line">
          <div className="mx-auto max-w-3xl px-4 py-6 text-xs leading-relaxed text-muted">
            <p>
              카드는 AI가 원어에서 옮겨 초안을 쓰고 운영자가 승인합니다. 원문과 출처를 함께 적습니다.
            </p>
            {/* 링크 터치 영역은 최소 24px(WCAG 2.5.8, 외부 감사 2026-12-03) */}
            <nav aria-label="꼬리말" className="mt-2">
              <ul className="flex flex-wrap gap-x-4 gap-y-1">
                {[
                  ["/about/", "소개·번역 원칙"],
                  ["/corrections/", "정정 기록"],
                  ["/privacy/", "개인정보처리방침"],
                ].map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="inline-flex min-h-6 items-center underline underline-offset-4 hover:text-ink">
                      {label}
                    </Link>
                  </li>
                ))}
                {feedbackEnabled && (
                  <li>
                    <FeedbackLink className="inline-flex min-h-6 items-center underline underline-offset-4 hover:text-ink" />
                  </li>
                )}
                {/* 공식 인스타그램(2026-12-03): 텍스트 링크만, 새 탭. 추적 스크립트·임베드 없음 */}
                <li>
                  <a
                    href={INSTAGRAM.url}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex min-h-6 items-center underline underline-offset-4 hover:text-ink"
                  >
                    인스타그램 {INSTAGRAM.handle}
                    <span className="sr-only"> (새 탭에서 열림)</span>
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </footer>
        <VerifyBar />
        <SiteTabsSpacer />
        <Analytics />
        {/* 화면별 활성 체류 시간(page_time, 12/9). 결과 화면은 ResultView가 스크롤 구간과 함께 잰다 */}
        <PageTimeByPath />
      </body>
    </html>
  );
}
