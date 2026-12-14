import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadCorrections, visibleCorrections } from "../src/lib/content/corrections-data";
import { loadContent } from "../src/lib/content/load";
import { activeContent } from "../src/lib/people/active";
import { mythHref } from "../src/lib/content/myth-labels";
import { loadMyths, publishedMyths } from "../src/lib/content/myths-data";
import { INSTAGRAM, SITE_URL } from "../src/lib/site";
import { scriptSrc } from "./csp-lib";

/**
 * 빌드 결과(out/) 검사: 링크 미리보기 meta와 구조화 데이터(JSON-LD)가 실제 HTML에 들어갔는지.
 * `npm run build` 뒤에 돈다. out/이 없으면 건너뛰고(npm run check는 빌드 전에 돈다),
 * CI는 빌드 다음 단계에서 REQUIRE_OUT=1로 돌려 out/이 없으면 실패하게 한다.
 * 배포 빌드(approved 카드만)를 기준으로 본다.
 */
const OUT = "out";
const hasOut = existsSync(`${OUT}/index.html`);
if (process.env.REQUIRE_OUT === "1" && !hasOut) throw new Error("out/이 없습니다. npm run build 먼저.");

// build:e2e는 성장 콘텐츠 예시(content/_examples/)를 넣어 빌드한다. 같은 콘텐츠로 검사해야 예시 초안이 새는지도 본다.
process.env.GROWTH_EXAMPLES ??= "1";
const c = activeContent(loadContent()); // 사이트와 같게 숨긴 철학자(people/active.ts)를 뺀다
const approved = c.cards.filter((x) => x.status === "approved");
const visibleQuestions = c.topics.flatMap((t) => t.questions).filter((q) => approved.some((x) => x.question === q.id));

const html = (path: string) => readFileSync(`${OUT}${path}index.html`, "utf8");

/** <meta property|name="key" content="…"> 값들. */
function meta(doc: string, key: string) {
  return [...doc.matchAll(/<meta\s[^>]*>/g)]
    .map((m) => m[0])
    .filter((tag) => tag.includes(`property="${key}"`) || tag.includes(`name="${key}"`))
    .map((tag) => decode(/content="([^"]*)"/.exec(tag)?.[1] ?? ""));
}
const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

type Ld = Record<string, unknown> & { "@type"?: string; "@graph"?: Ld[] };
function jsonLd(doc: string): Ld[] {
  return [...doc.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]) as Ld);
}
const types = (lds: Ld[]) => lds.flatMap((l) => (l["@graph"] ?? [l]).map((x) => x["@type"]));
/** script·style을 뺀 본문(화면에 그려지는 HTML). */
const body = (doc: string) => decode(doc.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, ""));

describe.skipIf(!hasOut || process.env.SHOW_DRAFTS === "1")("배포 빌드에 초안 화면(물어보기) 없음", () => {
  it("out/chat/이 없고, 홈·메뉴에 '물어보기' 입구가 없다(미리보기 빌드에서만)", () => {
    expect(existsSync(`${OUT}/chat`)).toBe(false);
    const doc = html("/");
    expect(doc).not.toContain('href="/chat/"');
    expect(doc).not.toContain("내 고민을 철학자들에게 물어보기");
  });
});

describe.skipIf(!hasOut || process.env.ADMIN_SITE === "1")("본 빌드에 어드민 없음", () => {
  it("out/admin/이 만들어지지 않는다(어드민은 ADMIN_SITE=1 빌드에서만)", () => {
    expect(existsSync(`${OUT}/admin`)).toBe(false);
    expect(existsSync(`${OUT}/admin.html`)).toBe(false);
  });
});

describe.skipIf(!hasOut)("지인 검증 참여 화면(링크를 받은 사람만)", () => {
  it("검색 제외, 사이트맵·홈 링크에 없음", () => {
    for (const page of ["/verify/", "/verify/survey/"]) expect(meta(html(page), "robots")[0]).toContain("noindex");
    expect(readFileSync(`${OUT}/sitemap.xml`, "utf8")).not.toContain("/verify/");
    expect(html("/")).not.toContain('href="/verify/');
  });
});

describe.skipIf(!hasOut)("이지선다 테스트 /test/quick/(초안, 12/10부터 테스트 기본)", () => {
  it("검색 제외·사이트맵에 없음, /test/ 주 버튼과 홈 테스트 링크가 이지선다로", () => {
    expect(meta(html("/test/quick/"), "robots")[0]).toContain("noindex");
    expect(readFileSync(`${OUT}/sitemap.xml`, "utf8")).not.toContain("/test/quick/");
    // 사용자 12/10 "테스트 기본을 이지선다로"·"메인 페이지의 테스트 링크도 이지선다로"
    const start = html("/test/").match(/<a[^>]*class="[^"]*btn-primary[^"]*"[^>]*>시작하기<\/a>/)?.[0] ?? "";
    expect(start).toContain('href="/test/quick/"'); // 주 버튼 = 이지선다
    expect(html("/test/")).toMatch(/href="#full"[^>]*>.*자세한 테스트\(\d+문항\)/); // 보조 = 자세한 테스트
    const homeMain = html("/").match(/<main[\s\S]*<\/main>/)?.[0] ?? "";
    expect(homeMain).toContain('href="/test/quick/"'); // 홈 테스트 링크 = 이지선다
    expect(homeMain).not.toContain('href="/test/"'); // 홈 본문에서 기존 테스트로 가는 링크 없음(아래 탭 '테스트'는 /test/ 그대로)
  });

  it("결말 공유 페이지(12/14): 검색 제외·사이트맵에 없음, 결말 OG 이미지", () => {
    const doc = html("/test/quick/ending/lean-epicurean-community/");
    expect(meta(doc, "robots")[0]).toContain("noindex");
    expect(meta(doc, "og:image")[0]).toBe(`${SITE_URL}/og/quick/lean-epicurean-community.jpg`);
    expect(existsSync(`${OUT}/og/quick/lean-epicurean-community.jpg`)).toBe(true);
    expect(readFileSync(`${OUT}/sitemap.xml`, "utf8")).not.toContain("/test/quick/ending/");
  });
});

describe.skipIf(!hasOut)("빌드된 HTML의 meta·JSON-LD", () => {
  it("모든 페이지에 WebSite JSON-LD가 하나", () => {
    expect(types(jsonLd(html("/"))).filter((t) => t === "WebSite")).toHaveLength(1);
  });

  it("WebSite sameAs에 인스타그램, 꼬리말·소개에 새 탭 텍스트 링크(추적 스크립트 없음)", () => {
    const site = jsonLd(html("/")).flatMap((l) => l["@graph"] ?? [l]).find((x) => x["@type"] === "WebSite")!;
    expect(site.sameAs).toEqual([INSTAGRAM.url]);
    for (const page of ["/", "/about/"]) {
      const doc = html(page);
      expect(doc).toMatch(new RegExp(`<a[^>]*href="${INSTAGRAM.url}"[^>]*target="_blank"[^>]*rel="noopener"`));
      expect(doc).not.toContain("instagram.com/embed");
      expect(doc).not.toMatch(/<script[^>]*instagram/);
    }
  });

  it.each(visibleQuestions.map((q) => [q.id, q] as const))("질문 %s: 제목·설명·OG·트위터·정식 주소·JSON-LD", (id, q) => {
    const doc = html(`/q/${id}/`);
    const image = `${SITE_URL}/og/q/${id}.jpg`;
    expect(meta(doc, "og:image")).toContain(image);
    expect(meta(doc, "twitter:image")).toContain(image);
    expect(meta(doc, "og:title")[0]).toBe(q.title);
    expect(meta(doc, "description")[0].startsWith(q.divide)).toBe(true);
    expect(meta(doc, "og:site_name")).toHaveLength(1);
    expect(doc).toContain(`<link rel="canonical" href="${SITE_URL}/q/${id}/"/>`);
    expect(existsSync(`${OUT}/og/q/${id}.jpg`)).toBe(true);

    const page = jsonLd(doc).flatMap((l) => l["@graph"] ?? []).find((x) => x["@type"] === "WebPage") as
      | { name: string; hasPart: { text: string; spokenByCharacter: { name: string } }[] }
      | undefined;
    expect(page?.name).toBe(q.title);
    const cards = approved.filter((x) => x.question === id);
    expect(page?.hasPart).toHaveLength(cards.length);
    // 구조화 데이터의 인용문·철학자 이름은 화면(HTML 본문)에도 있어야 한다
    const shown = body(doc);
    for (const part of page!.hasPart) {
      expect(shown).toContain(part.text);
      expect(shown).toContain(part.spokenByCharacter.name);
    }
  });

  it.each(c.philosophers.map((p) => [p.id, p] as const))("철학자 %s: OG·설명·Person", (id, p) => {
    const doc = html(`/philosophers/${id}/`);
    expect(meta(doc, "og:image")).toContain(`${SITE_URL}/og/${id}.jpg`);
    expect(meta(doc, "description")[0]).toContain(p.intro);
    expect(types(jsonLd(doc))).toContain("Person");
  });

  it("대주제 페이지: 설명과 CollectionPage", () => {
    for (const t of c.topics.filter((t) => t.questions.some((q) => visibleQuestions.includes(q)))) {
      const doc = html(`/topics/${t.id}/`);
      expect(meta(doc, "description")[0]).toContain(t.name);
      expect(types(jsonLd(doc))).toContain("CollectionPage");
    }
  });

  it("페이지마다 설명 문장이 다르다", () => {
    const paths = [
      "/",
      "/test/",
      "/about/",
      "/corrections/",
      "/philosophers/",
      ...visibleQuestions.map((q) => `/q/${q.id}/`),
      ...c.topics.map((t) => `/topics/${t.id}/`),
      ...c.philosophers.map((p) => `/philosophers/${p.id}/`),
    ];
    const descriptions = paths.map((p) => meta(html(p), "description")[0]);
    expect(new Set(descriptions).size).toBe(paths.length);
  });

  it("sitemap.xml: 결과·어드민 없음, 질문은 모두 lastmod와 함께", () => {
    const xml = readFileSync(`${OUT}/sitemap.xml`, "utf8");
    expect(xml).not.toMatch(/\/(result|admin|feedback)\//);
    for (const q of visibleQuestions) {
      expect(xml).toMatch(new RegExp(`<loc>${SITE_URL}/q/${q.id}/</loc>\\s*<lastmod>`));
    }
  });

  it("정정 기록: /corrections/ 페이지가 공개 대상만 보이고, 정정이 있는 카드 상세에 '고친 기록'이 있다", () => {
    const list = visibleCorrections(c, loadCorrections(), false);
    const doc = body(html("/corrections/"));
    for (const x of list) expect(doc).toContain(x.summary);
    const card = list.find((x) => x.target.type === "card");
    if (card) {
      const k = approved.find((x) => x.id === card.target.id)!;
      expect(body(html(`/q/${k.question}/`))).toMatch(/정정 \d+건/);
      expect(readFileSync(`${OUT}/data/q/${k.question}.json`, "utf8")).toContain(card.summary);
    }
    expect(html("/").includes('href="/corrections/"')).toBe(true);
  });

  it("공개 카드마다 '원문 한 장' 이미지가 있고, 카드 상세가 그 파일을 가리킨다(npm run card-images)", () => {
    const missing = approved.filter((k) => !existsSync(`${OUT}/card/${k.id}.jpg`)).map((k) => k.id);
    expect(missing).toEqual([]);
    const k = approved.find((x) => visibleQuestions.some((q) => q.id === x.question))!;
    expect(html(`/q/${k.question}/`)).toContain(`href="/card/${k.id}.jpg"`);
  });
});

/** out/ 아래 모든 파일 경로(out/ 기준). */
function walk(dir: string, base = ""): string[] {
  return readdirSync(`${dir}/${base}`, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(dir, `${base}${e.name}/`) : [`${base}${e.name}`],
  );
}

describe.skipIf(!hasOut)("공개 카드가 없는 질문은 배포 빌드 어디에도 없다", () => {
  // 원본 콘텐츠 기준: 초안뿐인 질문 + 명단을 줄여(people/active.ts) 숨긴 질문(관점 2개 미만)
  const all = loadContent();
  const shownIds = new Set(visibleQuestions.map((q) => q.id));
  const hidden = all.topics.flatMap((t) => t.questions).filter((q) => !shownIds.has(q.id));
  // 명단으로 숨긴 질문은 승인 카드라 이미지(public/card·og, 장부 포함)가 그대로 있다. 그 질문은 페이지·데이터·사이트맵만 본다.
  const approvedAll = new Set(all.cards.filter((x) => x.status === "approved").map((x) => x.question));
  const image = (f: string) => /^(card|og)\//.test(f);
  const inFile = (f: string) => hidden.filter((q) => !(image(f) && approvedAll.has(q.id)));
  it.skipIf(hidden.length === 0)("페이지·데이터·사이트맵·이미지에 id·제목이 없음", () => {
    const leaks: string[] = [];
    for (const f of walk(OUT)) {
      for (const q of inFile(f)) if (f.includes(q.id)) leaks.push(`${f} (경로에 ${q.id})`);
      if (!/\.(html|txt|json|xml|js|rsc)$/.test(f)) continue;
      const text = readFileSync(`${OUT}/${f}`, "utf8");
      for (const q of inFile(f)) {
        if (text.includes(q.id)) leaks.push(`${f} (${q.id})`);
        else if (text.includes(q.title)) leaks.push(`${f} (제목 '${q.title}')`);
      }
    }
    expect(leaks, `숨은 질문이 배포 빌드에 새어 나감:\n${leaks.join("\n")}`).toEqual([]);
  });
});

describe.skipIf(!hasOut)("성장 콘텐츠: 초안 문구는 배포 빌드 어디에도 없다", () => {
  const draftTexts = [
    ...c.practices.flatMap((p) => p.items.filter((x) => x.status !== "approved").flatMap((x) => [x.how, x.why, x.limits])),
    ...c.asks.flatMap((a) => [
      ...a.askYou.filter((x) => x.status !== "approved").map((x) => x.question),
      ...(a.toOpposite && a.toOpposite.status !== "approved" ? [a.toOpposite.text, a.toOpposite.why] : []),
    ]),
    ...c.crises.filter((x) => x.status !== "approved").flatMap((x) => [x.story, x.heldOnto]),
  ];
  it.skipIf(draftTexts.length === 0)("페이지·데이터에 초안 실천·질문·한마디·이야기가 없음", () => {
    const leaks: string[] = [];
    for (const f of walk(OUT)) {
      if (!/\.(html|txt|json|js|rsc)$/.test(f)) continue;
      const text = readFileSync(`${OUT}/${f}`, "utf8");
      for (const t of draftTexts) if (text.includes(t)) leaks.push(`${f}: ${t.slice(0, 30)}`);
    }
    expect(leaks, `초안 성장 콘텐츠가 배포 빌드에 새어 나감:\n${leaks.join("\n")}`).toEqual([]);
  });

  const approvedPages = c.philosophers.flatMap((p) => {
    const items = c.practices.find((x) => x.thinker === p.id)?.items.filter((x) => x.status === "approved") ?? [];
    const crisis = c.crises.find((x) => x.thinker === p.id && x.status === "approved");
    return items.length || crisis ? [[p.id, items.map((x) => x.how), crisis?.story ?? null] as const] : [];
  });
  it.skipIf(approvedPages.length === 0).each(approvedPages)("철학자 %s: 승인된 실천·이야기가 페이지에 있음", (id, hows, story) => {
    const doc = body(html(`/philosophers/${id}/`));
    for (const h of hows) expect(doc).toContain(h);
    if (story) expect(doc).toContain(story);
  });
});

describe.skipIf(!hasOut)("CSP script-src(계획서 H5): 인라인 스크립트는 해시로만", () => {
  it("모든 HTML에 script-src <meta>가 하나, 그 페이지의 실행되는 인라인 스크립트 해시가 모두 들어 있다", () => {
    const bad: string[] = [];
    for (const f of walk(OUT)) {
      if (!f.endsWith(".html")) continue;
      const doc = readFileSync(`${OUT}/${f}`, "utf8");
      const metas = [...doc.matchAll(/<meta http-equiv="Content-Security-Policy" content="([^"]*)"\/>/g)];
      if (metas.length !== 1) {
        bad.push(`${f}: CSP <meta> ${metas.length}개`);
        continue;
      }
      const policy = metas[0][1];
      if (doc.indexOf(metas[0][0]) > doc.indexOf("<script")) bad.push(`${f}: CSP <meta>가 첫 스크립트보다 뒤`);
      if (policy !== scriptSrc(doc.replace(metas[0][0], ""))) bad.push(`${f}: 해시가 지금 HTML과 다름(빌드 뒤 HTML을 고쳤나?)`);
      if (/unsafe-inline|unsafe-eval|\*/.test(policy)) bad.push(`${f}: 너무 넓은 허용`);
    }
    expect(bad, bad.join("\n")).toEqual([]);
  });

  it("응답 헤더의 connect-src는 이 사이트와 Cloudflare Web Analytics 수집 주소뿐", () => {
    const csp = /Content-Security-Policy:([^\n]*)/.exec(readFileSync(`${OUT}/_headers`, "utf8"))?.[1] ?? "";
    expect(csp).toContain("connect-src 'self' https://cloudflareinsights.com");
    expect(csp).not.toMatch(/connect-src[^;]*\*/);
  });
});

describe.skipIf(!hasOut || process.env.SHOW_DRAFTS === "1")("개념 풀이: 초안은 배포 빌드에 없음", () => {
  it("초안 풀이의 정의 문장이 쟁점 페이지·질문 JSON 어디에도 없고, 승인된 것(build:e2e 예시)은 질문 JSON에 있다", () => {
    const drafts = (c.concepts ?? []).filter((x) => x.status !== "approved");
    const shown = (c.concepts ?? []).filter((x) => x.status === "approved");
    const files = [
      ...readdirSync(`${OUT}/q`).map((d) => `${OUT}/q/${d}/index.html`),
      ...readdirSync(`${OUT}/data/q`).map((f) => `${OUT}/data/q/${f}`),
    ].filter(existsSync);
    const all = files.map((f) => readFileSync(f, "utf8")).join("\n");
    // 따옴표는 HTML·JSON에서 바뀔 수 있어 따옴표 없는 가장 긴 토막으로 찾는다
    const probe = (t: string) => t.split(/['"‘’“”]/).sort((a, b) => b.length - a.length)[0];
    for (const x of drafts) expect(all.includes(probe(x.definition)), `초안 새어 나옴: ${x.id}`).toBe(false);
    for (const x of shown) {
      const q = c.cards.find((card) => card.id === x.cards[0])!.question;
      expect(readFileSync(`${OUT}/data/q/${q}.json`, "utf8")).toContain(x.definition);
    }
  });
});

describe.skipIf(!hasOut)("'그 말, 진짜?'(/myths/): 공개 항목만, 하나도 없으면 페이지·메뉴·사이트맵에도 없음", () => {
  const myths = loadMyths();
  const drafts = process.env.SHOW_DRAFTS === "1";
  const shown = publishedMyths(myths, drafts); // 숨긴 철학자(people/active.ts)의 항목은 빠진다
  const xml = () => readFileSync(`${OUT}/sitemap.xml`, "utf8");

  it.skipIf(shown.length > 0)("공개 항목이 없으면 out/myths/·메뉴 항목·사이트맵 주소가 없다", () => {
    expect(existsSync(`${OUT}/myths`)).toBe(false);
    expect(html("/")).not.toContain('href="/myths/"');
    expect(xml()).not.toContain("/myths/");
  });

  it.skipIf(shown.length === 0)("목록: 메뉴에서 들어가고, 설명·정식 주소·사이트맵, 공개 항목의 문장이 모두 있다", () => {
    expect(html("/")).toContain('href="/myths/"');
    const doc = html("/myths/");
    expect(meta(doc, "description")[0]).toMatch(/^철학자 이름으로 도는 명언 \d+개/);
    expect(doc).toContain(`<link rel="canonical" href="${SITE_URL}/myths/"/>`);
    for (const m of shown) expect(body(doc)).toContain(m.claim);
    // 사이트맵은 늘 배포 기준(approved)이라 초안 미리보기 빌드에서는 비어 있을 수 있다
    if (!drafts) expect(xml()).toContain(`<loc>${SITE_URL}/myths/</loc>`);
  });

  it.skipIf(shown.length === 0).each(shown.map((m) => [m.id, m] as const))("항목 %s: 단독 페이지·설명·OG·정식 주소·사이트맵", (id, m) => {
    const doc = html(mythHref(id));
    expect(meta(doc, "description")[0]).toBe(m.summary);
    expect(meta(doc, "og:image")).toContain(`${SITE_URL}/og/default.jpg`);
    expect(doc).toContain(`<link rel="canonical" href="${SITE_URL}${mythHref(id)}"/>`);
    const shownText = body(doc);
    for (const t of [m.claim, m.summary, m.quote.ko, m.quote.text, m.meaning]) expect(shownText).toContain(t);
    if (!drafts) expect(xml()).toContain(`<loc>${SITE_URL}${mythHref(id)}</loc>`);
  });

  const hidden = drafts ? [] : myths.filter((m) => m.status !== "approved");
  it.skipIf(hidden.length === 0)("초안 항목의 문장·주소는 배포 빌드 어디에도 없다", () => {
    const leaks: string[] = [];
    for (const f of walk(OUT)) {
      for (const m of hidden) if (f.includes(`myths/${m.id}`)) leaks.push(`${f} (경로에 ${m.id})`);
      if (!/\.(html|txt|json|xml|js|rsc)$/.test(f)) continue;
      const text = readFileSync(`${OUT}/${f}`, "utf8");
      for (const m of hidden) for (const t of [m.summary, m.meaning, m.quote.ko]) if (text.includes(t)) leaks.push(`${f}: ${t.slice(0, 30)}`);
    }
    expect(leaks, `초안 가짜 명언이 배포 빌드에 새어 나감:\n${leaks.join("\n")}`).toEqual([]);
  });
});

describe.skipIf(!hasOut || process.env.SHOW_DRAFTS === "1")("개념 사전(/concepts/, 12/7): 공개 개념만, 탭·정식 주소·사이트맵", () => {
  const cardIds = new Set(approved.map((x) => x.id));
  const shown = (c.concepts ?? []).filter((x) => x.status === "approved" && [...x.cards, ...x.related].some((id) => cardIds.has(id)));
  const drafts = (c.concepts ?? []).filter((x) => x.status !== "approved");
  const xml = () => readFileSync(`${OUT}/sitemap.xml`, "utf8");

  it("목록: 모든 페이지의 탭에서 들어가고, 정식 주소·사이트맵, 공개 개념만", () => {
    expect(html("/")).toContain('href="/concepts/"');
    const doc = html("/concepts/");
    expect(doc).toContain(`<link rel="canonical" href="${SITE_URL}/concepts/"/>`);
    expect(xml()).toContain(`<loc>${SITE_URL}/concepts/</loc>`);
    for (const x of shown) expect(doc).toContain(x.definition);
    for (const x of drafts) expect(existsSync(`${OUT}/concepts/${x.id}/index.html`), `초안 주소: ${x.id}`).toBe(false);
  });

  it.each(shown.map((x) => [x.id, x] as const))("항목 %s: 단독 페이지·설명·정식 주소·사이트맵", (id, x) => {
    const doc = html(`/concepts/${id}/`);
    expect(meta(doc, "description")[0]).toBe(x.definition);
    expect(doc).toContain(`<link rel="canonical" href="${SITE_URL}/concepts/${id}/"/>`);
    expect(xml()).toContain(`<loc>${SITE_URL}/concepts/${id}/</loc>`);
  });
});
