import type { Metadata } from "next";
import { MythBrowser } from "@/components/myths/MythBrowser";
import { getContent } from "@/lib/content/data";
import { MYTHS_TITLE } from "@/lib/content/myth-labels";
import { loadMyths, mythLinks, publishedMyths } from "@/lib/content/myths-data";
import { DEFAULT_OG, pageMeta } from "@/lib/seo/meta";

/**
 * /myths/ — '그 말, 진짜?'(가짜 명언 팩트체크, 사용자 12/7). 파일 이름이 page.myths.tsx라 보여 줄 항목이 있을 때만 라우트가 된다
 * (next.config.ts의 mythsRoute: 미리보기·개발 서버는 늘, 배포 빌드는 approved가 하나라도 있을 때).
 */
export function generateMetadata(): Metadata {
  const n = publishedMyths(loadMyths()).length;
  return pageMeta({
    title: MYTHS_TITLE,
    description: `철학자 이름으로 도는 명언 ${n}개를 원전에서 직접 찾아 판정했습니다. 원문 있음·뜻이 바뀜·출처 없음·다른 사람 말, 그리고 실제 원문과 뜻.`,
    path: "/myths/",
    ...DEFAULT_OG,
  });
}

export default function MythsPage() {
  const content = getContent();
  const names = new Map(content.philosophers.map((p) => [p.id, p.name]));
  const items = publishedMyths(loadMyths()).map((m) => ({
    myth: m,
    who: names.get(m.philosopher) ?? m.philosopher,
    links: mythLinks(content, m),
  }));
  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">{MYTHS_TITLE}</h1>
      <p className="mt-3 leading-relaxed text-muted">
        철학자 이름으로 도는 문장을 원전 본문과 인용 조사 자료에서 직접 찾아 대조했어요. 누르면 판정과 실제 원문, 원래 뜻,
        확인한 자료가 나옵니다.
      </p>
      <MythBrowser items={items} />
    </div>
  );
}
