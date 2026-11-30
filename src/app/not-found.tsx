import Link from "next/link";

export default function NotFound() {
  return (
    <div>
      <p className="text-sm text-muted">404</p>
      <h1 className="mt-1 text-2xl font-semibold">찾는 페이지가 없습니다</h1>
      <p className="mt-3 leading-relaxed text-muted">주소가 바뀌었거나 아직 준비 중인 페이지일 수 있습니다.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/" className="rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-surface">
          홈으로
        </Link>
        <Link href="/test/" className="rounded-lg border border-line px-5 py-3 text-sm text-muted hover:text-ink">
          성향 테스트
        </Link>
      </div>
    </div>
  );
}
