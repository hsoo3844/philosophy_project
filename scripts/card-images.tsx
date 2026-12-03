import { mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { chromium } from "playwright-core";
import { renderToStaticMarkup } from "react-dom/server";
import { PencilDefs } from "../src/components/avatar/PencilDefs";
import { loadContent } from "../src/lib/content/load";
import { cardImage, getQuestion, H, W } from "./card-sheet";
import { CARD_MANIFEST, hashHtml, readManifest, writeManifest } from "./image-manifest";

/**
 * npm run card-images — 공개(approved) 카드마다 '원문 한 장' 이미지 1080×1350을 public/card/<카드id>.jpg에 그린다.
 * 카드 상세의 '이미지로 저장' 링크가 이 파일을 가리킨다. 모양은 SNS 캐러셀의 카드 장과 같다(scripts/card-sheet.tsx).
 * og.tsx처럼 이 컴퓨터의 Chrome으로 그리고(한글 글꼴 때문에 CI에서 돌리지 않음) 결과를 커밋한다.
 * 카드를 새로 승인하거나 고치면 다시 돌린다. npm run check:built가 공개 카드마다 파일이 있는지 본다.
 *
 *   npm run card-images                     → 공개 카드 전부(공개가 아닌 카드의 이미지는 지움)
 *   npm run card-images -- work-late-laozi  → 고른 카드만
 *
 * 초안(draft) 카드는 그리지 않는다. 닉네임·답·공감 수는 넣지 않는다.
 * 그린 카드의 HTML 해시를 public/card/manifest.json에 적는다. 콘텐츠 검사가 지금 카드 내용과 해시가 다르면
 * '이미지 낡음'으로 실패한다(scripts/image-manifest.ts).
 */
const OUT = "public/card";
const QUALITY = 80;

async function main() {
  const c = loadContent();
  const approved = c.cards.filter((k) => k.status === "approved");
  const picked = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const unknown = picked.filter((id) => !approved.some((k) => k.id === id));
  if (unknown.length) throw new Error(`공개 카드가 아닙니다(초안이거나 없는 id): ${unknown.join(", ")}`);
  const cards = picked.length ? approved.filter((k) => picked.includes(k.id)) : approved;

  const sections = cards.map((k) => cardImage(c, getQuestion(c, k.question), k));
  const manifest = picked.length ? readManifest(CARD_MANIFEST) : {};
  const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;font-family:'Pretendard','Apple SD Gothic Neo','Noto Sans KR',sans-serif;word-break:keep-all}</style>${renderToStaticMarkup(<PencilDefs />)}${sections.join("")}`;

  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.setContent(html);
  const overflow: string[] = [];
  let bytes = 0;
  for (const k of cards) {
    const el = page.locator(`#card-${k.id}`);
    // 글이 길어 한 장을 넘치면 잘리므로 실패로 알린다(이미지를 일일이 열지 않아도 되게).
    if (await el.evaluate((s) => s.scrollHeight > s.clientHeight)) overflow.push(k.id);
    const path = `${OUT}/${k.id}.jpg`;
    await el.screenshot({ path, type: "jpeg", quality: QUALITY });
    manifest[k.id] = hashHtml(sections[cards.indexOf(k)]);
    bytes += statSync(path).size;
  }
  await browser.close();

  // 전부 그릴 때만: 공개가 아니게 된 카드의 이미지는 지운다(배포에 남지 않게).
  if (!picked.length) {
    const keep = new Set([...approved.map((k) => `${k.id}.jpg`), "manifest.json"]);
    for (const f of readdirSync(OUT)) if (!keep.has(f)) rmSync(`${OUT}/${f}`);
  }
  // 공개가 아닌 카드의 장부 줄은 뺀다.
  for (const id of Object.keys(manifest)) if (!approved.some((k) => k.id === id)) delete manifest[id];
  writeManifest(CARD_MANIFEST, manifest);
  console.log(`카드 이미지 ${cards.length}장 → ${OUT}/ (합계 ${(bytes / 1024).toFixed(0)}KB, 평균 ${(bytes / 1024 / cards.length).toFixed(0)}KB)`);
  if (overflow.length) throw new Error(`글이 넘친 카드: ${overflow.join(", ")}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
