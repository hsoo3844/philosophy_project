import type { MetadataRoute } from "next";
import { getContent, visibleTopics } from "@/lib/content/data";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/** 검색엔진용 주소 목록. 결과 페이지(/result)는 답이 없으면 계열 소개뿐이라 넣지 않는다. */
export default function sitemap(): MetadataRoute.Sitemap {
  const c = getContent();
  const paths = [
    "/",
    "/test/",
    "/about/",
    "/privacy/",
    "/philosophers/",
    ...c.topics.map((t) => `/topics/${t.id}/`),
    ...visibleTopics(c).flatMap((t) => t.questions.map((q) => `/q/${q.id}/`)),
    ...c.philosophers.map((p) => `/philosophers/${p.id}/`),
  ];
  return paths.map((p) => ({ url: SITE_URL + p }));
}
