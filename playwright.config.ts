import { defineConfig, devices } from "@playwright/test";

/**
 * 브라우저 자동 테스트(E2E). 빌드된 out/을 정적 서버(e2e/serve.mjs)로 띄워 돌린다.
 * 먼저 빌드: `NEXT_PUBLIC_EMPATHY=1 NEXT_PUBLIC_FEEDBACK=1 npm run build` → `npm run e2e`.
 * (공감·의견 API는 테스트가 page.route로 대신 응답한다: e2e/fixtures.ts)
 * - CI와 이 컴퓨터 모두 Playwright가 내려받은 Chromium headless shell(처음 한 번 `npx playwright install chromium`).
 *   설치된 Chrome은 macOS에서 실행마다 앱 복제본을 만들고 중간에 죽으면 남아 쌓인다. 꼭 필요하면 PW_CHANNEL=chrome.
 */
// 포트는 E2E_PORT로 바꿀 수 있다(여러 팀이 동시에 돌릴 때 겹치지 않게). 기본 4173.
const PORT = Number(process.env.E2E_PORT ?? 4173);
const CI = !!process.env.CI;
const channel = process.env.PW_CHANNEL;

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
      // 모바일에서만 돌리는 테스트(e2e/fixtures.ts의 mobileOnly): 데스크톱 반복만 뺀다
      grepInvert: /@mobile-only/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: {
    command: `node e2e/serve.mjs out ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    // 이미 떠 있는 서버는 기본으로 다시 쓰지 않는다: 그 포트의 서버가 이 폴더의 out/인지 알 수 없어서
    // (다른 팀 빌드를 대상으로 돌아 대량 실패한 적 있음, 2026-12-03). 포트가 차 있으면 시작 단계에서 바로 실패한다.
    // 직접 띄운 서버를 쓰려면 E2E_REUSE=1. CI는 늘 새로 띄운다.
    reuseExistingServer: !CI && process.env.E2E_REUSE === "1",
    timeout: 20_000,
  },
});
