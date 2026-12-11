// 이지선다 걷기 FPS 측정(성능 확인용): 375×667 모바일 에뮬레이션 + CPU 4배 감속에서 카드 N장을 답하며
// 컷(몸짓) 구간과 걷기 구간의 requestAnimationFrame 간격을 잰다.
// 쓰는 법: 빌드한 out/을 띄운 채 `QUICK_BASE=http://127.0.0.1:4565 npx tsx scripts/fps-quick.ts [장수=4] [감속=4]`
import { chromium } from "playwright-core";

const base = process.env.QUICK_BASE ?? "http://localhost:3000";
const cards = Number(process.argv[2] ?? 4);
const rate = Number(process.argv[3] ?? 4);
const theme = process.env.QUICK_THEME ?? "light";

type Seg = { cut: number[]; walk: number[] };

function stats(gaps: number[]) {
  if (!gaps.length) return "-";
  const total = gaps.reduce((a, b) => a + b, 0);
  const fps = (gaps.length * 1000) / total;
  const sorted = [...gaps].sort((a, b) => a - b);
  const p95 = sorted[Math.floor(sorted.length * 0.95)];
  const long = gaps.filter((g) => g > 25).length;
  return `${fps.toFixed(1)}fps (p95 ${p95.toFixed(1)}ms, 25ms 넘는 프레임 ${long}/${gaps.length})`;
}

async function main() {
  // FPS_GPU=1: GPU 합성·래스터로(실기기에 가깝게). 기본은 headless 소프트웨어 합성(비관적)
  const browser = await chromium.launch(
    process.env.FPS_GPU ? { args: ["--enable-gpu", "--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu-rasterization"] } : {},
  );
  try {
    const ctx = await browser.newContext({
      viewport: { width: 375, height: 667 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      reducedMotion: "no-preference",
      colorScheme: theme === "dark" ? "dark" : "light",
    });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    if (process.env.INJECT_CSS) await page.addInitScript(`addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = ${JSON.stringify(process.env.INJECT_CSS)}; document.head.append(s); })`);
    await page.goto(`${base}/test/quick/`);
    await page.getByRole("button", { name: "출발하기" }).click();
    await page.locator("[data-card]").waitFor({ state: "visible" });
    await page.waitForTimeout(800);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate });
    const all: Seg = { cut: [], walk: [] };
    await browser.startTracing(page, {
      categories: [
        "devtools.timeline",
        "disabled-by-default-devtools.timeline.frame",
        "blink.user_timing",
        "benchmark",
        "cc",
        "viz",
        "disabled-by-default-devtools.timeline",
      ],
    });
    for (let n = 0; n < cards; n++) {
      await page.locator("[data-card]").waitFor({ state: "visible" });
      await page.waitForTimeout(500);
      // 문자열로 넘긴다(tsx가 붙이는 __name 도우미가 페이지 안에 없어서)
      await page.evaluate(`(() => {
        const w = window;
        w.__f = { t: [], walk: 0, done: false };
        const el = document.querySelector("[data-walker]");
        const mo = new MutationObserver(() => {
          if (!w.__f.walk && el.classList.contains("quick-walking")) {
            w.__f.walk = performance.now();
            performance.mark("walk-start");
            setTimeout(() => performance.mark("walk-end"), 1400);
          }
        });
        mo.observe(el, { attributes: true, attributeFilter: ["class"] });
        function tick(now) {
          w.__f.t.push(now);
          const card = document.querySelector("[data-card]");
          const shown = w.__f.walk && card && card.offsetParent && getComputedStyle(card).visibility !== "hidden";
          if (shown && now - w.__f.walk > 1500) {
            w.__f.done = true;
            mo.disconnect();
            return;
          }
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      })()`);
      await page.evaluate(() => performance.mark("cut-start"));
      await page.locator(`button[data-side=${n % 2 ? "no" : "yes"}]`).click();
      await page.waitForFunction(() => (window as unknown as { __f: { done: boolean } }).__f.done, null, {
        timeout: 30000,
      });
      const f = await page.evaluate(() => (window as unknown as { __f: { t: number[]; walk: number } }).__f);
      for (let i = 1; i < f.t.length; i++) {
        const g = f.t[i] - f.t[i - 1];
        // 걷기 = 걷기 시작부터 1.4초(WALK_MS)
        if (f.t[i] >= f.walk && f.t[i] <= f.walk + 1400) all.walk.push(g);
        else if (f.t[i] < f.walk) all.cut.push(g);
      }
    }
    const trace = JSON.parse((await browser.stopTracing()).toString()) as {
      traceEvents: { name: string; cat: string; ph: string; ts: number; dur?: number; tdur?: number; args?: Record<string, unknown> }[];
    };
    const ev = trace.traceEvents;
    const marks = (name: string) => ev.filter((e) => e.name === name && e.cat.includes("user_timing")).map((e) => e.ts).sort((a, b) => a - b);
    const cs = marks("cut-start");
    const ws = marks("walk-start");
    const we = marks("walk-end");
    if (process.env.FPS_DEBUG) {
      const count: Record<string, number> = {};
      for (const e of ev) count[`${e.cat}|${e.name}`] = (count[`${e.cat}|${e.name}`] ?? 0) + 1;
      console.log(Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 60));
    }
    // 실제로 화면에 그려진 프레임 = DrawFrame(compositor가 낸 프레임) 수
    const draws = ev.filter((e) => e.name === "DrawFrame").map((e) => e.ts).sort((a, b) => a - b);
    const inWin = (a: number[], b: number[]) => {
      let frames = 0;
      let dur = 0;
      a.forEach((s, i) => {
        const e = b[i];
        if (e === undefined) return;
        frames += draws.filter((t) => t >= s && t <= e).length;
        dur += e - s;
      });
      return dur ? `${((frames * 1e6) / dur).toFixed(1)}fps (${frames}프레임 / ${(dur / 1e6).toFixed(2)}초)` : "-";
    };
    console.log(`[${theme}, CPU ${rate}x, 카드 ${cards}장]`);
    console.log(`그려진 프레임 컷: ${inWin(cs, ws)}`);
    console.log(`그려진 프레임 걷기: ${inWin(ws, we)}`);
    // 래스터(그림을 픽셀로 칠하는 일, 필터 비용이 여기 붙음) CPU 시간(tdur) 합: 1초당 ms
    const raster = ev.filter((e) => e.name === "RasterTask" && (e.tdur ?? e.dur));
    const rasterIn = (a: number[], b: number[]) => {
      let sum = 0;
      let dur = 0;
      a.forEach((s, i) => {
        const e = b[i];
        if (e === undefined) return;
        sum += raster.filter((r) => r.ts >= s && r.ts <= e).reduce((n, r) => n + (r.tdur ?? r.dur!), 0);
        dur += e - s;
      });
      return dur ? `${((sum / dur) * 1000).toFixed(0)}ms/초` : "-";
    };
    if (process.env.FPS_BREAKDOWN) {
      const names = new Map<string, string>();
      for (const e of ev as unknown as { name: string; ph: string; pid: number; tid: number; args?: { name?: string } }[])
        if (e.ph === "M" && e.name === "thread_name") names.set(`${e.pid}:${e.tid}`, e.args?.name ?? "");
      const sum: Record<string, number> = {};
      for (const e of ev as unknown as { name: string; ph: string; ts: number; dur?: number; pid: number; tid: number }[]) {
        if (e.ph !== "X" || !e.dur) continue;
        const [from, to] = process.env.FPS_BREAKDOWN === "cut" ? [cs, ws] : [ws, we];
        if (!from.some((s, i) => e.ts >= s && e.ts <= (to[i] ?? 0))) continue;
        const thread = names.get(`${e.pid}:${e.tid}`) ?? "";
        if (!process.env.FPS_ALL_THREADS && thread !== "CrRendererMain") continue;
        const k = `${thread}|${e.name}`;
        sum[k] = (sum[k] ?? 0) + e.dur / 1000;
      }
      console.log(Object.entries(sum).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `${v.toFixed(0)}ms ${k}`).join("\n"));
    }
    console.log(`래스터 컷: ${rasterIn(cs, ws)} / 걷기: ${rasterIn(ws, we)}`);
    console.log(`rAF 컷(전환): ${stats(all.cut)}`);
    console.log(`rAF 걷기:     ${stats(all.walk)}`);
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
