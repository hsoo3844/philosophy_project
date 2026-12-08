// 장면 컷 잘림·겹침 측정(화면 담당용): 실제 1단계 화면에서 그 카드까지 간 뒤 답을 넘겨, 장면마다 머무름 시점의 그림 영역을 잰다.
// 쓰는 법: 빌드한 out/을 띄운 채 `QUICK_BASE=http://localhost:4553 npx tsx scripts/measure-scenes.ts [q13 q14 …]` (없으면 전부)
// 기준: 위 = 이야기 줄 아래(storyGap ≥ 0), 아래 = 장면 칸과 답 버튼 위(bottomGap ≥ 0), 가로 = 화면 안(left ≥ 0, right ≤ 폭).
import { chromium } from "playwright-core";
import quick from "../content/quick-test.json";
import type { QuickTest } from "../src/lib/quick/schema";
import { pathTo } from "../src/components/quick/ScenePreview";
import { FADE_MS, FRAME_MS, TURN_MS } from "../src/lib/quick/scenes/kit";

const base = process.env.QUICK_BASE ?? "http://localhost:3000";
const sizes = [
  [375, 667],
  [390, 844],
  [430, 932],
] as const;
const q = quick as unknown as QuickTest;
const cards = q.stages.flatMap((s) => s.slots.flat()).map((c) => c.id);
const want = process.argv.slice(2);
const ids = cards.filter(
  (id) => !want.length || want.some((w) => id === w || id.startsWith(w)),
);

async function main() {
  const browser = await chromium.launch();
  const bad: string[] = [];
  try {
    for (const [w, h] of sizes) {
      const page = await browser.newPage({
        viewport: { width: w, height: h },
        reducedMotion: "no-preference",
      });
      for (const id of ids) {
        const path = pathTo(q, id);
        if (!path) continue;
        for (const side of ["yes", "no"] as const) {
          await page.goto(`${base}/test/quick/`);
          await page.getByRole("button", { name: "출발하기" }).click();
          const card = page.locator("[data-card]");
          const steps = [...path, side];
          for (const [n, s] of steps.entries()) {
            await card.waitFor({ state: "visible" });
            await page
              .getByRole("button", { name: s === "yes" ? "맞다" : "아니다" })
              .click();
            if (n === steps.length - 1) break;
            // 컷이 시작되면(data-pose) 장면을 눌러 건너뛰고 다음 카드를 기다린다
            await page.waitForFunction(
              () =>
                document
                  .querySelector("[data-walker]")
                  ?.getAttribute("data-pose"),
              null,
              { polling: "raf" },
            );
            await page
              .locator("[data-walker]")
              .locator("..")
              .click({ position: { x: 12, y: 12 } });
          }
          await page.waitForFunction(
            () => !!document.querySelector(".qt-side"),
            null,
            { polling: "raf" },
          );
          await page.evaluate(() =>
            document.getAnimations().forEach((a) => a.pause()),
          );
          for (let i = 0; i < 3; i++) {
            const t = TURN_MS + (i + 1) * FRAME_MS - FADE_MS;
            const r = await page.evaluate(
              ([t, i]) => {
                document.getAnimations().forEach((a) => (a.currentTime = t));
                const g = document.querySelectorAll(".qt-side > g")[
                  i
                ] as SVGGElement;
                const box = g.getBoundingClientRect();
                const scene = document
                  .querySelector("[data-walker]")!
                  .parentElement!.getBoundingClientRect();
                // 마지막 카드는 이야기 줄이 없다: 같은 자리(top 5rem + 두 줄)로 잰다
                const storyEl = document.querySelector("p.line-clamp-2");
                const storyBottom = storyEl
                  ? storyEl.getBoundingClientRect().bottom
                  : scene.top + 80 + 44;
                const btn = [...document.querySelectorAll("button")].find((b) =>
                  b.textContent?.includes("맞다"),
                );
                const limit = Math.min(
                  scene.bottom,
                  btn ? btn.getBoundingClientRect().top : Infinity,
                );
                return {
                  storyGap: Math.round(box.top - storyBottom),
                  bottomGap: Math.round(limit - box.bottom),
                  left: Math.round(box.left),
                  right: Math.round(window.innerWidth - box.right),
                };
              },
              [t, i] as const,
            );
            const ok =
              r.storyGap >= 0 &&
              r.bottomGap >= 0 &&
              r.left >= 0 &&
              r.right >= 0;
            const line = `${w}x${h} ${id}-${side} 장면${i + 1} 위${r.storyGap} 아래${r.bottomGap} 왼${r.left} 오른${r.right}${ok ? "" : "  ← 넘침"}`;
            if (!ok) bad.push(line);
            if (process.env.VERBOSE) console.log(line);
          }
        }
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
  console.log(
    bad.length
      ? bad.join("\n")
      : `넘침 없음(${ids.length}장 × 2 × 3장면 × ${sizes.length}크기)`,
  );
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
