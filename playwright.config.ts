import { defineConfig, devices } from "@playwright/test";

/**
 * 브라우저 자동 테스트(E2E). 빌드된 out/을 정적 서버(e2e/serve.mjs)로 띄워 돌린다.
 * 먼저 빌드: `NEXT_PUBLIC_EMPATHY=1 NEXT_PUBLIC_FEEDBACK=1 npm run build` → `npm run e2e`.
 * (공감·의견 API는 테스트가 page.route로 대신 응답한다: e2e/fixtures.ts)
 * - CI는 Playwright가 내려받은 Chromium, 이 컴퓨터는 설치된 Chrome(PW_CHANNEL=chromium이면 내려받은 것).
 */
const PORT = 4173;
const CI = !!process.env.CI;
const channel = process.env.PW_CHANNEL ?? (CI ? undefined : "chrome");

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  workers: CI ? 4 : undefined,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: CI ? [["github"], ["html", { open: "never" }]] : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    channel: channel === "chromium" ? undefined : channel,
    // 애니메이션·부드러운 스크롤을 꺼서 고정 대기 없이 상태만 기다린다
    reducedMotion: "reduce",
    locale: "ko-KR",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "mobile",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2,
      },
    },
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: {
    command: `node e2e/serve.mjs out ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !CI,
    timeout: 20_000,
  },
});
