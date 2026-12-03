import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { getContent, visibleTopics } from "@/lib/content/data";
import { topicLd } from "@/lib/seo/jsonld";
import { DEFAULT_OG, pageMeta, topicDescription } from "@/lib/seo/meta";

type Props = { params: Promise<{ topic: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return visibleTopics(getContent()).map((t) => ({ topic: t.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { topic } = await params;
  const content = getContent();
  const t = content.topics.find((x) => x.id === topic);
  return t
    ? pageMeta({
        title: t.name,
        description: topicDescription(content, t),
        path: `/topics/${t.id}/`,
        ...DEFAULT_OG,
      })
    : {};
}

export default async function TopicPage({ params }: Props) {
  const { topic: topicId } = await params;
  const topic = getContent().topics.find((t) => t.id === topicId);
  if (!topic) notFound();

  return (
    <div>
      <JsonLd data={topicLd(getContent(), topic, topicDescription(getContent(), topic))} />
      <p className="text-sm text-muted">
        <Link href="/" className="hover:text-ink">
          홈
        </Link>{" "}
        ›
      </p>
      <h1 className="mt-2 text-2xl font-semibold">{topic.name}</h1>
      <ul className="mt-8 space-y-4">
        {(visibleTopics(getContent()).find((t) => t.id === topic.id)?.questions ?? []).map((q) => (
          <li key={q.id}>
            <Link href={`/q/${q.id}/`} className="block rounded-xl border border-line bg-surface p-5 hover:border-accent">
              <span className="font-semibold leading-snug">{q.title}</span>
              <span className="mt-2 block text-sm leading-relaxed text-muted">{q.divide}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
