import type { Metadata } from "next";
import Link from "next/link";

// 탭 제목이 홈과 같으면 화면 읽기 프로그램·탭 목록에서 404인지 알 수 없다(WCAG 2.4.2, QA 12/4)
export const metadata: Metadata = { title: "없는 페이지" };

export default function NotFound() {
  return (
    <div>
      <p className="text-sm text-muted">404</p>
      <h1 className="mt-1 text-2xl font-semibold">없는 페이지</h1>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/" className="btn-primary">
          홈으로
        </Link>
        <Link href="/test/" className="btn-secondary w-full sm:w-auto">
          성향 테스트
        </Link>
      </div>
    </div>
  );
}
