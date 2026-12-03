import { ldString } from "@/lib/seo/jsonld";

/** 구조화 데이터(JSON-LD) 한 덩어리. 화면에는 아무것도 그리지 않는다. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldString(data) }} />;
}
