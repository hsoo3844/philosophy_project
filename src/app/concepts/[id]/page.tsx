import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConceptDetail } from "@/components/concepts/ConceptDetail";
import { conceptEntries, conceptHref } from "@/lib/concepts/catalog";
import { getContent } from "@/lib/content/data";
import { DEFAULT_OG, pageMeta } from "@/lib/seo/meta";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;

/** 공개 개념만 주소를 만든다. 목록 팝업에서 주소를 복사해 공유하면 이 페이지가 열린다. */
export function generateStaticParams() {
  return conceptEntries(getContent()).map((e) => ({ id: e.id }));
}

const find = (id: string) => conceptEntries(getContent()).find((e) => e.id === id);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = find((await params).id);
  if (!e) return {};
  return pageMeta({
    title: `${e.term} — ${e.who}의 개념`,
    description: e.definition,
    path: conceptHref(e.id),
    ...DEFAULT_OG,
  });
}

export default async function ConceptPage({ params }: Props) {
  const e = find((await params).id);
  if (!e) notFound();
  return (
    <div className="max-w-prose">
      <p className="text-sm text-muted">
        <Link href="/concepts/" className="inline-flex min-h-6 items-center hover:text-ink">
          개념 사전
        </Link>{" "}
        ›
      </p>
      <div className="mt-3">
        <ConceptDetail entry={e} />
      </div>
    </div>
  );
}
