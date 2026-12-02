import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { renderToStaticMarkup } from "react-dom/server";
import { hasPortrait, Silhouette } from "../src/components/avatar/Avatar";
import { PencilDefs } from "../src/components/avatar/PencilDefs";
import { loadContent } from "../src/lib/content/load";
import { SITE_NAME, SITE_TAGLINE } from "../src/lib/site";

/**
 * npm run og — 링크 미리보기(OG) 이미지 1200×630을 public/og/에 미리 그린다.
 * 정적 사이트라 요청마다 서버가 그릴 수 없어서, 철학자를 바꾸면 이 명령을 다시 돌린다.
 * 이 컴퓨터의 Chrome으로 그린다(한글 글꼴이 있어야 해서 CI에서는 돌리지 않는다).
 */
const c = loadContent();
const out = "public/og";
mkdirSync(out, { recursive: true });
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

const cards = [
  card(
    "default",
    `<div><div style="font-size:40px;color:#3446B8;font-weight:700">${SITE_NAME}</div>
     <div style="font-size:76px;font-weight:700;color:#2B2A33;margin-top:12px;line-height:1.15">${SITE_TAGLINE}</div>
     <div style="font-size:32px;color:#6B6A72;margin-top:20px">일·관계·불안에 대한 질문 하나, 철학자들은 어디서 갈릴까</div>
     <div style="display:flex;gap:14px;margin-top:40px">${["socrates", "kant", "nietzsche", "sartre", "beauvoir", "confucius"]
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
];

const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;font-family:'Apple SD Gothic Neo','Noto Sans KR',sans-serif;word-break:keep-all}</style>${renderToStaticMarkup(<PencilDefs />)}${cards.join("")}`;

async function main() {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(html);
  for (const id of ["default", ...c.philosophers.map((p) => p.id)]) {
    await page.locator(`#og-${id}`).screenshot({ path: `${out}/${id}.jpg`, type: "jpeg", quality: 68 });
  }
  await browser.close();
  console.log(`링크 미리보기 이미지 ${c.philosophers.length + 1}장 → ${out}/`);
}

main();
