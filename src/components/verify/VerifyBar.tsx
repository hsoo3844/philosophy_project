"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { readStage, setStage, subscribeStage } from "@/lib/verify/session";

/**
 * 지인 검증 참여 중일 때만 보이는 아래 띠 한 줄. 참여 페이지(/verify/…)와 테스트 문항 화면에서는 숨긴다.
 * 참여하지 않은 방문자에게는 아무것도 그리지 않는다(정적 HTML에도 없음).
 */
export function VerifyBar() {
  const path = usePathname();
  const stage = useSyncExternalStore(subscribeStage, readStage, () => null);
  const onResult = path.startsWith("/result/");

  useEffect(() => {
    if (onResult && readStage()) setStage("result");
  }, [onResult, path]);

  if (!stage || path.startsWith("/verify") || path.startsWith("/test")) return null;
  const done = onResult || stage === "result";
  return (
    <>
      {/* 띠에 꼬리말이 가리지 않게 같은 높이를 비운다. 모바일은 아래 탭 바(SiteTabs) 바로 위에 쌓이고, 탭 바 높이는 SiteTabsSpacer가 비운다 */}
      <div aria-hidden className={`print:hidden ${onResult ? "h-[calc(4rem+env(safe-area-inset-bottom))]" : "h-16 sm:h-[calc(4rem+env(safe-area-inset-bottom))]"}`} />
      <aside
        aria-label="지인 검증 참여 중"
        // 모바일은 아래 탭 바(SiteTabs) 바로 위. 결과 화면은 모바일 탭 바가 없어 맨 아래
        className={`fixed inset-x-0 z-40 border-t border-line bg-surface shadow-lg print:hidden ${onResult ? "bottom-0 pb-[env(safe-area-inset-bottom)]" : "bottom-(--tabbar-h) sm:pb-[env(safe-area-inset-bottom)]"}`}
      >
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-1.5">
          <Link href="/verify/" className="btn-quiet">
            <span className="btn-quiet-face">안내</span>
          </Link>
          <div className="flex items-center gap-3">
            {!done && (
              <Link href="/verify/survey/" className="btn-quiet">
                <span className="btn-quiet-face">바로 설문</span>
              </Link>
            )}
            <Link
              href={done ? "/verify/survey/" : "/test/"}
              className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg bg-accent px-4 text-sm font-semibold text-surface"
            >
              {done ? "다 봤으면 설문 하기 →" : "다음: 테스트 하기 →"}
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}
