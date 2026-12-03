import { hasPortrait, portraitPath } from "@/components/avatar/Avatar";
import { publishedCards, publishedThinker, visibleTopics } from "@/lib/content/data";
import type { Content, Philosopher, Question, Topic } from "@/lib/content/schema";
import { INSTAGRAM, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";

/**
 * 구조화 데이터(JSON-LD, schema.org). 검색엔진이 페이지 내용을 기계적으로 읽게 돕는 표기.
 *
 * 원칙(검색엔진 가이드라인): 화면에 실제로 있는 내용만 넣는다. 점수·평점·FAQ처럼 화면에 없는 것,
 * 리치 결과를 노린 과장(예: 질문 페이지를 QAPage로 꾸미기)은 넣지 않는다.
 * 카드의 인용문(excerpt)은 '자세히'를 펼치면 보이는 문장이고 HTML에도 들어 있어 넣는다.
 */

type Ld = Record<string, unknown>;

const WEBSITE_ID = `${SITE_URL}/#website`;
const abs = (path: string) => SITE_URL + path;

function breadcrumb(items: { name: string; path: string }[]): Ld {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.path) })),
  };
}

function personRef(p: Philosopher): Ld {
  return { "@type": "Person", name: p.name, url: abs(`/philosophers/${p.id}/`) };
}

/** 사이트 전체(WebSite). 레이아웃에 한 번. 검색창이 없어서 SearchAction은 넣지 않는다. */
export function websiteLd(description: string): Ld {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: SITE_NAME,
    description: `${SITE_TAGLINE}. ${description}`,
    url: abs("/"),
    inLanguage: "ko",
    sameAs: [INSTAGRAM.url],
  };
}

/**
 * 질문 페이지: WebPage + 빵부스러기 + 카드마다 Quotation(인용문·철학자·책).
 * 질문에 하나의 정답이 있는 것처럼 보이게 하는 QAPage·FAQPage는 쓰지 않는다(여러 관점을 나란히 두는 페이지라서).
 */
export function questionLd(content: Content, topic: Topic, question: Question, description: string, drafts?: boolean): Ld {
  const people = new Map(content.philosophers.map((p) => [p.id, p]));
  const axes = new Map(question.axes.map((a) => [a.id, a.name]));
  const cards = publishedCards(content, drafts).filter((c) => c.question === question.id);
  // 화면 순서(갈래 순서 → 갈래 안 철학자 순서)대로
  const ordered = question.axes.flatMap((a) =>
    a.philosophers.flatMap((pid) => cards.filter((c) => c.axis === a.id && c.philosopher === pid)),
  );
  const path = `/q/${question.id}/`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${abs(path)}#webpage`,
        url: abs(path),
        name: question.title,
        description,
        inLanguage: "ko",
        isPartOf: { "@id": WEBSITE_ID },
        primaryImageOfPage: { "@type": "ImageObject", url: abs(`/og/q/${question.id}.jpg`), width: 1200, height: 630 },
        breadcrumb: breadcrumb([
          { name: topic.name, path: `/topics/${topic.id}/` },
          { name: question.title, path },
        ]),
        hasPart: ordered.map((card) => {
          const p = people.get(card.philosopher)!;
          return {
            "@type": "Quotation",
            "@id": `${abs(path)}#${card.id}`,
            url: `${abs(path)}#${card.id}`,
            text: card.excerpt.ko,
            inLanguage: "ko",
            // 원어 문장(펼친 카드의 '원문 보기'에 있다)
            translationOfWork: { "@type": "Quotation", text: card.excerpt.original, inLanguage: card.excerpt.lang },
            spokenByCharacter: personRef(p),
            isBasedOn: { "@type": "Book", name: card.source.book, author: { "@type": "Person", name: p.name } },
            // 이 카드가 놓인 갈래(관점 이름)와 키워드: 화면의 갈래 제목·태그 그대로
            about: axes.get(card.axis),
            keywords: card.tags.join(", "),
          };
        }),
      },
    ],
  };
}

/** 철학자 페이지: WebPage(about = Person) + 빵부스러기. 생몰 연도는 표기가 제각각(BC·세기경)이라 화면 문자열을 description에만 둔다. */
export function philosopherLd(content: Content, p: Philosopher, description: string, drafts?: boolean): Ld {
  const path = `/philosophers/${p.id}/`;
  const thinker = publishedThinker(content, p.id, drafts);
  const school = content.schools.find((s) => s.id === p.school);
  const person: Ld = {
    "@type": "Person",
    "@id": `${abs(path)}#person`,
    name: p.name,
    description: `${p.years}. ${p.intro}`,
    url: abs(path),
    ...(hasPortrait(p.id) ? { image: abs(portraitPath(p.id)) } : {}),
    // 핵심 개념(화면 '핵심 개념')과 사상 계열(화면 '사상 계열')
    knowsAbout: [...(school ? [`${school.name} 계열`] : []), ...(thinker ? thinker.concepts.map((c) => c.term) : [])],
  };
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${abs(path)}#webpage`,
        url: abs(path),
        name: p.name,
        description,
        inLanguage: "ko",
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": `${abs(path)}#person` },
        mainEntity: { "@id": `${abs(path)}#person` },
        breadcrumb: breadcrumb([
          { name: "홈", path: "/" },
          { name: "철학자", path: "/philosophers/" },
          { name: p.name, path },
        ]),
      },
      person,
    ],
  };
}

/** 대주제 페이지: CollectionPage(질문 목록) + 빵부스러기. */
export function topicLd(content: Content, topic: Topic, description: string, drafts?: boolean): Ld {
  const path = `/topics/${topic.id}/`;
  const questions = visibleTopics(content, drafts).find((t) => t.id === topic.id)?.questions ?? [];
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${abs(path)}#webpage`,
    url: abs(path),
    name: topic.name,
    description,
    inLanguage: "ko",
    isPartOf: { "@id": WEBSITE_ID },
    breadcrumb: breadcrumb([
      { name: "홈", path: "/" },
      { name: topic.name, path },
    ]),
    mainEntity: {
      "@type": "ItemList",
      itemListElement: questions.map((q, i) => ({ "@type": "ListItem", position: i + 1, name: q.title, url: abs(`/q/${q.id}/`) })),
    },
  };
}

/** <script type="application/ld+json"> 안에 넣을 문자열. `</script>`로 끊기지 않게 <를 이스케이프한다. */
export function ldString(data: Ld) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
