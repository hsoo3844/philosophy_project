import { defineConfig, devices } from "@playwright/test";

/**
 * staging 핵심 흐름 스모크(smoke/): 배포된 주소를 실제 브라우저로 짧게 확인한다. 전체 E2E(e2e/)는 develop으로 가는 PR에서 돈다.
 * 브라우저는 E2E(playwright.config.ts)와 같이 Playwright가 내려받은 headless shell, 꼭 필요하면 PW_CHANNEL=chrome.
 * 주소는 SMOKE_URL(기본 staging).
 */
const channel = process.env.PW_CHANNEL;

export default defineConfig({
  testDir: "smoke",
  forbidOnly: !!process.env.CI,
  retries: 1,
  workers: 2,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [["github"], ["list"]] : [["list"]],
  outputDir: "test-results/smoke",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: process.env.SMOKE_URL ?? "https://develop.philosophy-project.pages.dev",
    channel: channel === "chromium" ? undefined : channel,
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
    locale: "ko-KR",
    screenshot: "only-on-failure",
  },
});
