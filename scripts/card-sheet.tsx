import { readFileSync } from "node:fs";
import { portraitPath } from "../src/components/avatar/Avatar";
import { quoteTypeMeaning } from "../src/components/explain/QuoteTypeLabel";
import type { Card, Content, Question } from "../src/lib/content/schema";
import { schoolColor } from "../src/lib/school-colors";
import { SITE_NAME, SITE_TAGLINE } from "../src/lib/site";

/**
 * 철학자 카드 한 장을 1080×1350 HTML로 그리는 공용 조각.
 * scripts/carousel.tsx(SNS 캐러셀)와 scripts/card-images.tsx(카드 상세의 '이미지로 저장')가 같은 모양을 쓴다.
 * 철학 내용은 카드 JSON(hook·excerpt·source·quoteType·limits)을 그대로 쓴다. 새 문장을 만들지 않는다.
 */

/** 사이트 밝은 테마 토큰(globals.css)과 같은 값(2026-12-03 따뜻한 종이 톤). 파랑은 라벨·"왜?"·행동 유도에만.
 *  src/lib/school-colors.test.ts가 globals.css와 값이 같은지 본다. */
export const T = { bg: "#f7f4ee", surface: "#fffdf9", ink: "#1f1d1a", muted: "#5f5a52", line: "#e7e1d6", accent: "#3446b8", soft: "#e8ebfa" };
/** 인용 수준 라벨. 설명 문구는 사이트(QuoteTypeLabel)에서 그대로 가져와 한곳에서 관리한다. */
const QUOTE_TYPES = ["direct", "paraphrase", "interpretation"] as const;
const QUOTE_TEXT = { direct: "직접 인용", paraphrase: "의역", interpretation: "해석" } as const;
export const QUOTE_LABEL = Object.fromEntries(QUOTE_TYPES.map((t) => [t, { text: QUOTE_TEXT[t], meaning: quoteTypeMeaning(t) }])) as Record<
  (typeof QUOTE_TYPES)[number],
  { text: string; meaning: string }
>;

export const W = 1080;
export const H = 1350;

export const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
export const face = (id: string, size: number) =>
  `<img src="data:image/webp;base64,${readFileSync(`public${portraitPath(id)}`).toString("base64")}" width="${size}" height="${size}" style="border-radius:50%;object-fit:cover;display:block">`;
/** 초상 + 그 사람 결 색 고리(장식, 사이트의 결 안 .portrait와 같은 뜻). gap: 고리와 얼굴 사이 종이색 틈. */
export const ringFace = (id: string, school: string, size: number, ring = Math.max(3, Math.round(size / 30)), gap = 0) =>
  `<div style="flex:none;border-radius:50%;box-shadow:0 0 0 ${gap}px ${T.surface},0 0 0 ${gap + ring}px ${schoolColor(school).line}">${face(id, size)}</div>`;
/** '생각의 결 · 이름' + 이름 앞 점(결 색 글자, 사이트의 '생각의 결' + SchoolChip과 같은 표기). */
export const schoolMark = (c: Content, school: string, size: number) => {
  const name = c.schools.find((s) => s.id === school)?.name ?? "";
  const col = schoolColor(school);
  return `<span style="display:inline-flex;align-items:center;gap:${Math.round(size * 0.4)}px">생각의 결 ·<span style="display:inline-flex;align-items:center;gap:${Math.round(size * 0.35)}px;color:${col.fg};font-weight:700"><span style="width:${Math.round(size * 0.45)}px;height:${Math.round(size * 0.45)}px;border-radius:50%;background:${col.fg}"></span>${esc(name)}</span></span>`;
};
/** 갈림길 마크(src/app/icon.svg와 같은 모양): 파란 바탕에 흰 Y자. */
export const mark = (size: number) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${T.accent}"/><path d="M16 27v-9M16 18 9 7M16 18l7-11" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
/** 설명 캐러셀에서 카드 부분을 짚는 번호 표시. */
export const badge = (n: number) =>
  `<span style="flex:none;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:50%;background:${T.accent};color:#fff;font-size:26px;font-weight:800">${n}</span>`;

/** 한 장의 틀: 배경·여백·아래쪽 이름표, 오른쪽 아래에 right(쪽 번호 등). */
export const sheet = (id: string, inner: string, right: string) =>
  `<section id="${id}" style="width:${W}px;height:${H}px;position:relative;background:${T.bg};box-sizing:border-box;padding:96px 88px 140px;overflow:hidden;display:flex;flex-direction:column">
    ${inner}
    <div style="position:absolute;left:88px;right:88px;bottom:56px;display:flex;align-items:center;justify-content:space-between;font-size:26px;color:${T.muted}">
      <div style="display:flex;align-items:center;gap:14px">${mark(40)}<b style="color:${T.ink}">${SITE_NAME}</b><span>${SITE_TAGLINE}</span></div>
      <span>${right}</span>
    </div>
  </section>`;
/** 캐러셀 한 장: 오른쪽 아래에 쪽 번호. */
export const frame = (id: string, n: number, total: number, inner: string) => sheet(`${id}-${n}`, inner, `${n} / ${total}`);

export const getQuestion = (c: Content, id: string) => {
  const q = c.topics.flatMap((t) => t.questions).find((x) => x.id === id);
  if (!q) throw new Error(`질문이 없습니다: ${id}`);
  return q;
};
export const getCard = (c: Content, id: string) => {
  const card = c.cards.find((x) => x.id === id);
  if (!card) throw new Error(`카드가 없습니다: ${id}`);
  if (card.status !== "approved") console.warn(`주의: ${id}는 아직 검수 전(${card.status})입니다`);
  return card;
};
export const person = (c: Content, id: string) => c.philosophers.find((p) => p.id === id)!;

/** 철학자 카드 한 장: 결론(hook) → 인용 수준 라벨 → 원문 발췌·출처 → 이 요약이 놓친 것. annotate면 부분마다 번호를 붙인다. */
export function cardInner(c: Content, q: Question, k: Card, annotate = false) {
  const p = person(c, k.philosopher);
  const label = QUOTE_LABEL[k.quoteType];
  const axisName = q.axes.find((a) => a.id === k.axis)?.name ?? "";
  const b = (n: number) => (annotate ? badge(n) : "");
  return `<div style="display:flex;align-items:center;gap:32px">
      ${ringFace(p.id, p.school, 180, 6, 4)}
      <div><div style="font-size:52px;font-weight:800;color:${T.ink}">${esc(p.name)}</div>
        <div style="font-size:28px;color:${T.muted};margin-top:6px;display:flex;align-items:center;gap:18px">${esc(p.years)} ${schoolMark(c, p.school, 28)}</div>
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

/** '이미지로 저장'용 카드 한 장: 위에 질문 제목, 아래 이름표(쪽 번호 없음). 닉네임·답·공감 수는 넣지 않는다. */
export const cardImage = (c: Content, q: Question, k: Card) =>
  sheet(
    `card-${k.id}`,
    `<div style="font-size:30px;color:${T.muted};line-height:1.4;margin-bottom:40px">질문 · <b style="color:${T.ink}">${esc(q.title)}</b></div>
    ${cardInner(c, q, k)}`,
    "",
  );
