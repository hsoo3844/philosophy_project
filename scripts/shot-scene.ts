// 장면 컷 하나를 세 장면으로 찍는다(장면 담당용, docs/content/quick-scenes.md).
// 쓰는 법: 다른 창에서 `npm run dev`(또는 빌드한 out/을 띄움) → `npm run shot:scene -- q1` (맞다·아니다 둘) / `-- q1-yes` (한쪽만).
// 주소는 QUICK_BASE(기본 http://localhost:3000), 결과는 QUICK_SHOTS 폴더(기본 /tmp/quick-scenes)에 <카드>-<쪽>.png.
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
import { FRAME_MS, TURN_MS } from "../src/lib/quick/scenes/kit";

const arg = process.argv[2];
if (!arg || !/^q\d+[ab]?(-(yes|no))?$/.test(arg)) {
  console.error("쓰는 법: npm run shot:scene -- q1 | q4a-no");
  process.exit(1);
}
const base = process.env.QUICK_BASE ?? "http://localhost:3000";
const out = process.env.QUICK_SHOTS ?? "/tmp/quick-scenes";
mkdirSync(out, { recursive: true });
const ids = arg.includes("-") ? [arg] : [`${arg}-yes`, `${arg}-no`];

async function main() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 375, height: 812 },
      deviceScaleFactor: 2,
      reducedMotion: "no-preference",
    });
    for (const id of ids) {
      await page.goto(`${base}/test/quick/?scene=${id}`);
      const box = page.locator(`[data-scene-preview="${id}"] > div`).first();
      await box.waitFor();
      const shots: Buffer[] = [];
      // 미리보기는 0.4초 뒤 컷 시작: 장면마다 머무름 끝 무렵에 찍는다
      await page.waitForTimeout(400 + TURN_MS + FRAME_MS * 0.6);
      for (let i = 0; i < 3; i++) {
        shots.push(await box.screenshot());
        if (i < 2) await page.waitForTimeout(FRAME_MS);
      }
      await page.setViewportSize({ width: 1150, height: 600 });
      await page.setContent(
        `<body style="margin:0;display:flex;gap:6px;background:#eee">${shots.map((s) => `<img src="data:image/png;base64,${s.toString("base64")}" style="width:375px">`).join("")}</body>`,
      );
      const file = `${out}/${id}.png`;
      await page.screenshot({ path: file, fullPage: true });
      await page.setViewportSize({ width: 375, height: 812 });
      console.log(file);
    }
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
