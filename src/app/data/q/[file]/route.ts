import { notFound } from "next/navigation";
import { getContent } from "@/lib/content/data";
import { payloadQuestionIds, questionPayload } from "@/lib/content/question-payload";

/**
 * /data/q/<질문id>.json — 홈 팝업이 열 때 받아 그리는 질문 내용(src/lib/content/question-payload.ts).
 * 정적 내보내기라 빌드 때 질문마다 파일 하나가 생긴다.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return payloadQuestionIds(getContent()).map((id) => ({ file: `${id}.json` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const payload = questionPayload(getContent(), file.replace(/\.json$/, ""));
  if (!payload) notFound();
  return Response.json(payload);
}
