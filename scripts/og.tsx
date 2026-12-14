import { mkdirSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { PencilDefs } from "../src/components/avatar/PencilDefs";
import { loadContent } from "../src/lib/content/load";
import { hashHtml, OG_MANIFEST, writeManifest } from "./image-manifest";
import { withChrome } from "./launch-chrome";
import { ogSections } from "./og-sheet";

/**
 * npm run og — 링크 미리보기(OG) 이미지 1200×630을 public/og/에 미리 그린다.
 * 정적 사이트라 요청마다 서버가 그릴 수 없어서, 철학자를 바꾸면 이 명령을 다시 돌린다.
 * 이 컴퓨터의 Chrome으로 그린다(한글 글꼴이 있어야 해서 CI에서는 돌리지 않는다).
 * 그림의 HTML은 scripts/og-sheet.tsx. 그린 뒤 HTML 해시를 public/og/manifest.json에 적고,
 * 콘텐츠 검사가 지금 콘텐츠와 해시가 다르면 '이미지 낡음'으로 실패한다(scripts/image-manifest.ts).
 *
 * - public/og/default.jpg, public/og/<철학자>.jpg: 사이트·철학자·결과 페이지
 * - public/og/quick/<결말>.jpg: 이지선다 결말 공유 페이지(결말 62개). 결말 제목·이야기·그림을 바꾸면 다시 돌린다.
 * - public/og/q/<질문>.jpg: 질문 페이지(질문 + 갈래 이름 + 갈래별 철학자 얼굴). 질문·갈래·카드를 바꾸면 다시 돌린다.
 *   배포 기준 공개 질문만 그린다. 얼굴은 카드가 있는 철학자(초안 포함).
 */
const c = loadContent();
const out = "public/og";
mkdirSync(`${out}/q`, { recursive: true });
mkdirSync(`${out}/quick`, { recursive: true });
const sections = ogSections(c);
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;font-family:'Apple SD Gothic Neo','Noto Sans KR',sans-serif;word-break:keep-all}</style>${renderToStaticMarkup(<PencilDefs />)}${sections.map((s) => s.html).join("")}`;

async function main() {
  await withChrome(async (browser) => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    await page.setContent(html);
    for (const s of sections) {
      await page.locator(s.selector).screenshot({ path: `${out}/${s.key}.jpg`, type: "jpeg", quality: s.quality });
    }
  });
  // 전부 다시 그리므로 장부도 통째로 새로 쓴다.
  writeManifest(OG_MANIFEST, Object.fromEntries(sections.map((s) => [s.key, hashHtml(s.html)])));
  const q = sections.filter((s) => s.key.startsWith("q/")).length;
  const k = sections.filter((s) => s.key.startsWith("quick/")).length;
  console.log(`링크 미리보기 이미지: 사이트·철학자 ${sections.length - q - k}장 → ${out}/, 질문 ${q}장 → ${out}/q/, 이지선다 결말 ${k}장 → ${out}/quick/ (장부 ${OG_MANIFEST})`);
}

main();
