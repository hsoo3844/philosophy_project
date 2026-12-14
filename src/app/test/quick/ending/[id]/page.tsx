import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LifePortrait } from "@/components/quick/LifePortrait";
import { SUBHEAD } from "@/components/quick/subhead";
import { loadQuickTest } from "@/lib/quick/load";
import { lookFromNames } from "@/lib/quick/portrait";
import { endingShape, quickEndingPath, quickShareText } from "@/lib/quick/share";
import { pageMeta } from "@/lib/seo/meta";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;

/**
 * 이지선다 결말 공유 페이지(사용자 12/14): 결말 62개마다 정적 페이지 하나. 결말 화면의 [공유]가 이 주소를 보낸다.
 * 주소에 결말 id만 있으므로 답·닉네임·지닌 것은 없다 → 그림은 지닌 것 없는 기본 모습, 문장의 '당신'은 그대로.
 * /test/quick/처럼 검색 제외(noindex)·사이트맵 제외.
 */
export function generateStaticParams() {
  return loadQuickTest().endings.map((e) => ({ id: e.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const e = loadQuickTest().endings.find((x) => x.id === id);
  if (!e) return {};
  return {
    ...pageMeta({
      title: quickShareText(e.title),
      description: e.story,
      path: quickEndingPath(id),
      image: `/og/quick/${id}.jpg`,
      imageAlt: `${e.title}: 여든 살의 모습`,
    }),
    robots: { index: false, follow: false },
  };
}

export default async function QuickEndingSharePage({ params }: Props) {
  const { id } = await params;
  const quick = loadQuickTest();
  if (!quick.endings.some((e) => e.id === id)) notFound();
  const shape = endingShape(quick, id);
  return (
    <section aria-labelledby="quick-ending-title" className="mx-auto max-w-xl -mt-6 sm:mt-0" data-quick-shared={id}>
      <LifePortrait result={shape} look={lookFromNames([])} nickname={null} />
      <h1 id="quick-ending-title" className="mt-4 text-[1.75rem] font-bold leading-snug tracking-tight">
        <span className={`block ${SUBHEAD}`}>이지선다 테스트 결말</span>
        {shape.ending.title}
      </h1>
      <p className="mt-3 leading-relaxed [word-break:keep-all]">{shape.ending.story}</p>
      <div className="mt-6">
        <Link href="/test/quick/" className="btn-primary">
          나도 해 보기
        </Link>
      </div>
    </section>
  );
}
