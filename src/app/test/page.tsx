import type { Metadata } from "next";
import { DEFAULT_OG, pageMeta } from "@/lib/seo/meta";
import { TestFlow } from "@/components/test/TestFlow";
import { getContent } from "@/lib/content/data";

export const metadata: Metadata = pageMeta({
  title: "사유 성향 테스트",
  description: `일상 질문 ${getContent().test.questions.length}개에 답하면 나와 가장 닮은 철학자가 누구인지, 어떤 답 때문에 그렇게 나왔는지 함께 보여줍니다.`,
  path: "/test/",
  ...DEFAULT_OG,
});

export default function TestPage() {
  const { test, schools, philosophers } = getContent();
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="sr-only">사유 성향 테스트</h1>
      <TestFlow test={test} schools={schools} philosophers={philosophers} />
    </div>
  );
}
