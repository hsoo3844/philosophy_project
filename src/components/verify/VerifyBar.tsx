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
      {/* 띠에 꼬리말이 가리지 않게 같은 높이를 비운다 */}
      <div aria-hidden className="h-[calc(4rem+env(safe-area-inset-bottom))] print:hidden" />
      <aside
        aria-label="지인 검증 참여 중"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] shadow-lg print:hidden"
      >
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-1.5">
          <Link href="/verify/" className="inline-flex min-h-11 items-center text-sm text-muted underline underline-offset-4">
            안내
          </Link>
          <div className="flex items-center gap-3">
            {!done && (
              <Link href="/verify/survey/" className="inline-flex min-h-11 items-center text-sm text-muted underline underline-offset-4">
                바로 설문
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
