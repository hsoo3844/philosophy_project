import { mkdirSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { PencilDefs } from "../src/components/avatar/PencilDefs";
import { loadContent } from "../src/lib/content/load";
import { hashHtml, OG_MANIFEST, writeManifest } from "./image-manifest";
import { withChrome } from "./launch-chrome";
import { ogSections, type OgSection } from "./og-sheet";

/**
 * npm run og — 링크 미리보기(OG) 이미지 1200×630을 public/og/에 미리 그린다.
 * 정적 사이트라 요청마다 서버가 그릴 수 없어서, 철학자를 바꾸면 이 명령을 다시 돌린다.
 * 이 컴퓨터의 Chrome으로 그린다(한글 글꼴이 있어야 해서 CI에서는 돌리지 않는다).
 * 그림의 HTML은 scripts/og-sheet.tsx. 그린 뒤 HTML 해시를 public/og/manifest.json에 적고,
 * 콘텐츠 검사가 지금 콘텐츠와 해시가 다르면 '이미지 낡음'으로 실패한다(scripts/image-manifest.ts).
 *
 * - public/og/default.jpg, public/og/<철학자>.jpg: 사이트·철학자·결과 페이지
 * - public/og/quick/<결말>.jpg: 이지선다 결말 공유 페이지(결말 62개). 결말 제목·이야기·그림을 바꾸면 다시 돌린다.
 * - public/og/quick-story/<결말>.jpg: 이지선다 결말 인스타 스토리 1080×1920(결말 62개, 휴대폰 [공유]가 파일로 보냄). 결말을 바꾸면 다시 돌린다.
 * - public/og/q/<질문>.jpg: 질문 페이지(질문 + 갈래 이름 + 갈래별 철학자 얼굴). 질문·갈래·카드를 바꾸면 다시 돌린다.
 *   배포 기준 공개 질문만 그린다. 얼굴은 카드가 있는 철학자(초안 포함).
 */
const c = loadContent();
const out = "public/og";
mkdirSync(`${out}/q`, { recursive: true });
mkdirSync(`${out}/quick`, { recursive: true });
mkdirSync(`${out}/quick-story`, { recursive: true });
const sections = ogSections(c);
const page = (list: OgSection[]) =>
  `<!doctype html><meta charset="utf-8"><style>body{margin:0;font-family:'Apple SD Gothic Neo','Noto Sans KR',sans-serif;word-break:keep-all}</style>${renderToStaticMarkup(<PencilDefs />)}${list.map((s) => s.html).join("")}`;

/** 크기(가로 OG 1200×630, 세로 스토리 1080×1920)별로 창을 따로 열어 그린다. */
const bySize = new Map<string, OgSection[]>();
for (const s of sections) {
  const { width, height } = s.size ?? { width: 1200, height: 630 };
  const k = `${width}x${height}`;
  bySize.set(k, [...(bySize.get(k) ?? []), s]);
}

async function main() {
  await withChrome(async (browser) => {
    for (const [k, list] of bySize) {
      const [width, height] = k.split("x").map(Number);
      const p = await browser.newPage({ viewport: { width, height } });
      await p.setContent(page(list));
      for (const s of list) {
        await p.locator(s.selector).screenshot({ path: `${out}/${s.key}.jpg`, type: "jpeg", quality: s.quality });
      }
      await p.close();
    }
  });
  // 전부 다시 그리므로 장부도 통째로 새로 쓴다.
  writeManifest(OG_MANIFEST, Object.fromEntries(sections.map((s) => [s.key, hashHtml(s.html)])));
  const q = sections.filter((s) => s.key.startsWith("q/")).length;
  const k = sections.filter((s) => s.key.startsWith("quick/")).length;
  const st = sections.filter((s) => s.key.startsWith("quick-story/")).length;
  console.log(
    `링크 미리보기 이미지: 사이트·철학자 ${sections.length - q - k - st}장 → ${out}/, 질문 ${q}장 → ${out}/q/, 이지선다 결말 ${k}장 → ${out}/quick/, 결말 스토리 ${st}장 → ${out}/quick-story/ (장부 ${OG_MANIFEST})`,
  );
}

main();
