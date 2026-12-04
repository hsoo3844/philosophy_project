import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { renderToStaticMarkup } from "react-dom/server";
import { PencilDefs } from "../src/components/avatar/PencilDefs";
import { loadContent } from "../src/lib/content/load";
import type { Content } from "../src/lib/content/schema";
import { SITE_NAME, SITE_TAGLINE } from "../src/lib/site";
import { cardInner, esc, getCard, getQuestion, H, mark, person, QUOTE_LABEL, ringFace, schoolMark, sheet, T, W } from "./card-sheet";
import { schoolColor } from "../src/lib/school-colors";

/** 인스타그램·스레드 계정(사용자가 만듦, 2026-12-03). 캐러셀 장마다 오른쪽 아래에 쪽 번호와 함께 넣는다. */
const SNS_HANDLE = "@gal.lim.gil";

/**
 * npm run carousel — SNS 이미지를 out-marketing/에 그린다.
 * 캐러셀은 1080×1350(인스타그램 세로 4:5), 프로필 이미지는 1080×1080.
 *
 *   npm run carousel                       → 전부(프로필 + 고정 게시물 pin1~3 + 게시물 p1~p29 + 특별 게시물 p30~p33)
 *   npm run carousel -- p1 pin3 profile    → 고른 것만
 *   npm run carousel -- upload [p1 p2 …]   → 그린 뒤 out-marketing/upload/에 올릴 순서대로 폴더를 모으고 caption.txt를 함께 넣는다
 *                                            (폰으로 폴더째 보내 바로 올리기용. 문구는 docs/marketing/posting-kit.md)
 *   npm run carousel -- work-late work-late-laozi work-late-seneca [--cta=test]
 *                                          → 질문 id + 카드 id로 바로 하나(카드 1장만 주면 '원문 한 문장'형 4장)
 *
 * 문구 원본: docs/marketing/launch-kit.md(프로필·고정 게시물), first-two-weeks.md(p1~6), weeks-3-4.md(p7~12), weeks-5-6.md(p13~18), weeks-7-8.md(p19~24).
 * 철학 내용은 카드 JSON(hook·excerpt·source·quoteType·limits)을 그대로 쓴다. 새 문장을 만들지 않는다.
 * 카드 장(cardInner)은 scripts/card-sheet.tsx에 있다(카드 이미지 저장과 공용). 카드 장마다 인용 수준 라벨과 출처를 반드시 넣는다. og.tsx처럼 이 컴퓨터의 Chrome으로 그린다(CI에서 돌리지 않음).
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
  // 9~10주 차(docs/marketing/weeks-9-10.md) A·B 형식. 12/3 전체 승인 뒤. D(철학자 소개)·E(설명)는 형식 추가 뒤.
  { id: "p25", question: "relation-marriage", cards: ["relation-marriage-kierkegaard", "relation-marriage-montaigne", "relation-marriage-nietzsche"], cta: "compare" },
  { id: "p26", question: "work-ai", cards: ["work-ai-marx", "work-ai-kant"], cta: "test" },
  { id: "p27", question: "work-exam", cards: ["work-exam-confucius", "work-exam-laozi"], cta: "compare" },
  { id: "p28", question: "anxiety-empty", cards: ["anxiety-empty-kierkegaard", "anxiety-empty-laozi", "anxiety-empty-confucius"], cta: "compare" },
  { id: "p29", question: "relation-lean", cards: ["relation-lean-montaigne", "relation-lean-simone-weil", "relation-lean-kant"], cta: "compare" },
];

const OUT = "out-marketing";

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
     <div style="margin-top:auto;display:flex;gap:20px">${cards.map((k) => ringFace(k.philosopher, person(c, k.philosopher).school, 170, 6, 4)).join("")}</div>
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
      ? { head: "나는 누구와 닮았을까?", body: "짧은 성향 테스트로 나와 가장 닮은 철학자를 찾아보세요. 결과마다 '왜 이 사람인지' 근거가 함께 나옵니다.", button: "나와 닮은 철학자 찾기" }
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
      // 숫자는 사이트에 실제로 보이는 것만: 공개 카드가 있는 질문·철학자, 공개 카드.
      const published = c.cards.filter((k) => k.status === "approved");
      const questions = c.topics.flatMap((t) => t.questions).filter((q) => published.some((k) => k.question === q.id));
      const thinkers = c.philosophers.filter((p) => published.some((k) => k.philosopher === p.id));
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
          `질문 ${questions.length}개 · 철학자 ${thinkers.length}명<br>카드 ${published.length}장`,
          "나와 가장 닮은 철학자를 찾는 짧은 성향 테스트도 있어요. 수익 목적 없는 개인 프로젝트예요.",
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
         .map((id) => ringFace(id, person(c, id).school, 190, 6, 4))
         .join("")}</div>`,
      textInner(
        "어떻게 하나요",
        "일상 질문,<br>한 화면에 하나씩",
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

/**
 * 특별 게시물(docs/marketing/weeks-9-10.md). 질문 하나에 묶이지 않는 형식.
 * - 철학자 소개(D): 표지(초상·생각의 결·소개 한 줄) → 대표 카드의 굵은 한 줄 + 인용 수준 + 출처(발췌는 싣지 않음:
 *   보호 저작물도 안전하게) → '이 사람도 흔들렸다' 한 줄 + 출처 → 행동 유도. 공개(approved) 카드·이야기만 쓴다.
 * - 설명(E): '생각의 결은 학파가 아니에요'. 결 이름·한 줄·뿌리는 content/schools.json 그대로, 색은 src/lib/school-colors.ts.
 */
const chip = (school: string, name: string, size = 28) => {
  const col = schoolColor(school);
  return `<span style="display:inline-flex;align-items:center;gap:10px;background:${col.soft};color:${col.fg};border:2px solid ${col.line};border-radius:999px;padding:6px 20px;font-size:${size}px;font-weight:700"><span style="width:14px;height:14px;border-radius:50%;background:${col.fg}"></span>${esc(name)}</span>`;
};

function profilePost(c: Content, thinker: string, cardIds: string[]): string[] {
  const p = person(c, thinker);
  const cards = cardIds.map((id) => getCard(c, id));
  for (const k of cards) if (k.philosopher !== thinker) throw new Error(`${k.id}는 ${thinker}의 카드가 아닙니다`);
  const crisis = c.crises.find((x) => x.thinker === thinker && x.status === "approved");
  const school = c.schools.find((s) => s.id === p.school);
  const slides = [
    `<div style="font-size:34px;color:${T.muted}">새로 온 철학자</div>
     <div style="display:flex;align-items:center;gap:40px;margin-top:48px">${ringFace(p.id, p.school, 260, 10, 8)}
       <div><div style="font-size:84px;font-weight:800;color:${T.ink};letter-spacing:-1px">${esc(p.name)}</div>
         <div style="font-size:32px;color:${T.muted};margin-top:8px">${esc(p.years)}</div>
         <div style="font-size:30px;color:${T.ink};margin-top:20px">${schoolMark(c, p.school, 30)}</div></div></div>
     <div style="font-size:40px;color:${T.ink};line-height:1.55;margin-top:56px">${esc(p.intro)}</div>
     <div style="margin-top:auto;font-size:34px;color:${T.ink}">이런 질문에 이렇게 답했어요 <span style="color:${T.accent}">→</span></div>`,
    `<div style="font-size:34px;color:${T.accent};font-weight:700">${esc(p.name)}의 답</div>
     <div style="display:flex;flex-direction:column;gap:28px;margin-top:40px">${cards
       .map((k) => {
         const q = getQuestion(c, k.question);
         const label = QUOTE_LABEL[k.quoteType];
         return `<div style="background:${T.surface};border:2px solid ${T.line};border-radius:24px;padding:30px 34px">
           <div style="font-size:26px;color:${T.muted}">${esc(q.title)}</div>
           <div style="font-size:46px;font-weight:800;color:${T.ink};line-height:1.3;margin-top:10px">${esc(k.hook)}</div>
           <div style="display:flex;align-items:center;gap:14px;margin-top:14px;flex-wrap:wrap"><span style="font-size:24px;font-weight:700;color:${T.accent};border:2px solid ${T.accent};border-radius:10px;padding:2px 12px">${label.text}</span>
             <span style="font-size:24px;color:${T.muted}">『${esc(k.source.book)}』 ${esc(k.source.location.length > 40 ? k.source.location.slice(0, 40) + "…" : k.source.location)}</span></div></div>`;
       })
       .join("")}</div>
     <div style="margin-top:auto;font-size:24px;color:${T.muted};line-height:1.5">파란 라벨은 굵은 한 줄에 대한 것이에요. 직접 인용 = 철학자의 문장 그대로, 의역 = 뜻을 풀어 씀, 해석 = 우리가 정리한 문장. 원문과 '이 요약이 놓친 것'은 사이트 카드에서.</div>`,
  ];
  if (crisis) {
    slides.push(
      `<div style="font-size:34px;color:${T.accent};font-weight:700">이 사람도 흔들렸다</div>
       <div style="font-size:66px;font-weight:800;color:${T.ink};line-height:1.3;margin-top:28px">${esc(crisis.title)}</div>
       <div style="font-size:32px;color:${T.muted};margin-top:12px">${esc(p.name)}, ${esc(crisis.age)}</div>
       <div style="margin-top:44px;background:${schoolColor(p.school).soft};border-left:8px solid ${schoolColor(p.school).line};border-radius:0 20px 20px 0;padding:32px 36px;font-size:36px;color:${T.ink};line-height:1.55">${esc(crisis.heldOnto)}</div>
       <div style="margin-top:auto;font-size:24px;color:${T.muted};line-height:1.5">생애 기록을 우리가 정리한 이야기예요. 출처: ${crisis.sources.map((b) => `${esc(b.work)} ${esc(b.locus)}`).join(" / ")}</div>`,
    );
  }
  slides.push(
    `<div style="font-size:34px;color:${T.muted}">${esc(p.name)} · ${esc(school?.name ?? "")}</div>
     <div style="font-size:84px;font-weight:800;color:${T.ink};line-height:1.25;margin-top:40px">이 사람과 다른 답도 보세요</div>
     <div style="font-size:38px;color:${T.ink};line-height:1.55;margin-top:36px">${esc(p.name)}이(가) 답한 질문마다 다른 철학자의 답이 나란히 있어요. 카드마다 원문·위치·이 요약이 놓친 것도 함께요.</div>
     <div style="margin-top:auto;align-self:flex-start;background:${T.accent};color:#fff;font-size:40px;font-weight:700;border-radius:20px;padding:28px 44px">프로필 링크에서 보기</div>`,
  );
  return slides;
}

function schoolsPost(c: Content): string[] {
  const row = (s: Content["schools"][number]) =>
    `<div style="background:${T.surface};border:2px solid ${T.line};border-radius:24px;padding:24px 30px">
       <div>${chip(s.id, s.name, 30)}</div>
       <div style="font-size:30px;color:${T.ink};margin-top:12px;line-height:1.4">${esc(s.summary)}</div>
       <div style="font-size:22px;color:${T.muted};margin-top:8px;line-height:1.4">뿌리: ${esc(s.roots)}</div></div>`;
  const kant = c.schools.find((s) => s.philosophers.includes("kant"));
  return [
    `<div style="margin:auto 0;display:flex;flex-direction:column;gap:36px">${mark(140)}
       <div style="font-size:96px;font-weight:800;color:${T.ink};line-height:1.2;letter-spacing:-1px">생각의 결<br>${c.schools.length}가지</div>
       <div style="font-size:44px;color:${T.ink};line-height:1.5">학파가 아니라,<br>생각하는 방식으로 나눈 묶음이에요.</div>
       <div style="display:flex;flex-wrap:wrap;gap:14px">${c.schools.map((s) => chip(s.id, s.name, 26)).join("")}</div></div>`,
    textInner(
      "왜 학파 이름이 아닐까",
      "같은 결 =<br>같은 학파가 아니에요",
      "테스트는 내 답이 어떤 생각 방식에 가까운지 보고, 그 방식이 닮은 철학자를 찾아요. 그래서 학파 이름 대신 생각하는 방식으로 불러요.",
      kant ? box(`예: 칸트 · ${esc(kant.name)}`, "칸트는 스토아 학파가 아니지만, 감정을 이성으로 다스리고 스스로 세운 원칙을 지키라는 점에서 이 결과 닮았어요.") : "",
    ),
    `<div style="font-size:34px;color:${T.accent};font-weight:700">${c.schools.length}가지 결 (1)</div>
     <div style="display:flex;flex-direction:column;gap:18px;margin-top:28px">${c.schools.slice(0, 4).map(row).join("")}</div>`,
    `<div style="font-size:34px;color:${T.accent};font-weight:700">${c.schools.length}가지 결 (2)</div>
     <div style="display:flex;flex-direction:column;gap:18px;margin-top:28px">${c.schools.slice(4).map(row).join("")}</div>`,
    textInner(
      "기억해 주세요",
      "한 철학자의 생각이<br>한 결에 딱 들어맞지는 않아요",
      "철학자들을 비교하려고 거칠게 나눈 묶음이에요. 같은 결 안에서도 생각이 꽤 달라요.",
      button("나는 어떤 결? 짧은 성향 테스트 · 프로필 링크"),
    ),
  ];
}

const SPECIAL: { id: string; label: string; build: (c: Content) => string[] }[] = [
  { id: "p30", label: "철학자 소개 · 프로이트", build: (c) => profilePost(c, "sigmund-freud", ["relation-breakup-sigmund-freud", "anxiety-anxiety-sigmund-freud", "relation-love-sigmund-freud"]) },
  { id: "p31", label: "설명 · 생각의 결", build: schoolsPost },
  { id: "p32", label: "철학자 소개 · 토마스 아퀴나스", build: (c) => profilePost(c, "thomas-aquinas", ["anxiety-anger-thomas-aquinas", "relation-love-thomas-aquinas", "life-happiness-thomas-aquinas"]) },
  { id: "p33", label: "철학자 소개 · 푸코", build: (c) => profilePost(c, "michel-foucault", ["relation-gaze-michel-foucault", "work-success-michel-foucault", "life-freedom-michel-foucault"]) },
];

/** 프로필 이미지 1080×1080: 파란 바탕에 흰 갈림길 마크. 동그랗게 잘려도 마크가 남도록 가운데 60% 안에. */
const profileHtml = `<section id="profile" style="width:1080px;height:1080px;background:${T.accent};display:flex;align-items:center;justify-content:center">
  <svg width="560" height="560" viewBox="0 0 32 32"><path d="M16 27v-9M16 18 9 7M16 18l7-11" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
</section>`;

type Job = { id: string; label: string; inners: string[] };

/** 올리는 날(게시 시간은 저녁 8~9시, docs/marketing/posting-kit.md). 고정 게시물은 계정 세팅일에 pin3 → pin2 → pin1 순서. */
const UPLOAD_ORDER: Record<string, string> = {
  pin3: "00-setup-1-pin3", pin2: "00-setup-2-pin2", pin1: "00-setup-3-pin1",
  p1: "2027-02-15-p1", p2: "2027-02-17-p2", p3: "2027-02-19-p3", p4: "2027-02-22-p4", p5: "2027-02-24-p5", p6: "2027-02-26-p6",
  p7: "2027-03-01-p7", p8: "2027-03-03-p8", p9: "2027-03-05-p9", p10: "2027-03-08-p10", p11: "2027-03-10-p11", p12: "2027-03-12-p12",
  p13: "2027-03-15-p13", p14: "2027-03-17-p14", p15: "2027-03-19-p15", p16: "2027-03-22-p16", p17: "2027-03-24-p17", p18: "2027-03-26-p18",
  p19: "2027-03-29-p19", p20: "2027-03-31-p20", p21: "2027-04-02-p21", p22: "2027-04-05-p22", p23: "2027-04-07-p23", p24: "2027-04-09-p24",
  p25: "2027-04-12-p25", p26: "2027-04-14-p26", p27: "2027-04-16-p27", p28: "2027-04-19-p28", p29: "2027-04-21-p29",
  p30: "2027-04-23-p30", p31: "2027-04-26-p31", p32: "2027-04-28-p32", p33: "2027-04-30-p33",
};
const PIN_TAGS = "#갈림길 #같은질문다른철학자 #철학 #인문학 #철학자";

/** docs/marketing/*.md에서 게시물 캡션(``` 블록)과 해시태그를 꺼낸다. 문서가 원본이고, 여기서는 옮기기만 한다. */
function captionOf(id: string): string | null {
  const dir = "docs/marketing";
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".md"))) {
    const text = readFileSync(`${dir}/${f}`, "utf8");
    const head = text.search(new RegExp(`^#{2,3} ${id}\\.`, "m"));
    if (head < 0) continue;
    const rest = text.slice(text.indexOf("\n", head) + 1); // 제목 줄 다음부터
    const next = rest.search(/^#{2,3} /m);
    const sec = next < 0 ? rest : rest.slice(0, next);
    const cap = sec.match(/```\n([\s\S]*?)```/)?.[1]?.trim();
    if (!cap) continue;
    const tags = sec.match(/\*\*해시태그\*\*: (.+)/)?.[1]?.trim() ?? (id.startsWith("pin") ? PIN_TAGS : "");
    return `${cap}\n\n${tags}\n`;
  }
  return null;
}

/** 그린 이미지를 out-marketing/upload/<순서>/에 모으고 caption.txt를 쓴다. */
function collectUploads(list: Job[], profile: boolean) {
  const root = `${OUT}/upload`;
  mkdirSync(root, { recursive: true });
  if (profile) {
    mkdirSync(`${root}/00-setup-0-profile`, { recursive: true });
    copyFileSync(`${OUT}/profile.png`, `${root}/00-setup-0-profile/profile.png`);
  }
  for (const j of list) {
    const name = UPLOAD_ORDER[j.id];
    if (!name) continue;
    const dir = `${root}/${name}`;
    mkdirSync(dir, { recursive: true });
    for (let n = 1; n <= j.inners.length; n++) {
      const file = `${String(n).padStart(2, "0")}.png`;
      copyFileSync(`${OUT}/${j.id}/${file}`, `${dir}/${file}`);
    }
    const cap = captionOf(j.id);
    if (cap) writeFileSync(`${dir}/caption.txt`, cap);
    else console.warn(`주의: ${j.id} 캡션을 문서에서 찾지 못함(caption.txt 없음)`);
  }
  console.log(`올릴 폴더 → ${root}/ (${existsSync(root) ? readdirSync(root).length : 0}개)`);
}

function jobs(c: Content, args: string[]): { list: Job[]; profile: boolean } {
  const cta: Cta = args.includes("--cta=test") ? "test" : "compare";
  const rest = args.filter((a) => !a.startsWith("--") && a !== "upload");
  const known = new Set(["profile", ...PINNED.map((p) => p.id), ...POSTS.map((p) => p.id), ...SPECIAL.map((p) => p.id)]);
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
      ...SPECIAL.filter((p) => pick(p.id)).map((p) => ({ id: p.id, label: p.label, inners: p.build(c) })),
    ],
  };
}

async function main() {
  const c = loadContent();
  const args = process.argv.slice(2);
  const { list, profile } = jobs(c, args);
  const sections = list.flatMap((j) => j.inners.map((inner, i) => sheet(`${j.id}-${i + 1}`, inner, `${SNS_HANDLE} · ${i + 1} / ${j.inners.length}`)));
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
  if (args.includes("upload")) collectUploads(list, profile);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
