import { notFound } from "next/navigation";
import { getContent } from "@/lib/content/data";
import { philosopherPayload, philosopherPayloadIds } from "@/lib/content/philosopher-payload";

/**
 * /data/p/<철학자id>.json — 결과 화면의 철학자 팝업이 열 때 받아 그리는 철학자 페이지 내용(src/lib/content/philosopher-payload.ts).
 * 정적 내보내기라 빌드 때 철학자마다 파일 하나가 생긴다.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return philosopherPayloadIds(getContent()).map((id) => ({ file: `${id}.json` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const payload = philosopherPayload(getContent(), file.replace(/\.json$/, ""));
  if (!payload) notFound();
  return Response.json(payload);
}
