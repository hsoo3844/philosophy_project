import type { Metadata } from "next";
import { ConceptBrowser } from "@/components/concepts/ConceptBrowser";
import { conceptEntries } from "@/lib/concepts/catalog";
import { getContent } from "@/lib/content/data";
import { DEFAULT_OG, pageMeta } from "@/lib/seo/meta";

/** /concepts/ — 개념 사전(늘 보이는 탭, 사용자 12/7). 카드 본문에서 점선 밑줄로 누르던 개념 풀이를 한곳에 모았다. */
export function generateMetadata(): Metadata {
  const n = conceptEntries(getContent()).length;
  return pageMeta({
    title: "개념 사전",
    description: `카드에 나오는 철학 개념 ${n}개를 원어와 함께 한 줄로 풀었습니다. 누구의 말인지, 어느 책 어디에 나오는지, 그 말이 나오는 카드까지.`,
    path: "/concepts/",
    ...DEFAULT_OG,
  });
}

export default function ConceptsPage() {
  const entries = conceptEntries(getContent());
  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">개념 사전</h1>
      {/* 이게 무엇이고 어떤 자료로 만들었는지 한 줄(사용자 12/7 "Explainability가 중요") */}
      <p className="mt-3 leading-relaxed text-muted">
        카드에 나오는 철학 개념 {entries.length}개를 원어와 함께 한 줄로 풀었어요. 낱말마다 그 철학자의 원전에서 나오는 곳을 확인해
        출처로 적었고, 누르면 예시·출처와 그 말이 나오는 카드가 나와요. 가나다순.
      </p>
      <ConceptBrowser entries={entries} />
    </div>
  );
}
