import { conceptEntries, conceptHref } from "@/lib/concepts/catalog";
import { visibleCorrections } from "@/lib/content/corrections-data";
import { publishedCards, publishedThinker, visibleTopics } from "@/lib/content/data";
import type { Correction } from "@/lib/content/corrections";
import { mythHref } from "@/lib/content/myth-labels";
import type { Myth } from "@/lib/content/myths";
import { isActivePerson } from "@/lib/people/active";
import type { Content } from "@/lib/content/schema";

export type SitemapEntry = { path: string; lastModified?: string };

/** 날짜 문자열(YYYY-MM-DD) 중 가장 늦은 것. 없으면 undefined. */
const latest = (dates: (string | null | undefined)[]) =>
  dates.filter((d): d is string => Boolean(d)).sort().at(-1);

/**
 * 사이트맵에 넣을 주소와 마지막 수정일(lastmod).
 *
 * 넣는 것: 홈, 성향 테스트 시작, 소개, 정정 기록(lastmod = 공개 대상 정정의 가장 늦은 날), 철학자 목록, 공개 카드가 있는 대주제·질문, 철학자 페이지,
 *          '그 말, 진짜?' 목록·항목(approved가 있을 때만, lastmod = 검수일), 개념 사전 목록·항목(공개 카드가 있는 approved, lastmod = 검수일).
 * 빼는 것: 결과(/result/, 답이 해시(#a=)에 있어 주소마다 내용이 같다), 어드민, 의견 보내기(noindex), 1단계 테스트 /test/quick/(초안, noindex),
 *          개인정보처리방침(검색 유입 가치가 없다), 카드가 모두 초안인 질문·대주제.
 *
 * lastmod는 콘텐츠 기준: 질문 = 그 질문 공개 카드의 가장 늦은 승인일(reviewedAt),
 * 대주제 = 그 안 질문들의 가장 늦은 날, 철학자 = 그 사람 카드·심화 내용(thinker)의 가장 늦은 승인일,
 * 홈·철학자 목록 = 전체에서 가장 늦은 날. 콘텐츠 날짜가 없는 화면(테스트·소개)은 lastmod를 넣지 않는다
 * (빌드 시각을 넣으면 매번 바뀐 것처럼 보여 오히려 신호가 흐려진다).
 */
export function sitemapEntries(content: Content, drafts = false, corrections: Correction[] = [], myths: Myth[] = []): SitemapEntry[] {
  const cards = publishedCards(content, drafts);
  const topics = visibleTopics(content, drafts);
  const questionDate = new Map(
    topics.flatMap((t) =>
      t.questions.map((q) => [q.id, latest(cards.filter((c) => c.question === q.id).map((c) => c.reviewedAt))] as const),
    ),
  );
  const people = content.philosophers
    .map((p) => {
      const thinker = publishedThinker(content, p.id, drafts);
      const own = cards.filter((c) => c.philosopher === p.id);
      return { id: p.id, hasContent: own.length > 0 || thinker !== null, date: latest([...own.map((c) => c.reviewedAt), thinker?.reviewedAt]) };
    })
    // 카드도 심화 내용도 없는 사람은 '준비 중' 화면이라 빼 둔다(공개되면 자동으로 들어간다).
    .filter((p) => p.hasContent);
  const all = latest([...questionDate.values(), ...people.map((p) => p.date)]);

  return [
    { path: "/", lastModified: all },
    { path: "/test/" },
    { path: "/about/" },
    { path: "/corrections/", lastModified: latest(visibleCorrections(content, corrections, drafts).map((x) => x.date)) },
    { path: "/philosophers/", lastModified: all },
    ...topics.map((t) => ({ path: `/topics/${t.id}/`, lastModified: latest(t.questions.map((q) => questionDate.get(q.id))) })),
    ...topics.flatMap((t) => t.questions.map((q) => ({ path: `/q/${q.id}/`, lastModified: questionDate.get(q.id) }))),
    ...people.map((p) => ({ path: `/philosophers/${p.id}/`, lastModified: p.date })),
    ...mythEntries(myths, drafts),
    ...conceptSitemap(content, drafts),
  ];
}

/** 가짜 명언 목록·항목(공개 항목이 없으면 페이지도 없으니 넣지 않는다). */
function mythEntries(myths: Myth[], drafts: boolean): SitemapEntry[] {
  const shown = myths.filter((m) => (m.status === "approved" || drafts) && isActivePerson(m.philosopher));
  if (shown.length === 0) return [];
  return [
    { path: "/myths/", lastModified: latest(shown.map((m) => m.reviewedAt)) },
    ...shown.map((m) => ({ path: mythHref(m.id), lastModified: m.reviewedAt ?? undefined })),
  ];
}

/** 개념 사전 목록·항목. */
function conceptSitemap(content: Content, drafts: boolean): SitemapEntry[] {
  const shown = conceptEntries(content, drafts);
  if (shown.length === 0) return [];
  return [
    { path: "/concepts/", lastModified: latest(shown.map((e) => e.reviewedAt)) },
    ...shown.map((e) => ({ path: conceptHref(e.id), lastModified: e.reviewedAt ?? undefined })),
  ];
}
