// 장면 컷 하나를 두 장면으로 찍는다(장면 담당용, docs/content/quick-scenes.md).
// 쓰는 법: 다른 창에서 `npm run dev`(또는 빌드한 out/을 띄움) → `npm run shot:scene -- q1` (오른쪽·왼쪽 둘) / `-- q1-right`·`-- q1-left`(= -yes·-no, 한쪽만).
// 주소는 QUICK_BASE(기본 http://localhost:3000), 결과는 QUICK_SHOTS 폴더(기본 /tmp/quick-scenes)에 <카드>-<쪽>.png.
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
import {
  FADE_MS,
  FRAME_MS,
  FRAMES,
  MOVE_MS,
  TURN_MS,
} from "../src/lib/quick/scenes/kit";

const arg = process.argv[2];
if (!arg || !/^q\d+[ab]?(-(yes|no|right|left))?$/.test(arg)) {
  console.error("쓰는 법: npm run shot:scene -- q1 | q4a-left | q4a-no");
  process.exit(1);
}
const base = process.env.QUICK_BASE ?? "http://localhost:3000";
const out = process.env.QUICK_SHOTS ?? "/tmp/quick-scenes";
mkdirSync(out, { recursive: true });
// 오른쪽 = yes, 왼쪽 = no(12/9 좌우 이름). 파일 이름도 <카드>-yes/-no
const ids = arg.includes("-")
  ? [arg.replace(/-right$/, "-yes").replace(/-left$/, "-no")]
  : [`${arg}-yes`, `${arg}-no`];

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
      // 컷이 시작되면(data-pose) 모든 CSS 애니메이션을 멈추고, 장면마다 머무름 시점으로 시간을 옮겨 찍는다.
      // 실제 시간에 맞춰 찍으면 캡처 지연이 쌓여 한 장면씩 밀렸다(12/8 v11, 장면 0.46초).
      await page.waitForFunction(
        () =>
          !!document.querySelector(
            "[data-scene-preview] [data-pose]:not([data-pose=''])",
          ),
        null,
        { polling: "raf", timeout: 5000 },
      );
      await page.evaluate(() =>
        document.getAnimations().forEach((a) => a.pause()),
      );
      for (let i = 0; i < FRAMES; i++) {
        const at =
          TURN_MS +
          i * FRAME_MS +
          FADE_MS / 2 +
          MOVE_MS +
          (FRAME_MS - FADE_MS - MOVE_MS) * 0.6;
        await page.evaluate(
          (t) => document.getAnimations().forEach((a) => (a.currentTime = t)),
          at,
        );
        shots.push(await box.screenshot({ animations: "allow" }));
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
