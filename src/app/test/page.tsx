import type { Metadata } from "next";
import { TestFlow } from "@/components/test/TestFlow";
import { getContent } from "@/lib/content/data";

export const metadata: Metadata = {
  title: "사유 성향 테스트",
  description: "일상 질문에 답하면 나와 가장 닮은 철학자가 누구인지, 왜 그런지 보여줍니다",
};

export default function TestPage() {
  const { test, schools, philosophers } = getContent();
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="sr-only">사유 성향 테스트</h1>
      <TestFlow test={test} schools={schools} philosophers={philosophers} />
    </div>
  );
}
