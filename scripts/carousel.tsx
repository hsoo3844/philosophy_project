import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { renderToStaticMarkup } from "react-dom/server";
import { hasPortrait, Silhouette } from "../src/components/avatar/Avatar";
import { PencilDefs } from "../src/components/avatar/PencilDefs";
import { loadContent } from "../src/lib/content/load";
import type { Content } from "../src/lib/content/schema";
import { SITE_NAME, SITE_TAGLINE } from "../src/lib/site";

/**
 * npm run carousel — SNS 캐러셀 이미지(1080×1350, 인스타그램 세로 4:5)를 out-marketing/에 그린다.
 *
 *   npm run carousel                       → 아래 POSTS 전부(first-two-weeks.md p1~p6, weeks-3-4.md p7~p12)
 *   npm run carousel -- p1 p3              → 고른 게시물만
 *   npm run carousel -- work-late work-late-laozi work-late-seneca [--cta=test]
 *                                          → 질문 id + 카드 id로 바로 하나(카드 1장만 주면 '원문 한 문장'형 4장)
 *
 * 철학 내용은 카드 JSON(hook·excerpt·source·quoteType·limits)을 그대로 쓴다. 새 문장을 만들지 않는다.
 * 카드 장마다 인용 수준 라벨과 출처를 반드시 넣는다. og.tsx처럼 이 컴퓨터의 Chrome으로 그린다(CI에서 돌리지 않음).
 */

type Cta = "compare" | "test";
type Post = { id: string; question: string; cards: string[]; cta: Cta };

/** 게시물 정의. 문구는 docs/marketing/first-two-weeks.md, weeks-3-4.md와 맞춘다. */
const POSTS: Post[] = [
  { id: "p1", question: "work-late", cards: ["work-late-laozi", "work-late-seneca"], cta: "compare" },
  { id: "p2", question: "relation-gaze", cards: ["relation-gaze-schopenhauer", "relation-gaze-rousseau", "relation-gaze-confucius"], cta: "test" },
  { id: "p3", question: "work-rest", cards: ["work-rest-seneca", "work-rest-zhuangzi", "work-rest-schopenhauer"], cta: "compare" },
  { id: "p4", question: "relation-family", cards: ["relation-family-confucius", "relation-family-sartre"], cta: "test" },
  { id: "p5", question: "anxiety-anxiety", cards: ["anxiety-anxiety-epicurus", "anxiety-anxiety-buddha", "anxiety-anxiety-kierkegaard"], cta: "compare" },
  { id: "p6", question: "relation-friends", cards: ["relation-friends-aristotle", "relation-friends-montaigne", "relation-friends-schopenhauer"], cta: "test" },
  // 3~4주 차(docs/marketing/weeks-3-4.md). 카드 1장짜리는 '원문 한 문장'형.
  { id: "p7", question: "work-money", cards: ["work-money-epicurus", "work-money-schopenhauer", "work-money-aristotle"], cta: "compare" },
  { id: "p8", question: "relation-forgive", cards: ["relation-forgive-buddha", "relation-forgive-confucius"], cta: "test" },
  { id: "p9", question: "anxiety-anger", cards: ["anxiety-anger-seneca"], cta: "compare" },
  { id: "p10", question: "life-death", cards: ["life-death-epicurus", "life-death-montaigne", "life-death-zhuangzi"], cta: "compare" },
  { id: "p11", question: "life-happiness", cards: ["life-happiness-epicurus", "life-happiness-aristotle"], cta: "test" },
  { id: "p12", question: "life-human", cards: ["life-human-kant"], cta: "compare" },
];

/** 사이트 밝은 테마 토큰(globals.css)과 같은 값. 파랑은 라벨·"왜?"·행동 유도에만. */
const T = { bg: "#f6f6f3", surface: "#ffffff", ink: "#1d1e22", muted: "#5f616a", line: "#e2e2dd", accent: "#3446b8", soft: "#e8ebfa" };
const QUOTE_LABEL = {
  direct: { text: "직접 인용", meaning: "철학자의 문장을 그대로 옮겼습니다" },
  paraphrase: { text: "의역", meaning: "철학자의 말을 뜻이 바뀌지 않게 풀어 썼습니다" },
  interpretation: { text: "해석", meaning: "철학자의 생각을 우리가 정리한 문장입니다" },
} as const;

const W = 1080;
const H = 1350;
const OUT = "out-marketing";

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const face = (id: string, size: number) =>
  hasPortrait(id)
    ? `<img src="data:image/jpeg;base64,${readFileSync(`public/portraits/${id}.jpg`).toString("base64")}" width="${size}" height="${size}" style="border-radius:50%;object-fit:cover;display:block">`
    : renderToStaticMarkup(<Silhouette size={size} />);
const mark = (size: number) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${T.accent}"/><path d="M16 27v-9M16 18 9 7M16 18l7-11" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function render(c: Content, post: Post) {
  const q = c.topics.flatMap((t) => t.questions).find((x) => x.id === post.question);
  if (!q) throw new Error(`질문이 없습니다: ${post.question}`);
  const cards = post.cards.map((id) => {
    const card = c.cards.find((x) => x.id === id);
    if (!card) throw new Error(`카드가 없습니다: ${id}`);
    if (card.question !== q.id) throw new Error(`${id}는 ${q.id} 질문의 카드가 아닙니다`);
    if (card.status !== "approved") console.warn(`주의: ${id}는 아직 검수 전(${card.status})입니다`);
    return card;
  });
  const person = (id: string) => c.philosophers.find((p) => p.id === id)!;
  const axisName = (id: string) => q.axes.find((a) => a.id === id)?.name ?? "";
  const total = cards.length + 3;

  const slide = (n: number, inner: string) =>
    `<section id="${post.id}-${n}" style="width:${W}px;height:${H}px;position:relative;background:${T.bg};box-sizing:border-box;padding:96px 88px 140px;overflow:hidden;display:flex;flex-direction:column">
      ${inner}
      <div style="position:absolute;left:88px;right:88px;bottom:56px;display:flex;align-items:center;justify-content:space-between;font-size:26px;color:${T.muted}">
        <div style="display:flex;align-items:center;gap:14px">${mark(40)}<b style="color:${T.ink}">${SITE_NAME}</b><span>${SITE_TAGLINE}</span></div>
        <span>${n} / ${total}</span>
      </div>
    </section>`;

  const slides: string[] = [];

  // 1장: 질문
  slides.push(
    slide(
      1,
      `<div style="font-size:34px;color:${T.muted}">오늘의 질문</div>
       <div style="font-size:84px;font-weight:800;color:${T.ink};line-height:1.25;margin-top:28px;letter-spacing:-1px">${esc(q.title)}</div>
       <div style="margin-top:auto;display:flex;gap:20px">${cards.map((k) => `<div style="border-radius:50%;box-shadow:0 0 0 8px ${T.surface}">${face(k.philosopher, 170)}</div>`).join("")}</div>
       <div style="font-size:34px;color:${T.ink};margin-top:40px">${cards.length > 1 ? `철학자 ${cards.length}명의 답이 갈립니다` : "한 철학자는 이렇게 답했습니다"} <span style="color:${T.accent}">→</span></div>`,
    ),
  );

  // 2장: 어디서 갈리나
  const usedAxes = q.axes.filter((a) => cards.some((k) => k.axis === a.id));
  slides.push(
    slide(
      2,
      `<div style="font-size:34px;color:${T.accent};font-weight:700">어디서 갈리나</div>
       <div style="font-size:58px;font-weight:700;color:${T.ink};line-height:1.4;margin-top:28px">${esc(q.divide)}</div>
       <div style="margin-top:auto;display:flex;flex-direction:column;gap:24px">${usedAxes
         .map(
           (a) => `<div style="background:${T.surface};border:2px solid ${T.line};border-radius:24px;padding:32px 36px">
             <div style="font-size:38px;font-weight:700;color:${T.ink}">${esc(a.name)}</div>
             <div style="font-size:30px;color:${T.muted};margin-top:10px">${cards
               .filter((k) => k.axis === a.id)
               .map((k) => esc(person(k.philosopher).name))
               .join(" · ")}</div></div>`,
         )
         .join("")}</div>`,
    ),
  );

  // 철학자 카드 장: 결론(hook) → 인용 수준 라벨 → 원문 발췌·출처 → 이 요약이 놓친 것
  cards.forEach((k, i) => {
    const p = person(k.philosopher);
    const label = QUOTE_LABEL[k.quoteType];
    slides.push(
      slide(
        i + 3,
        `<div style="display:flex;align-items:center;gap:32px">
           <div style="flex:none">${face(p.id, 180)}</div>
           <div><div style="font-size:52px;font-weight:800;color:${T.ink}">${esc(p.name)}</div>
             <div style="font-size:28px;color:${T.muted};margin-top:6px">${esc(p.years)}</div>
             <div style="display:inline-block;font-size:28px;color:${T.ink};border:2px solid ${T.line};background:${T.surface};border-radius:999px;padding:6px 22px;margin-top:14px">${esc(axisName(k.axis))}</div></div>
         </div>
         <div style="font-size:66px;font-weight:800;color:${T.ink};line-height:1.3;margin-top:56px;letter-spacing:-1px">${esc(k.hook)}</div>
         <div style="display:flex;align-items:center;gap:16px;margin-top:24px">
           <span style="font-size:28px;font-weight:700;color:${T.accent};border:2px solid ${T.accent};border-radius:10px;padding:4px 16px">${label.text}</span>
           <span style="font-size:26px;color:${T.muted}">${label.meaning}</span>
         </div>
         <div style="margin-top:44px;background:${T.soft};border-left:8px solid ${T.accent};border-radius:0 20px 20px 0;padding:32px 36px">
           <div style="font-size:38px;color:${T.ink};line-height:1.5">“${esc(k.excerpt.ko)}”</div>
           <div style="font-size:28px;color:${T.muted};margin-top:18px">출처: 『${esc(k.source.book)}』 ${esc(k.source.location)}</div>
         </div>
         <div style="margin-top:auto;font-size:26px;color:${T.muted};line-height:1.5"><b style="color:${T.ink}">이 요약이 놓친 것</b> · ${esc(k.limits)}</div>`,
      ),
    );
  });

  // 마지막 장: 행동 유도
  const cta =
    post.cta === "test"
      ? { head: "나는 누구와 닮았을까?", body: "25문항 성향 테스트로 나와 가장 닮은 철학자를 찾아보세요. 결과마다 '왜 이 사람인지' 근거가 함께 나옵니다.", button: "나와 닮은 철학자 찾기" }
      : { head: "당신은 어느 쪽인가요?", body: "사이트에서 이 질문의 '어디서 갈리나'와 카드마다 원문·위치·이 요약이 놓친 것을 볼 수 있어요.", button: "어디서 갈리나 보기" };
  slides.push(
    slide(
      total,
      `<div style="font-size:34px;color:${T.muted}">${esc(q.title)}</div>
       <div style="font-size:84px;font-weight:800;color:${T.ink};line-height:1.25;margin-top:40px">${cta.head}</div>
       <div style="font-size:38px;color:${T.ink};line-height:1.55;margin-top:36px">${cta.body}</div>
       <div style="margin-top:auto;align-self:flex-start;background:${T.accent};color:#fff;font-size:40px;font-weight:700;border-radius:20px;padding:28px 44px">${cta.button} · 프로필 링크</div>
       <div style="font-size:28px;color:${T.muted};margin-top:28px">댓글로 어느 쪽인지 남겨 주세요. 저장해 두고 다시 꺼내 보기도 좋아요.</div>`,
    ),
  );
  return slides;
}

function parsePosts(args: string[]): Post[] {
  const cta: Cta = args.includes("--cta=test") ? "test" : "compare";
  const rest = args.filter((a) => !a.startsWith("--"));
  if (rest.length === 0) return POSTS;
  if (rest.every((a) => POSTS.some((p) => p.id === a))) return POSTS.filter((p) => rest.includes(p.id));
  const [question, ...cards] = rest;
  if (cards.length < 1) throw new Error("사용법: npm run carousel -- <질문id> <카드id> [카드id...] [--cta=test]");
  return [{ id: question, question, cards, cta }];
}

async function main() {
  const c = loadContent();
  const posts = parsePosts(process.argv.slice(2));
  const rendered = posts.map((p) => ({ post: p, slides: render(c, p) }));
  const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;font-family:'Pretendard','Apple SD Gothic Neo','Noto Sans KR',sans-serif;word-break:keep-all}</style>${renderToStaticMarkup(<PencilDefs />)}${rendered.flatMap((r) => r.slides).join("")}`;

  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.setContent(html);
  for (const { post, slides } of rendered) {
    const dir = `${OUT}/${post.id}`;
    mkdirSync(dir, { recursive: true });
    for (let n = 1; n <= slides.length; n++) {
      const el = page.locator(`#${post.id}-${n}`);
      // 글이 길어 한 장을 넘치면 잘리므로 알려 준다(이미지를 일일이 열지 않아도 되게).
      if (await el.evaluate((s) => s.scrollHeight > s.clientHeight)) console.warn(`주의: ${post.id} ${n}장 글이 넘칩니다`);
      await el.screenshot({ path: `${dir}/${String(n).padStart(2, "0")}.png`, type: "png" });
    }
    console.log(`${post.id} (${post.question}) ${slides.length}장 → ${dir}/`);
  }
  await browser.close();
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
