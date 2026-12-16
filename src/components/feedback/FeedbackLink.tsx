"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { feedbackHref } from "@/components/feedback/FeedbackForm";

/** 주소창 경로는 페이지 이동 때 usePathname이 바뀌며 다시 그려지므로 따로 구독하지 않는다. */
const noSubscribe = () => () => {};

/**
 * 꼬리말 '의견 보내기'(12/16 사용자 결정: 머리글 ☰ 메뉴를 없애고 메뉴에만 있던 이 링크를 꼬리말로).
 * from은 주소창의 실제 경로(경로만, #·? 뒤는 feedbackHref가 버림).
 * 404 화면은 서버에서 "/_not-found/"로 그려지고, 하이드레이션은 어긋난 href를 고쳐 쓰지 않는다(감사 3차).
 * 그래서 서버·하이드레이션 때는 null(=from 없음)로 같게 두고, 하이드레이션 뒤 브라우저 값으로 다시 그린다.
 */
export function FeedbackLink({ className }: { className?: string }) {
  usePathname(); // 페이지를 옮기면 다시 그려 from을 새 경로로
  const realPath = useSyncExternalStore(noSubscribe, () => window.location.pathname, () => null);
  return (
    <Link href={feedbackHref(realPath ?? undefined)} className={className}>
      의견 보내기
    </Link>
  );
}
