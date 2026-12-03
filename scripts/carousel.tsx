import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { renderToStaticMarkup } from "react-dom/server";
import { hasPortrait, Silhouette } from "../src/components/avatar/Avatar";
import { PencilDefs } from "../src/components/avatar/PencilDefs";
import { quoteTypeMeaning } from "../src/components/explain/QuoteTypeLabel";
import { loadContent } from "../src/lib/content/load";
import type { Card, Content, Question } from "../src/lib/content/schema";
import { SITE_NAME, SITE_TAGLINE } from "../src/lib/site";

/**
 * npm run carousel — SNS 이미지를 out-marketing/에 그린다.
 * 캐러셀은 1080×1350(인스타그램 세로 4:5), 프로필 이미지는 1080×1080.
 *
 *   npm run carousel                       → 전부(프로필 + 고정 게시물 pin1~3 + 게시물 p1~p24)
 *   npm run carousel -- p1 pin3 profile    → 고른 것만
 *   npm run carousel -- work-late work-late-laozi work-late-seneca [--cta=test]
 *                                          → 질문 id + 카드 id로 바로 하나(카드 1장만 주면 '원문 한 문장'형 4장)
 *
 * 문구 원본: docs/marketing/launch-kit.md(프로필·고정 게시물), first-two-weeks.md(p1~6), weeks-3-4.md(p7~12), weeks-5-6.md(p13~18), weeks-7-8.md(p19~24).
 * 철학 내용은 카드 JSON(hook·excerpt·source·quoteType·limits)을 그대로 쓴다. 새 문장을 만들지 않는다.
 * 카드 장마다 인용 수준 라벨과 출처를 반드시 넣는다. og.tsx처럼 이 컴퓨터의 Chrome으로 그린다(CI에서 돌리지 않음).
 */

type Cta = "compare" | "test";
type Post = { id: string; question: string; cards: string[]; cta: Cta };

/** 질문 게시물 정의. */
const POSTS: Post[] = [
  { id: "p1", question: "work-late", cards: ["work-late-laozi", "work-late-seneca"], cta: "compare" },
  { id: "p2", question: "relation-gaze", cards: ["relation-gaze-kant", "relation-gaze-rousseau", "relation-gaze-confucius"], cta: "test" },
  { id: "p3", question: "work-rest", cards: ["work-rest-seneca", "work-rest-zhuangzi", "work-rest-schopenhauer"], cta: "compare" },
  { id: "p4", question: "relation-family", cards: ["relation-family-confucius", "relation-family-sartre"], cta: "test" },
  { id: "p5", question: "anxiety-anxiety", cards: ["anxiety-anxiety-wonhyo", "anxiety-anxiety-buddha", "anxiety-anxiety-kierkegaard"], cta: "compare" },
  { id: "p6", question: "relation-friends", cards: ["relation-friends-aristotle", "relation-friends-montaigne", "relation-friends-schopenhauer"], cta: "test" },
  // 3~4주 차(docs/marketing/weeks-3-4.md). 카드 1장짜리는 '원문 한 문장'형.
  { id: "p7", question: "work-money", cards: ["work-money-epicurus", "work-money-schopenhauer", "work-money-aristotle"], cta: "compare" },
  { id: "p8", question: "relation-forgive", cards: ["relation-forgive-buddha", "relation-forgive-confucius"], cta: "test" },
  { id: "p9", question: "anxiety-anger", cards: ["anxiety-anger-seneca"], cta: "compare" },
  { id: "p10", question: "life-death", cards: ["life-death-epicurus", "life-death-montaigne", "life-death-zhuangzi"], cta: "compare" },
  { id: "p11", question: "life-happiness", cards: ["life-happiness-epicurus", "life-happiness-aristotle"], cta: "test" },
  { id: "p12", question: "life-human", cards: ["life-human-kant"], cta: "compare" },
  // 5~6주 차(docs/marketing/weeks-5-6.md).
  { id: "p13", question: "life-freedom", cards: ["life-freedom-rousseau", "life-freedom-sartre"], cta: "compare" },
  { id: "p14", question: "work-success", cards: ["work-success-nietzsche", "work-success-socrates", "work-success-jeong-yakyong"], cta: "test" },
  { id: "p15", question: "relation-love", cards: ["relation-love-aristotle", "relation-love-buddha", "relation-love-plato"], cta: "compare" },
  { id: "p16", question: "anxiety-control", cards: ["anxiety-control-marcus-aurelius", "anxiety-control-nietzsche", "anxiety-control-laozi"], cta: "test" },
  { id: "p17", question: "work-meaning", cards: ["work-meaning-zhuangzi"], cta: "compare" },
  { id: "p18", question: "relation-alone", cards: ["relation-alone-epicurus", "relation-alone-buddha", "relation-alone-schopenhauer"], cta: "compare" },
  // 7~8주 차(docs/marketing/weeks-7-8.md). 이전 게시물과 카드가 겹치지 않게. p20·p22는 '반대편 답'(p9·p12의 짝).
  { id: "p19", question: "anxiety-meaning", cards: ["anxiety-meaning-nietzsche", "anxiety-meaning-sartre", "anxiety-meaning-schopenhauer"], cta: "compare" },
  { id: "p20", question: "anxiety-anger", cards: ["anxiety-anger-aristotle"], cta: "compare" },
  { id: "p21", question: "work-meaning", cards: ["work-meaning-marx", "work-meaning-epicurus"], cta: "test" },
  { id: "p22", question: "life-human", cards: ["life-human-rousseau"], cta: "compare" },
  { id: "p23", question: "work-rest", cards: ["work-rest-montaigne"], cta: "test" },
  { id: "p24", question: "anxiety-control", cards: ["anxiety-control-zhuangzi"], cta: "compare" },
];

/** 사이트 밝은 테마 토큰(globals.css)과 같은 값. 파랑은 라벨·"왜?"·행동 유도에만. */
const T = { bg: "#f6f6f3", surface: "#ffffff", ink: "#1d1e22", muted: "#5f616a", line: "#e2e2dd", accent: "#3446b8", soft: "#e8ebfa" };
/** 인용 수준 라벨. 설명 문구는 사이트(QuoteTypeLabel)에서 그대로 가져와 한곳에서 관리한다. */
const QUOTE_TYPES = ["direct", "paraphrase", "interpretation"] as const;
const QUOTE_TEXT = { direct: "직접 인용", paraphrase: "의역", interpretation: "해석" } as const;
const QUOTE_LABEL = Object.fromEntries(QUOTE_TYPES.map((t) => [t, { text: QUOTE_TEXT[t], meaning: quoteTypeMeaning(t) }])) as Record<
  (typeof QUOTE_TYPES)[number],
  { text: string; meaning: string }
>;

const W = 1080;
const H = 1350;
const OUT = "out-marketing";

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const face = (id: string, size: number) =>
  hasPortrait(id)
    ? `<img src="data:image/jpeg;base64,${readFileSync(`public/portraits/${id}.jpg`).toString("base64")}" width="${size}" height="${size}" style="border-radius:50%;object-fit:cover;display:block">`
    : renderToStaticMarkup(<Silhouette size={size} />);
/** 갈림길 마크(src/app/icon.svg와 같은 모양): 파란 바탕에 흰 Y자. */
const mark = (size: number) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${T.accent}"/><path d="M16 27v-9M16 18 9 7M16 18l7-11" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
/** 설명 캐러셀에서 카드 부분을 짚는 번호 표시. */
const badge = (n: number) =>
  `<span style="flex:none;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:50%;background:${T.accent};color:#fff;font-size:26px;font-weight:800">${n}</span>`;

/** 한 장의 틀: 배경·여백·아래쪽 이름표와 쪽 번호. */
const frame = (id: string, n: number, total: number, inner: string) =>
  `<section id="${id}-${n}" style="width:${W}px;height:${H}px;position:relative;background:${T.bg};box-sizing:border-box;padding:96px 88px 140px;overflow:hidden;display:flex;flex-direction:column">
    ${inner}
    <div style="position:absolute;left:88px;right:88px;bottom:56px;display:flex;align-items:center;justify-content:space-between;font-size:26px;color:${T.muted}">
      <div style="display:flex;align-items:center;gap:14px">${mark(40)}<b style="color:${T.ink}">${SITE_NAME}</b><span>${SITE_TAGLINE}</span></div>
      <span>${n} / ${total}</span>
    </div>
  </section>`;

const getQuestion = (c: Content, id: string) => {
  const q = c.topics.flatMap((t) => t.questions).find((x) => x.id === id);
  if (!q) throw new Error(`질문이 없습니다: ${id}`);
  return q;
};
const getCard = (c: Content, id: string) => {
  const card = c.cards.find((x) => x.id === id);
  if (!card) throw new Error(`카드가 없습니다: ${id}`);
  if (card.status !== "approved") console.warn(`주의: ${id}는 아직 검수 전(${card.status})입니다`);
  return card;
};
const person = (c: Content, id: string) => c.philosophers.find((p) => p.id === id)!;

/** 철학자 카드 한 장: 결론(hook) → 인용 수준 라벨 → 원문 발췌·출처 → 이 요약이 놓친 것. annotate면 부분마다 번호를 붙인다. */
function cardInner(c: Content, q: Question, k: Card, annotate = false) {
  const p = person(c, k.philosopher);
  const label = QUOTE_LABEL[k.quoteType];
  const axisName = q.axes.find((a) => a.id === k.axis)?.name ?? "";
  const b = (n: number) => (annotate ? badge(n) : "");
  return `<div style="display:flex;align-items:center;gap:32px">
      <div style="flex:none">${face(p.id, 180)}</div>
      <div><div style="font-size:52px;font-weight:800;color:${T.ink}">${esc(p.name)}</div>
        <div style="font-size:28px;color:${T.muted};margin-top:6px">${esc(p.years)}</div>
        <div style="display:inline-block;font-size:28px;color:${T.ink};border:2px solid ${T.line};background:${T.surface};border-radius:999px;padding:6px 22px;margin-top:14px">${esc(axisName)}</div></div>
    </div>
    <div style="font-size:66px;font-weight:800;color:${T.ink};line-height:1.3;margin-top:56px;letter-spacing:-1px">${esc(k.hook)}</div>
    <div style="display:flex;align-items:center;gap:16px;margin-top:24px">${b(1)}
      <span style="font-size:28px;font-weight:700;color:${T.accent};border:2px solid ${T.accent};border-radius:10px;padding:4px 16px">${label.text}</span>
      <span style="flex:1;font-size:24px;color:${T.muted};line-height:1.4">${label.meaning}</span>
    </div>
    <div style="margin-top:44px;background:${T.soft};border-left:8px solid ${T.accent};border-radius:0 20px 20px 0;padding:32px 36px">
      <div style="display:flex;gap:16px;align-items:flex-start">${b(2)}<div style="font-size:38px;color:${T.ink};line-height:1.5">“${esc(k.excerpt.ko)}”</div></div>
      <div style="display:flex;gap:16px;align-items:center;margin-top:18px">${b(3)}<div style="font-size:28px;color:${T.muted}">출처: 『${esc(k.source.book)}』 ${esc(k.source.location)}</div></div>
    </div>
    <div style="margin-top:auto;display:flex;gap:16px;align-items:flex-start">${b(4)}<div style="font-size:26px;color:${T.muted};line-height:1.5"><b style="color:${T.ink}">이 요약이 놓친 것</b> · ${esc(k.limits)}</div></div>`;
}

/** 큰 제목 + 본문 장(고정 게시물용). */
const textInner = (kicker: string, title: string, body: string, bottom = "") =>
  `<div style="font-size:34px;color:${T.accent};font-weight:700">${kicker}</div>
   <div style="font-size:76px;font-weight:800;color:${T.ink};line-height:1.25;margin-top:28px;letter-spacing:-1px">${title}</div>
   <div style="font-size:38px;color:${T.ink};line-height:1.6;margin-top:36px">${body}</div>
   ${bottom ? `<div style="margin-top:auto">${bottom}</div>` : ""}`;
const button = (text: string) =>
  `<div style="display:inline-block;background:${T.accent};color:#fff;font-size:40px;font-weight:700;border-radius:20px;padding:28px 44px">${text}</div>`;
const box = (title: string, body: string) =>
  `<div style="background:${T.surface};border:2px solid ${T.line};border-radius:24px;padding:28px 36px"><div style="font-size:36px;font-weight:700;color:${T.ink}">${title}</div><div style="font-size:30px;color:${T.muted};margin-top:10px;line-height:1.5">${body}</div></div>`;
const stack = (items: string[]) => `<div style="display:flex;flex-direction:column;gap:20px">${items.join("")}</div>`;

function renderPost(c: Content, post: Post) {
  const q = getQuestion(c, post.question);
  const cards = post.cards.map((id) => {
    const card = getCard(c, id);
    if (card.question !== q.id) throw new Error(`${id}는 ${q.id} 질문의 카드가 아닙니다`);
    return card;
  });
  const inners: string[] = [];

  // 1장: 질문
  inners.push(
    `<div style="font-size:34px;color:${T.muted}">오늘의 질문</div>
     <div style="font-size:84px;font-weight:800;color:${T.ink};line-height:1.25;margin-top:28px;letter-spacing:-1px">${esc(q.title)}</div>
     <div style="margin-top:auto;display:flex;gap:20px">${cards.map((k) => `<div style="border-radius:50%;box-shadow:0 0 0 8px ${T.surface}">${face(k.philosopher, 170)}</div>`).join("")}</div>
     <div style="font-size:34px;color:${T.ink};margin-top:40px">${cards.length > 1 ? `철학자 ${cards.length}명의 답이 갈립니다` : "한 철학자는 이렇게 답했습니다"} <span style="color:${T.accent}">→</span></div>`,
  );

  // 2장: 어디서 갈리나
  const usedAxes = q.axes.filter((a) => cards.some((k) => k.axis === a.id));
  inners.push(
    `<div style="font-size:34px;color:${T.accent};font-weight:700">어디서 갈리나</div>
     <div style="font-size:58px;font-weight:700;color:${T.ink};line-height:1.4;margin-top:28px">${esc(q.divide)}</div>
     <div style="margin-top:auto;display:flex;flex-direction:column;gap:24px">${usedAxes
       .map(
         (a) => `<div style="background:${T.surface};border:2px solid ${T.line};border-radius:24px;padding:32px 36px">
           <div style="font-size:38px;font-weight:700;color:${T.ink}">${esc(a.name)}</div>
           <div style="font-size:30px;color:${T.muted};margin-top:10px">${cards
             .filter((k) => k.axis === a.id)
             .map((k) => esc(person(c, k.philosopher).name))
             .join(" · ")}</div></div>`,
       )
       .join("")}</div>`,
  );

  // 철학자 카드 장
  for (const k of cards) inners.push(cardInner(c, q, k));

  // 마지막 장: 행동 유도
  const cta =
    post.cta === "test"
      ? { head: "나는 누구와 닮았을까?", body: "25문항 성향 테스트로 나와 가장 닮은 철학자를 찾아보세요. 결과마다 '왜 이 사람인지' 근거가 함께 나옵니다.", button: "나와 닮은 철학자 찾기" }
      : { head: "당신은 어느 쪽인가요?", body: "사이트에서 이 질문의 '어디서 갈리나'와 카드마다 원문·위치·이 요약이 놓친 것을 볼 수 있어요.", button: "어디서 갈리나 보기" };
  inners.push(
    `<div style="font-size:34px;color:${T.muted}">${esc(q.title)}</div>
     <div style="font-size:84px;font-weight:800;color:${T.ink};line-height:1.25;margin-top:40px">${cta.head}</div>
     <div style="font-size:38px;color:${T.ink};line-height:1.55;margin-top:36px">${cta.body}</div>
     <div style="margin-top:auto;align-self:flex-start;background:${T.accent};color:#fff;font-size:40px;font-weight:700;border-radius:20px;padding:28px 44px">${cta.button} · 프로필 링크</div>
     <div style="font-size:28px;color:${T.muted};margin-top:28px">댓글로 어느 쪽인지 남겨 주세요. 저장해 두고 다시 꺼내 보기도 좋아요.</div>`,
  );
  return inners;
}

/** 고정 게시물 3개(docs/marketing/launch-kit.md). 숫자·질문·카드는 콘텐츠에서 읽어 와 실제와 어긋나지 않게 한다. */
const GUIDE_CARD = "life-happiness-aristotle";
const PINNED: { id: string; build: (c: Content) => string[] }[] = [
  {
    id: "pin1",
    build: (c) => {
      const questions = c.topics.flatMap((t) => t.questions);
      const death = getQuestion(c, "life-death");
      const names = (ids: string[]) => ids.map((id) => person(c, id).name).join(" · ");
      return [
        `<div style="margin:auto 0;display:flex;flex-direction:column;align-items:flex-start;gap:40px">${mark(200)}
           <div style="font-size:120px;font-weight:800;color:${T.ink};letter-spacing:-2px">${SITE_NAME}</div>
           <div style="font-size:60px;font-weight:700;color:${T.ink};line-height:1.3">${SITE_TAGLINE}</div>
           <div style="font-size:36px;color:${T.muted};line-height:1.5">일상 질문 하나에 철학자들의 답을 나란히 놓고, 어디서 갈리는지 봅니다. <span style="color:${T.accent}">→</span></div></div>`,
        textInner(
          "이런 질문을 다뤄요",
          `일·관계·불안·인생,<br>질문 ${questions.length}개`,
          "정답을 알려 주는 곳이 아니라, 생각이 갈리는 지점을 보여 주는 곳이에요.",
          stack(["work-late", "relation-gaze", "anxiety-anxiety", "life-death"].map((id) => box(esc(getQuestion(c, id).title), ""))),
        ),
        textInner(
          "같은 질문, 다른 답",
          esc(death.title),
          esc(death.divide),
          stack(death.axes.map((a) => box(esc(a.name), names(a.philosophers)))),
        ),
        textInner(
          "명언 계정과 다른 점",
          "모든 카드에<br>출처가 있어요",
          "원문과 위치, 철학자 말 그대로인지(직접 인용) 풀어 쓴 건지(의역) 우리 해석인지(해석) 표시하고, '이 요약이 놓친 것'까지 함께 적어요.",
        ),
        textInner(
          "지금 둘러보기",
          `질문 ${questions.length}개 · 철학자 ${c.philosophers.length}명<br>카드 ${c.cards.filter((k) => k.status === "approved").length}장`,
          "나와 가장 닮은 철학자를 찾는 25문항 테스트도 있어요. 수익 목적 없는 개인 프로젝트예요.",
          button("프로필 링크에서 보기"),
        ),
      ];
    },
  },
  {
    id: "pin2",
    build: (c) => [
      `<div style="font-size:34px;color:${T.accent};font-weight:700">성향 테스트</div>
       <div style="font-size:96px;font-weight:800;color:${T.ink};line-height:1.2;margin-top:28px;letter-spacing:-1px">나와 가장 닮은<br>철학자는?</div>
       <div style="margin-top:auto;display:flex;flex-wrap:wrap;gap:20px">${["socrates", "nietzsche", "zhuangzi", "buddha", "seneca", "confucius", "schopenhauer", "epicurus"]
         .map((id) => `<div style="border-radius:50%;box-shadow:0 0 0 6px ${T.surface}">${face(id, 190)}</div>`)
         .join("")}</div>`,
      textInner(
        "어떻게 하나요",
        "일상 질문 25개,<br>한 화면에 하나씩",
        "주말에 뭘 하는지, 실수했을 때 어떤 생각이 드는지. 정답은 없고, 가장 가까운 답을 고르면 돼요.",
        stack([box("철학자 " + c.philosophers.length + "명 중에서", "내 답과 성향이 가장 가까운 사람을 찾아요")]),
      ),
      textInner(
        "결과에는 근거가 있어요",
        "왜 이 사람인지<br>보여 드려요",
        "결과는 이렇게 나와요.",
        stack([
          box("가장 닮은 철학자", "나와 그 사람의 성향 막대를 나란히"),
          box("그다음 2명, 가장 먼 1명", "비교해 보면 내 생각이 더 또렷해져요"),
          box("근거", "어떤 답이 어느 쪽에 점수를 줬는지 하나씩"),
        ]),
      ),
      textInner(
        "해 보기",
        "나는 누구와<br>닮았을까?",
        "결과 화면을 스토리에 공유해 주세요. 친구와 결과를 비교해 보는 것도 재미있어요.",
        button("나와 닮은 철학자 찾기 · 프로필 링크"),
      ),
    ],
  },
  {
    id: "pin3",
    build: (c) => {
      const k = getCard(c, GUIDE_CARD);
      const q = getQuestion(c, k.question);
      return [
        textInner("카드 읽는 법", "명언이 아니라,<br>출처가 있는 요약", "카드 한 장에 무엇이 들어 있는지, 어디를 보면 되는지 알려 드릴게요. <span style=\"color:" + T.accent + "\">→</span>"),
        textInner(
          "인용 수준 라벨",
          "이 문장은<br>누구의 말인가?",
          "굵은 한 줄 아래 파란 라벨이 늘 붙어 있어요.",
          stack(Object.values(QUOTE_LABEL).map((l) => box(l.text, l.meaning))),
        ),
        cardInner(c, q, k, true),
        textInner(
          "앞 장의 번호",
          "어디를 보면<br>되나요",
          "",
          stack([
            box("1  인용 수준", "굵은 한 줄이 철학자 말 그대로인지, 풀어 쓴 건지, 우리 해석인지. 원문 발췌는 언제나 그대로"),
            box("2  원문 발췌", "원어 원문에서 직접 옮긴 문장. 번역서 문장을 그대로 쓰지 않아요"),
            box("3  출처", "책 이름과 권·장·절. 직접 찾아볼 수 있게"),
            box("4  이 요약이 놓친 것", "짧게 줄이면서 빠진 맥락이나 반론"),
          ]),
        ),
        textInner(
          "함께 고쳐 가요",
          "틀린 곳이<br>보이면 알려 주세요",
          "번역이나 출처, 해석이 이상하면 사이트의 '의견 보내기'로 알려 주세요. 확인해서 카드를 고칩니다.",
          button("프로필 링크 → 의견 보내기"),
        ),
      ];
    },
  },
];

/** 프로필 이미지 1080×1080: 파란 바탕에 흰 갈림길 마크. 동그랗게 잘려도 마크가 남도록 가운데 60% 안에. */
const profileHtml = `<section id="profile" style="width:1080px;height:1080px;background:${T.accent};display:flex;align-items:center;justify-content:center">
  <svg width="560" height="560" viewBox="0 0 32 32"><path d="M16 27v-9M16 18 9 7M16 18l7-11" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
</section>`;

type Job = { id: string; label: string; inners: string[] };

function jobs(c: Content, args: string[]): { list: Job[]; profile: boolean } {
  const cta: Cta = args.includes("--cta=test") ? "test" : "compare";
  const rest = args.filter((a) => !a.startsWith("--"));
  const known = new Set(["profile", ...PINNED.map((p) => p.id), ...POSTS.map((p) => p.id)]);
  const pick = (id: string) => rest.length === 0 || rest.includes(id);
  if (rest.length > 0 && !rest.every((a) => known.has(a))) {
    const [question, ...cards] = rest;
    if (cards.length < 1) throw new Error("사용법: npm run carousel -- <질문id> <카드id> [카드id...] [--cta=test]");
    return { list: [{ id: question, label: question, inners: renderPost(c, { id: question, question, cards, cta }) }], profile: false };
  }
  return {
    profile: pick("profile"),
    list: [
      ...PINNED.filter((p) => pick(p.id)).map((p) => ({ id: p.id, label: "고정 게시물", inners: p.build(c) })),
      ...POSTS.filter((p) => pick(p.id)).map((p) => ({ id: p.id, label: p.question, inners: renderPost(c, p) })),
    ],
  };
}

async function main() {
  const c = loadContent();
  const { list, profile } = jobs(c, process.argv.slice(2));
  const sections = list.flatMap((j) => j.inners.map((inner, i) => frame(j.id, i + 1, j.inners.length, inner)));
  const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;font-family:'Pretendard','Apple SD Gothic Neo','Noto Sans KR',sans-serif;word-break:keep-all}</style>${renderToStaticMarkup(<PencilDefs />)}${profile ? profileHtml : ""}${sections.join("")}`;

  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.setContent(html);
  mkdirSync(OUT, { recursive: true });
  if (profile) {
    await page.locator("#profile").screenshot({ path: `${OUT}/profile.png`, type: "png" });
    console.log(`프로필 이미지 1080×1080 → ${OUT}/profile.png`);
  }
  for (const j of list) {
    const dir = `${OUT}/${j.id}`;
    mkdirSync(dir, { recursive: true });
    for (let n = 1; n <= j.inners.length; n++) {
      const el = page.locator(`#${j.id}-${n}`);
      // 글이 길어 한 장을 넘치면 잘리므로 알려 준다(이미지를 일일이 열지 않아도 되게).
      if (await el.evaluate((s) => s.scrollHeight > s.clientHeight)) console.warn(`주의: ${j.id} ${n}장 글이 넘칩니다`);
      await el.screenshot({ path: `${dir}/${String(n).padStart(2, "0")}.png`, type: "png" });
    }
    console.log(`${j.id} (${j.label}) ${j.inners.length}장 → ${dir}/`);
  }
  await browser.close();
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
