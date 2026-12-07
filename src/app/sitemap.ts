import type { MetadataRoute } from "next";
import { loadCorrections } from "@/lib/content/corrections-data";
import { getContent } from "@/lib/content/data";
import { loadMyths } from "@/lib/content/myths-data";
import { sitemapEntries } from "@/lib/seo/sitemap";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/** 검색엔진용 주소 목록. 무엇을 넣고 빼는지는 src/lib/seo/sitemap.ts. */
export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries(getContent(), false, loadCorrections(), loadMyths()).map((e) => ({
    url: SITE_URL + e.path,
    ...(e.lastModified ? { lastModified: e.lastModified } : {}),
  }));
}
