"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { resetHome } from "@/lib/home-view";

/**
 * 늘 보이는 탭 5개(사용자 12/7 "추가 컨텐츠는 숨겨놓지 말고 추가 탭을 만들어. 메인 페이지 depth가 너무 깊은거같음").
 * 모바일(<640px)은 화면 아래 고정 탭 바, 640px 이상은 머리글 바로 아래 탭 줄. 요소는 nav 하나(같은 링크가 두 벌 생기지 않게).
 * 라벨은 누르기 전에 뜻이 통하게(사용자 12/7 "Explainability가 중요"): 약칭('진짜?'·'개념') 대신 모바일에서도 같은 2~4글자 이름.
 * 팝업(<dialog>)·개념 시트는 최상위 층이라 탭 바를 덮고, 지인 검증 띠는 탭 바 위에 쌓인다(--tabbar-h, globals.css).
 * 지인 검증 참여 화면(/verify/…)은 메뉴 없는 화면이라 탭도 그리지 않는다.
 */
type Tab = { href: string; label: string; match: (path: string) => boolean };

export function SiteTabs({ showMyths }: { showMyths: boolean }) {
  const path = usePathname() ?? "/";
  if (path.startsWith("/verify")) return null;
  // 결과 화면은 모바일에서 아래 탭 바를 숨긴다: 결론 카드가 375×812 한 화면('왜 이 결과?'까지, 사용자 결정)이라
  // 56px 바가 '왜 이 결과?'를 가린다(리눅스 CI 글꼴에서 777px > 바 위끝 755px, 12/7). 머리글·'질문 카드 둘러보기'로 나간다.
  const hideMobile = path.startsWith("/result/");
  const tabs: Tab[] = [
    {
      href: "/",
      label: "질문",
      match: (p) =>
        p === "/" || p.startsWith("/q/") || p.startsWith("/topics/"),
    },
    {
      href: "/test/",
      label: "테스트",
      match: (p) => p.startsWith("/test") || p.startsWith("/result/"),
    },
    ...(showMyths
      ? [
          {
            href: "/myths/",
            label: "명언 출처",
            match: (p: string) => p.startsWith("/myths"),
          },
        ]
      : []),
    {
      href: "/philosophers/",
      label: "철학자",
      match: (p) => p.startsWith("/philosophers"),
    },
    {
      href: "/concepts/",
      label: "개념 사전",
      match: (p) => p.startsWith("/concepts"),
    },
  ];
  return (
    <nav
      aria-label="주요 메뉴"
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur print:hidden sm:static sm:border-t-0 sm:bg-transparent sm:pb-0 sm:backdrop-blur-none ${hideMobile ? "max-sm:hidden" : ""}`}
    >
      <ul className="mx-auto flex max-w-3xl sm:gap-1 sm:px-2">
        {tabs.map((t) => {
          const current = t.match(path);
          return (
            <li key={t.href} className="min-w-0 flex-1 sm:flex-none">
              <Link
                href={t.href}
                aria-current={current ? "page" : undefined}
                onClick={
                  t.href === "/" ? () => resetHome(path === "/") : undefined
                }
                className="relative flex h-14 items-center justify-center whitespace-nowrap px-1 text-[0.8125rem] font-semibold text-muted transition hover:text-ink aria-[current=page]:text-accent sm:h-11 sm:px-3 sm:text-sm"
              >
                {t.label}
                {/* 지금 탭 표시: 글자색(파랑 = 누를 수 있는 것) + 막대(모바일은 위, 데스크톱은 아래). 색만으로 전하지 않게 막대를 함께 */}
                <span
                  aria-hidden
                  className={`absolute inset-x-3 top-0 h-0.5 rounded-full bg-accent sm:bottom-0 sm:top-auto ${current ? "" : "hidden"}`}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** 고정 탭 바 높이만큼의 빈칸(모바일만). 레이아웃 맨 끝에 둔다. 참여 화면에서는 탭이 없어 비우지 않는다. */
export function SiteTabsSpacer() {
  const path = usePathname() ?? "/";
  if (path.startsWith("/verify") || path.startsWith("/result/")) return null;
  return <div aria-hidden className="h-(--tabbar-h) print:hidden sm:hidden" />;
}
