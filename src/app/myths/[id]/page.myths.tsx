import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MythDetail } from "@/components/myths/MythDetail";
import { getContent } from "@/lib/content/data";
import { MYTHS_TITLE, mythHref } from "@/lib/content/myth-labels";
import { loadMyths, mythLinks, publishedMyths } from "@/lib/content/myths-data";
import { DEFAULT_OG, pageMeta } from "@/lib/seo/meta";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;

/** 공개 항목만 주소를 만든다(초안 미리보기에서는 초안도). 목록 팝업에서 주소를 복사해 공유하면 이 페이지가 열린다. */
export function generateStaticParams() {
  return publishedMyths(loadMyths()).map((m) => ({ id: m.id }));
}

const find = (id: string) => publishedMyths(loadMyths()).find((m) => m.id === id);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = find((await params).id);
  if (!m) return {};
  const who = getContent().philosophers.find((p) => p.id === m.philosopher)?.name ?? m.philosopher;
  return pageMeta({
    title: `“${m.claim}” — ${who}의 말로 도는 문장`,
    description: m.summary,
    path: mythHref(m.id),
    ...DEFAULT_OG,
  });
}

export default async function MythPage({ params }: Props) {
  const m = find((await params).id);
  if (!m) notFound();
  const content = getContent();
  const who = content.philosophers.find((p) => p.id === m.philosopher)?.name ?? m.philosopher;
  return (
    <div className="max-w-prose">
      <p className="text-sm text-muted">
        <Link href="/myths/" className="inline-flex min-h-6 items-center hover:text-ink">
          {MYTHS_TITLE}
        </Link>{" "}
        ›
      </p>
      <div className="mt-3">
        <MythDetail myth={m} who={who} links={mythLinks(content, m)} />
      </div>
    </div>
  );
}
