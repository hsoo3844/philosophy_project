"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { feedbackEnabled, feedbackHref } from "@/components/feedback/FeedbackForm";
import { setSessionValue } from "@/lib/home-view";

type Props = {
  topics: { id: string; name: string }[];
  /** 초안 화면 '물어보기(준비 중)' 항목(미리보기 빌드에서만, 2026-12-04). */
  showChat?: boolean;
};

/** 주소창 경로는 페이지 이동 때 usePathname이 바뀌며 다시 그려지므로 따로 구독하지 않는다. */
const noSubscribe = () => () => {};

/**
 * 머리글 오른쪽 위 햄버거 메뉴(사용자 요청 2026-12-02). 누르면 드롭다운.
 * 바깥 누르기·Esc·페이지 이동으로 닫히고, Esc면 포커스가 ☰ 버튼으로 돌아간다.
 * 주요 화면 5개는 늘 보이는 탭(SiteTabs)에 있고, 메뉴는 질문 전체보기·카테고리·소개·정정 기록·방침·의견 같은 부수 길만(사용자 12/7).
 */
export function SiteMenu({ topics, showChat = false }: Props) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  // 의견 보내기의 from: 주소창의 실제 경로(경로만, #·? 뒤는 feedbackHref가 버림).
  // 404 화면은 서버에서 "/_not-found/"로 그려지고, 하이드레이션은 어긋난 href를 고쳐 쓰지 않는다(감사 3차).
  // 그래서 서버·하이드레이션 때는 null(=from 없음)로 같게 두고, 하이드레이션 뒤 브라우저 값으로 다시 그린다.
  const realPath = useSyncExternalStore(noSubscribe, () => window.location.pathname, () => null);
  const fromPath = realPath ?? undefined;

  // 페이지를 옮기면 닫기(렌더 중 비교: effect 안 setState를 피한다)
  if (pathname !== lastPath) {
    setLastPath(pathname);
    if (open) setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // 홈 보기 값을 먼저 넣고 이동은 Link에 맡긴다(홈에 있으면 그 자리에서 보기만 바뀐다)
  const homeView = (view: "cards" | "list" | "people") => () => {
    setSessionValue("home-view", view);
    setOpen(false);
    if (pathname === "/") window.scrollTo({ top: 0 });
  };

  const item =
    "flex min-h-12 items-center rounded-lg px-3 text-base hover:bg-accent-soft hover:text-accent";
  const label = "px-3 pb-1 pt-3 text-xs font-semibold text-muted";

  return (
    <div ref={box} className="relative">
      <button
        ref={button}
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="메뉴"
        className="relative z-30 grid size-11 place-items-center rounded-full border border-line bg-bg text-lg text-ink transition hover:border-accent aria-expanded:border-accent aria-expanded:bg-accent-soft aria-expanded:text-accent"
      >
        <span aria-hidden>{open ? "✕" : "☰"}</span>
      </button>
      {/* 열려 있는 동안 어두운 뒷판(overlay 토큰): 메뉴가 앞에 떠 있음을 보이고, 바깥을 처음 누르면 메뉴만 닫힌다 */}
      {open && <div aria-hidden className="fixed inset-0 z-20 bg-overlay" onClick={() => setOpen(false)} />}
      <nav
        id={panelId}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) setOpen(false); // 같은 페이지 링크여도 닫는다
        }}
        aria-label="사이트 메뉴"
        hidden={!open}
        className="animate-rise absolute right-0 top-full z-30 mt-2 max-h-[80dvh] w-64 overflow-y-auto rounded-2xl border border-line bg-surface p-2 shadow-2xl"
      >
        {/* 질문·테스트·명언 출처·철학자·개념 사전은 늘 보이는 탭(SiteTabs, 사용자 12/7)이라 메뉴에서 뺐다. 메뉴는 탭에 없는 길만 */}
        <p className={label}>질문 찾기</p>
        <Link href="/" onClick={homeView("list")} className={item}>
          질문 전체보기
        </Link>
        {topics.map((t) => (
          <Link key={t.id} href={`/topics/${t.id}/`} className={item}>
            {t.name}
          </Link>
        ))}
        {showChat && (
          <Link href="/chat/" className={item}>
            물어보기(준비 중)
          </Link>
        )}
        <p className={label}>기타</p>
        <Link href="/about/" className={item}>
          소개·번역 원칙
        </Link>
        <Link href="/corrections/" className={item}>
          정정 기록
        </Link>
        <Link href="/privacy/" className={item}>
          개인정보처리방침
        </Link>
        {feedbackEnabled && (
          <Link href={feedbackHref(fromPath)} className={item}>
            의견 보내기
          </Link>
        )}
      </nav>
    </div>
  );
}
