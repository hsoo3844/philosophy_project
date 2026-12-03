import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { renderToStaticMarkup } from "react-dom/server";
import { hasPortrait, Silhouette } from "../src/components/avatar/Avatar";
import { PencilDefs } from "../src/components/avatar/PencilDefs";
import { visibleTopics } from "../src/lib/content/data";
import { loadContent } from "../src/lib/content/load";
import { questionPeopleIds } from "../src/lib/seo/meta";
import { SITE_NAME, SITE_TAGLINE } from "../src/lib/site";

/**
 * npm run og — 링크 미리보기(OG) 이미지 1200×630을 public/og/에 미리 그린다.
 * 정적 사이트라 요청마다 서버가 그릴 수 없어서, 철학자를 바꾸면 이 명령을 다시 돌린다.
 * 이 컴퓨터의 Chrome으로 그린다(한글 글꼴이 있어야 해서 CI에서는 돌리지 않는다).
 *
 * - public/og/default.jpg, public/og/<철학자>.jpg: 사이트·철학자·결과 페이지
 * - public/og/q/<질문>.jpg: 질문 페이지(질문 + 갈래 이름 + 갈래별 철학자 얼굴). 질문·갈래·카드를 바꾸면 다시 돌린다.
 *   승인 카드가 없는 질문도 미리 그려 둔다(공개되는 순간 이미지가 빠지지 않게). 얼굴은 카드가 있는 철학자만(초안 포함).
 */
const c = loadContent();
const out = "public/og";
mkdirSync(`${out}/q`, { recursive: true });
const school = new Map(c.schools.map((s) => [s.id, s.name]));
/** 초상은 파일을 data URL로 넣고(캡처할 때 경로를 못 찾으므로), 없으면 실루엣. */
const face = (id: string, size: number) =>
  hasPortrait(id)
    ? `<img src="data:image/jpeg;base64,${readFileSync(`public/portraits/${id}.jpg`).toString("base64")}" width="${size}" height="${size}" style="border-radius:50%;object-fit:cover;display:block">`
    : renderToStaticMarkup(<Silhouette size={size} />);
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");

const card = (id: string, inner: string) =>
  `<section id="og-${id}" style="width:1200px;height:630px;position:relative;background:#F6F3EC;display:flex;align-items:center;gap:56px;padding:0 80px;box-sizing:border-box;overflow:hidden">${inner}</section>`;
const brand = `<div style="position:absolute;left:80px;bottom:44px;font-size:28px;color:#6B6A72"><b style="color:#3446B8">${SITE_NAME}</b> · ${SITE_TAGLINE}</div>`;

const people = new Map(c.philosophers.map((p) => [p.id, p]));
// 질문 이미지는 배포 기준 공개 질문(공개 카드가 있는 질문)만 그린다. 초안뿐인 질문의 이미지가 public/에 있으면 배포 빌드 out/에 복사되기 때문.
const questions = visibleTopics(c, false).flatMap((t) => t.questions.map((q) => ({ topic: t, q })));

/** 질문 카드: 위에 대주제·질문, 아래에 갈래마다 이름 + 얼굴 + 이름들, 갈래 사이에 'vs'. */
function questionCard(topicName: string, q: (typeof questions)[number]["q"]) {
  const withCard = new Set(questionPeopleIds(c, q, true));
  const axes = q.axes.map((a) => ({ name: a.name, ids: a.philosophers.filter((id) => withCard.has(id)) })).filter((a) => a.ids.length);
  const most = Math.max(...axes.map((a) => a.ids.length));
  const size = axes.length > 2 || most > 3 ? 84 : 104;
  const titleSize = q.title.length > 30 ? 54 : q.title.length > 20 ? 62 : 70;
  const axisBox = (a: (typeof axes)[number]) =>
    `<div style="flex:1;min-width:0;background:#fff;border:2px solid #E4DED1;border-radius:24px;padding:22px 24px">
       <div style="font-size:${axes.length > 2 ? 24 : 28}px;font-weight:700;color:#3446B8;line-height:1.3">${esc(a.name)}</div>
       <div style="display:flex;gap:10px;margin-top:16px">${a.ids.map((id) => `<div style="border-radius:50%;overflow:hidden;width:${size}px;height:${size}px;flex:none">${face(id, size)}</div>`).join("")}</div>
       <div style="font-size:22px;color:#6B6A72;margin-top:12px;line-height:1.35">${a.ids.map((id) => esc(people.get(id)!.name)).join(" · ")}</div>
     </div>`;
  const vs = `<div style="flex:none;align-self:center;font-size:26px;font-weight:700;color:#9A98A0">vs</div>`;
  return `<section id="og-q-${q.id}" style="width:1200px;height:630px;position:relative;background:#F6F3EC;padding:0 64px 96px;box-sizing:border-box;overflow:hidden;display:flex;flex-direction:column;justify-content:center">
    <div style="font-size:26px;color:#6B6A72">${esc(topicName)} · 철학자들은 어디서 갈릴까</div>
    <div style="font-size:${titleSize}px;font-weight:700;color:#2B2A33;line-height:1.22;margin-top:10px;max-height:${titleSize * 1.22 * 2}px;overflow:hidden">${esc(q.title)}</div>
    <div style="display:flex;gap:16px;margin-top:30px;align-items:stretch">${axes.map(axisBox).join(vs)}</div>
    <div style="position:absolute;left:64px;bottom:34px;font-size:26px;color:#6B6A72"><b style="color:#3446B8">${SITE_NAME}</b> · ${SITE_TAGLINE}</div>
  </section>`;
}

const cards = [
  card(
    "default",
    `<div><div style="font-size:40px;color:#3446B8;font-weight:700">${SITE_NAME}</div>
     <div style="font-size:76px;font-weight:700;color:#2B2A33;margin-top:12px;line-height:1.15">${SITE_TAGLINE}</div>
     <div style="font-size:32px;color:#6B6A72;margin-top:20px">일·관계·불안에 대한 질문 하나, 철학자들은 어디서 갈릴까</div>
     <div style="display:flex;gap:14px;margin-top:40px">${["socrates", "kant", "nietzsche", "sartre", "plato", "confucius"]
       .map((pid) => {
         const p = c.philosophers.find((x) => x.id === pid)!;
         return `<div style="border-radius:50%;overflow:hidden;width:110px;height:110px">${face(p.id, 110)}</div>`;
       })
       .join("")}</div></div>`,
  ),
  ...c.philosophers.map((p) =>
    card(
      p.id,
      `<div style="flex:none;width:420px;height:420px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 14px #EDE7DA">${face(p.id, 420)}</div>
       <div style="min-width:0">
         <div style="font-size:30px;color:#6B6A72">나와 닮은 철학자는?</div>
         <div style="font-size:92px;font-weight:700;color:#2B2A33;line-height:1.1;margin-top:8px">${esc(p.name)}</div>
         <div style="font-size:30px;color:#3446B8;margin-top:12px">${esc(p.years)} · ${school.get(p.school)} 계열</div>
         <div style="font-size:36px;color:#2B2A33;margin-top:28px;line-height:1.4">“${esc(p.ideas[0].text)}”</div>
       </div>${brand}`,
    ),
  ),
  ...questions.map(({ topic, q }) => questionCard(topic.name, q)),
];

const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;font-family:'Apple SD Gothic Neo','Noto Sans KR',sans-serif;word-break:keep-all}</style>${renderToStaticMarkup(<PencilDefs />)}${cards.join("")}`;

async function main() {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(html);
  for (const id of ["default", ...c.philosophers.map((p) => p.id)]) {
    await page.locator(`#og-${id}`).screenshot({ path: `${out}/${id}.jpg`, type: "jpeg", quality: 68 });
  }
  for (const { q } of questions) {
    await page.locator(`#og-q-${q.id}`).screenshot({ path: `${out}/q/${q.id}.jpg`, type: "jpeg", quality: 72 });
  }
  await browser.close();
  console.log(`링크 미리보기 이미지: 사이트·철학자 ${c.philosophers.length + 1}장 → ${out}/, 질문 ${questions.length}장 → ${out}/q/`);
}

main();
