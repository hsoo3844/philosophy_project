import { ExplainProvider } from "@/components/explain/ExplainContext";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { PhilosopherBody } from "@/components/philosopher/PhilosopherBody";
import { philosopherLd } from "@/lib/seo/jsonld";
import { pageMeta, philosopherDescription } from "@/lib/seo/meta";
import { getContent } from "@/lib/content/data";
import { philosopherPayload } from "@/lib/content/philosopher-payload";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getContent().philosophers.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const content = getContent();
  const p = content.philosophers.find((x) => x.id === id);
  return p
    ? pageMeta({
        title: p.name,
        description: philosopherDescription(content, p),
        path: `/philosophers/${p.id}/`,
        image: `/og/${p.id}.jpg`,
        imageAlt: `${p.name} 초상과 남긴 생각`,
      })
    : {};
}

/** 철학자 한 명이 나오는 쟁점 모음. 어느 관점 쪽에 섰는지 함께 보여준다. */
export default async function PhilosopherPage({ params }: Props) {
  const { id } = await params;
  const content = getContent();
  const p = content.philosophers.find((x) => x.id === id);
  if (!p) notFound();
  const data = philosopherPayload(content, p.id)!;

  return (
    <ExplainProvider>
      <JsonLd data={philosopherLd(content, p, philosopherDescription(content, p))} />
      <div>
        <p className="text-sm text-muted">
          <Link href="/" className="hover:text-ink">
            홈
          </Link>{" "}
          ›{" "}
          <Link href="/philosophers/" className="hover:text-ink">
            철학자
          </Link>
        </p>
        <PhilosopherBody data={data} schools={content.schools} />
      </div>
    </ExplainProvider>
  );
}
